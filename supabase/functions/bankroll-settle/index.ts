// Bankroll : valide les paris en cours même quand l'appli est fermée.
// Appelée toutes les 5 minutes par pg_cron, protégée par le secret gardé dans public.server_keys.
// Ne tranche qu'une fois le match terminé ; tout résultat ambigu reste à l'utilisateur. ?dry=1 : simulation, rien n'est écrit
// (avec {"bets":[…]} dans le corps, la simulation porte sur ces paris au lieu de la base).
import './scores.js';

const E = (globalThis as any).BRS;
const URL_ = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
E.setTz('Europe/Paris');

async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', ...(init.headers as Record<string, string> ?? {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`base ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}

async function scores(q: string) {
  const r = await fetch(`${URL_}/functions/v1/bankroll-scores?${q}`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
  if (!r.ok) throw new Error('scores ' + r.status);
  return r.json();
}

Deno.serve(async (req) => {
  try {
    const [secret] = await rest('server_keys?name=eq.cron_secret&select=value') ?? [];
    if (!secret?.value || req.headers.get('x-cron-secret') !== secret.value) return json({ error: 'non autorisé' }, 401);
    const dry = new URL(req.url).searchParams.get('dry') === '1', today = E.dayOf(new Date());
    const sample = dry ? (await req.json().catch(() => ({})))?.bets : null;
    const rows: any[] = Array.isArray(sample) ? sample.map((b: any) => ({ user_id: '00000000-0000-0000-0000-000000000000', id: b.id, data: b, updated_at: 0 })) : await rest(`bankroll_items?kind=eq.bet&deleted=is.false&data->>status=eq.pending&data->>date=gte.${E.addDays(today, -10)}&data->>date=lte.${E.addDays(today, 1)}&select=user_id,id,data,updated_at&limit=1000`);
    if (!rows.length) return json({ pending: 0 });
    const off = new Set((await rest('bankroll_items?kind=eq.cfg&deleted=is.false&data->>auto=eq.false&select=user_id')).map((r: any) => r.user_id));

    const work = rows.filter((r) => !off.has(r.user_id)).map((r) => ({ r, bet: { ...r.data, id: r.id } }));
    const items = work.flatMap((w) => E.trackable(E.openItems([w.bet], today)).map((it: any) => ({ ...it, w })));
    const games: any[] = [], errors: string[] = [];
    await Promise.all(Object.entries(E.sourceDays(items, today) as Record<string, string[]>).map(async ([k, ds]) => {
      for (let i = 0; i < ds.length; i += 6) {
        try { games.push(...((await scores(`sport=${k}&dates=${ds.slice(i, i + 6).join(',')}`)).events ?? [])); } catch (e) { errors.push(`${k} : ${(e as Error).message}`); }
      }
    }));

    const todo = [], need: Record<string, Set<string>> = {}, sums: Record<string, any> = {};
    for (const it of items) {
      const m = E.findMatch(it, games, E.daysFor(it, today));
      if (!m) continue;
      const s = E.readMatch(m);
      if (!s.final || E.reverted(it.b, it.l)) continue;
      todo.push({ it, s });
      if (E.sheetFor(it, s)) (need[it.k] ??= new Set()).add(s.g.id);
    }
    for (const [k, ids] of Object.entries(need)) {
      const L = [...ids];
      for (let i = 0; i < L.length; i += 12) {
        try { for (const x of (await scores(`sport=${k}&events=${L.slice(i, i + 12).join(',')}`)).summaries ?? []) sums[x.id] = x; } catch (e) { errors.push(`${k} : ${(e as Error).message}`); }
      }
    }

    const by = new Map<any, any[]>();
    for (const { it, s } of todo) {
      s.sum = sums[s.g.id] ?? null;
      s.sumDone = !!s.sum?.done;
      const res = E.verdict(it, s);
      if (res) by.set(it.w, [...(by.get(it.w) ?? []), { it, res, s }]);
    }

    let settled = 0;
    const log: string[] = [];
    for (const [w, ds] of by) {
      const out = E.settleBet(w.bet, ds);
      if (!out) continue;
      log.push(`${w.r.id} → ${out.nb.status} : ${out.notes.join(' · ')}`);
      if (dry) continue;
      // écrit seulement si le pari n'a pas bougé entre-temps (appli ouverte, modification à la main)
      const q = `bankroll_items?user_id=eq.${w.r.user_id}&kind=eq.bet&id=eq.${encodeURIComponent(w.r.id)}&updated_at=eq.${w.r.updated_at}&deleted=is.false`;
      const done = await rest(q, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: out.nb, updated_at: Math.max(Date.now(), w.r.updated_at + 1) }) });
      settled += done?.length ?? 0;
    }
    return json({ pending: rows.length, followed: items.length, finished: todo.length, settled, dry, log, errors });
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
