// Relais des scores de football pour Bankroll (lecture seule, données publiques ESPN).
// GET ?dates=YYYYMMDD,YYYYMMDD  -> matchs du jour au format compact (avec logos des équipes).
// GET ?events=ID,ID             -> détail joueurs (buts, passes, tirs) et stats d'équipe.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};
const cache = new Map<string, { t: number; ttl: number; d: unknown }>();
const BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all';

function side(c: any) {
  const t = c?.team ?? {};
  const ls = Array.isArray(c?.linescores) ? c.linescores : [];
  const lo = typeof t.logo === 'string' && t.logo.startsWith('https://a.espncdn.com/') ? t.logo : '';
  return { id: t.id ?? '', n: t.displayName ?? '', s: t.shortDisplayName ?? '', ab: t.abbreviation ?? '', lo, sc: Number(c?.score ?? 0) || 0, ht: ls.length ? Number(ls[0]?.value ?? 0) || 0 : null };
}

function compact(e: any) {
  const c = e?.competitions?.[0] ?? {};
  const cs = Array.isArray(c.competitors) ? c.competitors : [];
  const h = cs.find((x: any) => x.homeAway === 'home') ?? cs[0];
  const a = cs.find((x: any) => x.homeAway === 'away') ?? cs[1];
  const st = e?.status ?? {};
  return {
    id: String(e?.id ?? ''), date: e?.date ?? '', lg: e?.season?.slug ?? '',
    st: st?.type?.state ?? '', done: !!st?.type?.completed, sn: st?.type?.name ?? '', clk: st?.displayClock ?? '', per: st?.period ?? 0,
    h: side(h), a: side(a),
    d: (Array.isArray(c.details) ? c.details : []).map((x: any) => ({
      t: x?.type?.text ?? '', m: x?.clock?.displayValue ?? '', tm: x?.team?.id ?? '', g: !!x?.scoringPlay, p: !!x?.penaltyKick, og: !!x?.ownGoal,
      y: !!x?.yellowCard, r: !!x?.redCard, pl: (x?.athletesInvolved ?? []).map((p: any) => p?.displayName ?? '').filter(Boolean),
    })),
  };
}

async function cached(key: string, ttlFn: (d: any) => number, load: () => Promise<unknown>) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < hit.ttl) return hit.d;
  const d = await load();
  cache.set(key, { t: Date.now(), ttl: ttlFn(d), d });
  if (cache.size > 400) cache.delete(cache.keys().next().value!);
  return d;
}

async function getJson(url: string) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 Bankroll' } });
  if (!r.ok) throw new Error('source ' + r.status);
  return r.json();
}

function day(d: string) {
  const today = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  return cached('d' + d, (ev: any) => (ev.some((e: any) => e.st === 'in') ? 30_000 : d >= today ? 120_000 : 900_000), async () => {
    const j = await getJson(`${BASE}/scoreboard?dates=${d}&limit=1000`);
    return (Array.isArray(j?.events) ? j.events : []).map(compact);
  }) as Promise<any[]>;
}

const stat = (arr: any[], name: string) => {
  const s = (arr ?? []).find((x: any) => x?.name === name);
  const v = Number(s?.value ?? s?.displayValue);
  return Number.isFinite(v) ? v : 0;
};

function summary(id: string) {
  return cached('e' + id, (x: any) => (x.done ? 3_600_000 : 45_000), async () => {
    const j = await getJson(`${BASE}/summary?event=${id}`);
    const players: any[] = [];
    for (const r of j?.rosters ?? []) {
      const tid = r?.team?.id ?? '';
      for (const p of r?.roster ?? []) {
        const s = p?.stats ?? [];
        players.push({
          n: p?.athlete?.displayName ?? '', sn: p?.athlete?.shortName ?? '', ln: p?.athlete?.lastName ?? '', tm: tid,
          on: !!(p?.starter || stat(s, 'subIns') || stat(s, 'appearances')),
          g: stat(s, 'totalGoals'), a: stat(s, 'goalAssists'), sh: stat(s, 'totalShots'), sot: stat(s, 'shotsOnTarget'),
          yc: stat(s, 'yellowCards'), rc: stat(s, 'redCards'), og: stat(s, 'ownGoals'),
        });
      }
    }
    const teams: Record<string, Record<string, number>> = {};
    for (const t of j?.boxscore?.teams ?? []) {
      const o: Record<string, number> = {};
      for (const s of t?.statistics ?? []) {
        const v = Number(s?.displayValue ?? s?.value);
        if (s?.name && Number.isFinite(v)) o[s.name] = v;
      }
      teams[t?.team?.id ?? ''] = o;
    }
    const st = j?.header?.competitions?.[0]?.status?.type ?? {};
    return { id, done: !!st?.completed, st: st?.state ?? '', players, teams };
  });
}

const json = (b: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json', ...extra } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const u = new URL(req.url);
  try {
    const evs = [...new Set((u.searchParams.get('events') ?? '').split(','))].filter((x) => /^\d{3,12}$/.test(x)).slice(0, 12);
    if (evs.length) {
      const out = await Promise.all(evs.map((id) => summary(id).catch(() => null)));
      return json({ at: Date.now(), summaries: out.filter(Boolean) }, 200, { 'Cache-Control': 'public, max-age=20' });
    }
    const dates = [...new Set((u.searchParams.get('dates') ?? '').split(','))].filter((d) => /^\d{8}$/.test(d)).slice(0, 6);
    if (!dates.length) return json({ error: 'dates ou events manquants' }, 400);
    const all = (await Promise.all(dates.map(day))).flat();
    return json({ at: Date.now(), events: all }, 200, { 'Cache-Control': 'public, max-age=20' });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 502);
  }
});
