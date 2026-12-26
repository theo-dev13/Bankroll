// Lecture des captures de tickets par Gemini (Google AI Studio, offre gratuite).
// POST { image: <base64>, mime: 'image/jpeg', today: 'YYYY-MM-DD' } avec le jeton de l'utilisateur connecté.
// Réponse : { tickets: [...], model } ; l'appli convertit chaque ticket (BRT.fromAI) et l'utilisateur vérifie avant d'enregistrer.
// Secret requis : GEMINI_API_KEY (réglages Supabase > Edge Functions > Secrets). Optionnel : GEMINI_MODEL.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

const MODELS = [Deno.env.get('GEMINI_MODEL'), 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'].filter(Boolean) as string[];

const S = (o: Record<string, unknown>, req: string[]) => ({ type: 'OBJECT', properties: o, required: req });
const str = { type: 'STRING' }, num = { type: 'NUMBER' }, bool = { type: 'BOOLEAN' };
const en = (...v: string[]) => ({ type: 'STRING', enum: v });
const SCHEMA = S({
  tickets: {
    type: 'ARRAY',
    items: S({
      book: str,
      kind: en('placed', 'share', 'draft'),
      type: en('Simple', 'Combiné', 'Bet Builder', 'Système'),
      status: en('pending', 'won', 'lost', 'void', 'cashout'),
      stake: num, total_odds: num, gain: num, cashout: num,
      freebet: bool, boost: bool, complete: bool,
      placed_at: str, ref: str,
      legs: {
        type: 'ARRAY',
        items: S({
          event: str, competition: str, sport: str, market: str, pick: str, odds: num,
          status: en('pending', 'won', 'lost', 'void'), kickoff: str,
        }, ['event', 'market', 'pick', 'odds', 'status']),
      },
    }, ['kind', 'type', 'status', 'stake', 'total_odds', 'gain', 'complete', 'legs']),
  },
}, ['tickets']);

const prompt = (today: string) => `Tu lis une capture d'écran d'une appli de paris sportifs (souvent Betclic, en français). Aujourd'hui = ${today}.
Renvoie chaque ticket visible, dans l'ordre de haut en bas, même s'il est coupé par le bord de l'image : complete = false si une partie du ticket (en-tête, une sélection, la mise ou la cote totale) est hors de l'image, sinon true.
N'invente rien : une valeur absente vaut 0 ou "".
Pour chaque ticket :
- book : nom du bookmaker (logo ou texte), sinon "".
- kind : "share" si c'est une carte de partage/célébration (« Prêt à vibrer pour », « BOOM », « Ok, tu viens du futur », « Sans trembler », « Dommage… ») ; "draft" si c'est un coupon pas encore validé (bouton « Parier », solde) ; sinon "placed".
- type : "Simple", "Combiné (N)" → "Combiné", MyCombi / Bet Builder / plusieurs choix sur un même match avec une seule cote → "Bet Builder", "Système".
- status : badge « Gagné » → won, « Perdu » → lost, « Remboursé »/« Annulé » → void, « Cash out » encaissé → cashout ; sinon pending (en cours / à venir / « Gains possibles »).
- stake : la mise en euros. total_odds : la cote totale (pastille jaune). gain : montant « Gains » ou « Gains possibles » (0 si perdu et affiché 0). cashout : montant encaissé si cash out, sinon 0.
- freebet : true si freebet / pari gratuit. boost : true si « Boost », cote boostée ou ancienne cote barrée.
- placed_at : date et heure en bas du ticket (« 20/12/2026 17:23 » → "2026-12-20T17:23"), sinon "".
- ref : la référence (« Réf 6b28… ») si visible, sinon "".
- legs : une entrée par sélection, dans l'ordre :
  - event : « Équipe A – Équipe B » avec un tiret demi-cadratin, noms tels qu'affichés.
  - competition : si affichée, sinon "". sport : « Football », « Tennis », « Basket »… (ballon de foot → Football).
  - market : le libellé du marché tel qu'affiché, sans « (t. rég) » (ex. « Les 2 équipes marquent », « Nombre total de buts », « Buteur ou son remplaçant », « Double chance », « Buteur et son passeur décisif », « But marqué sur penalty »). Si le pari n'a qu'une phrase (ex. « Le Real Madrid inscrit 3 buts ou + »), market = cette phrase.
  - pick : le choix (texte en couleur au-dessus du marché : « Oui », « + de 1,5 », « Brighton », « Jean-Philippe Mateta », « R. Højlund (B) et M. Politano (P) ») ; si absent, reprends la phrase du pari.
  - odds : la cote de la sélection ; pour un Simple c'est la cote du ticket ; pour un Bet Builder / MyCombi, 0 (la cote est dans total_odds).
  - status : pastille verte/coche/trophée → won, croix rouge → lost, remboursée → void, sinon pending.
  - kickoff : date et heure du match (« Aujourd'hui 17:30 » → "${today}T17:30", « Sam. 19/12 18:00 » → année en cours, "2026-12-19T18:00"), sinon "".
Les nombres utilisent un point décimal (« 2,83 » → 2.83). Si l'image ne montre aucun ticket de pari, renvoie {"tickets": []}.`;

// un modèle qui ne répond pas ne bloque plus la lecture : on passe au suivant, et l'appli lit elle-même au-delà de TOTAL_MS
const TOTAL_MS = 28_000, FIRST_MS = 16_000, MIN_MS = 4_000;
async function callGemini(key: string, model: string, b64: string, mime: string, today: string, ms: number) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    signal: AbortSignal.timeout(ms),
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mime, data: b64 } }, { text: prompt(today) }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: SCHEMA },
    }),
  });
  const body = await r.text();
  if (!r.ok) { const e = new Error(`gemini ${r.status}: ${body.slice(0, 300)}`) as Error & { status: number }; e.status = r.status; throw e; }
  const j = JSON.parse(body);
  const txt = (j?.candidates?.[0]?.content?.parts ?? []).map((p: any) => p?.text ?? '').join('');
  if (!txt) throw Object.assign(new Error('réponse vide'), { status: 502 });
  const out = JSON.parse(txt);
  return Array.isArray(out?.tickets) ? out.tickets : [];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST attendu' }, 405);
  // réservé aux comptes connectés (le jeton est déjà vérifié par Supabase ; la clé publique seule ne suffit pas)
  try {
    const t = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').split('.')[1] ?? '';
    const c = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(t.length / 4) * 4, '=')));
    if (c?.role !== 'authenticated' || !c?.sub) return json({ error: 'auth', message: 'Connecte-toi pour utiliser la lecture IA.' }, 401);
  } catch { return json({ error: 'auth', message: 'Connecte-toi pour utiliser la lecture IA.' }, 401); }
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return json({ error: 'nokey', message: 'Lecture IA non configurée (clé Gemini absente).' }, 503);
  let p: any;
  try { p = await req.json(); } catch { return json({ error: 'JSON invalide' }, 400); }
  const b64 = typeof p?.image === 'string' ? p.image.replace(/^data:[^,]*,/, '') : '';
  const mime = /^image\/(jpeg|png|webp)$/.test(p?.mime) ? p.mime : 'image/jpeg';
  const today = /^\d{4}-\d{2}-\d{2}$/.test(p?.today) ? p.today : new Date().toISOString().slice(0, 10);
  if (!b64 || b64.length > 8_000_000) return json({ error: 'Image absente ou trop lourde' }, 400);
  // 100 lectures par compte et par jour : un compte ne peut pas épuiser le quota de tous
  const q = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/bankroll_scan_take`, { method: 'POST', headers: { apikey: Deno.env.get('SUPABASE_ANON_KEY')!, Authorization: req.headers.get('authorization')!, 'Content-Type': 'application/json' }, body: '{}' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (q !== true) return json({ error: 'quota', message: 'Limite de lectures du jour atteinte.' }, 429);
  let last: any = null;
  const t0 = Date.now();
  for (const m of MODELS) {
    const left = TOTAL_MS - (Date.now() - t0);
    if (left < MIN_MS) break;
    try { return json({ tickets: await callGemini(key, m, b64, mime, today, Math.min(FIRST_MS, left)), model: m }); }
    catch (e: any) {
      last = e;
      if (e?.name === 'TimeoutError' || e?.name === 'AbortError') { last = Object.assign(new Error('délai dépassé'), { status: 504 }); continue; }
      // modèle inconnu ou quota de ce modèle épuisé : on essaie le suivant ; clé invalide : inutile d'insister
      if (e?.status === 400 && /API key|API_KEY/i.test(e.message)) break;
      if (e?.status === 403) break;
      if (![404, 429, 500, 502, 503].includes(e?.status)) break;
    }
  }
  const s = last?.status;
  return json({ error: s === 429 ? 'quota' : s === 400 || s === 403 ? 'key' : 'gemini', message: String(last?.message ?? last).slice(0, 300) }, s === 429 ? 429 : 502);
});
