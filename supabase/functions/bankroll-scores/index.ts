// Relais des scores pour Bankroll (lecture seule, données publiques ESPN).
// GET ?dates=YYYYMMDD,YYYYMMDD  -> matchs du jour au format compact (avec logos des équipes).
// GET ?events=ID,ID             -> détail joueurs (buts, passes, tirs) et stats d'équipe.
// Paramètre sport : foot (par défaut), nhl, nba ou tennis (ATP + WTA, simples uniquement).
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

/* ---------- NHL, NBA, tennis ---------- */
const ROOT = 'https://site.api.espn.com/apis/site/v2/sports/';
const LEAGUE: Record<string, string> = { nhl: 'hockey/nhl', nba: 'basketball/nba' };
const lines = (c: any) => (Array.isArray(c?.linescores) ? c.linescores : []).map((x: any) => Number(x?.value ?? 0) || 0);

function team(c: any) {
  const x: any = side(c);
  delete x.ht;
  return { ...x, ls: lines(c), w: !!c?.winner };
}

function usGame(k: string, e: any) {
  const g: any = compact(e), cs = e?.competitions?.[0]?.competitors ?? [];
  const h = cs.find((x: any) => x.homeAway === 'home') ?? cs[0], a = cs.find((x: any) => x.homeAway === 'away') ?? cs[1];
  return { ...g, id: k + ':' + g.id, k, lg: k.toUpperCase(), d: [], h: team(h), a: team(a) };
}

function usDay(k: string, d: string) {
  const today = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  return cached(k + d, (ev: any) => (ev.some((e: any) => e.st === 'in') ? 30_000 : Number(d) >= Number(today) - 1 ? 120_000 : 900_000), async () => {
    const j = await getJson(`${ROOT}${LEAGUE[k]}/scoreboard?dates=${d}&limit=200`);
    return (Array.isArray(j?.events) ? j.events : []).map((e: any) => usGame(k, e));
  }) as Promise<any[]>;
}

const player = (c: any) => {
  const ls = Array.isArray(c?.linescores) ? c.linescores : [], n = c?.athlete?.displayName ?? '';
  return { id: String(c?.id ?? ''), n, s: c?.athlete?.shortName ?? n, ab: '', lo: '', sc: ls.filter((x: any) => x?.winner === true).length, ls: lines(c), w: c?.winner === true };
};

// Une réponse contient tout le tournoi en cours à cette date.
function tennisDay(tour: string, d: string) {
  return cached(tour + d, (ev: any) => (ev.some((e: any) => e.st === 'in') ? 45_000 : 180_000), async () => {
    const j = await getJson(`${ROOT}tennis/${tour}/scoreboard?dates=${d}&limit=200`);
    const out: any[] = [];
    for (const e of j?.events ?? []) for (const gr of e?.groupings ?? []) for (const c of gr?.competitions ?? []) {
      if (!/singles/.test(c?.type?.slug ?? '') || (c?.competitors ?? []).length !== 2) continue;
      const h = c.competitors.find((x: any) => x.homeAway === 'home') ?? c.competitors[0], a = c.competitors.find((x: any) => x !== h);
      const st = c?.status ?? {};
      out.push({ id: `${tour}:${c.id}`, k: 'tennis', date: c?.date ?? '', lg: e?.name ?? '', st: st?.type?.state ?? '', done: !!st?.type?.completed, sn: st?.type?.name ?? '',
        clk: st?.type?.state === 'in' ? `Set ${st?.period ?? 1}` : '', per: st?.period ?? 0, h: player(h), a: player(a), d: [] });
    }
    return out;
  }) as Promise<any[]>;
}

async function tennis(dates: string[]) {
  const ds = [...dates].sort(), pick = [...new Set([ds[0], ds[Math.floor(ds.length / 2)], ds[ds.length - 1]])];
  const near = new Set(ds.flatMap((d) => {
    const t = Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8));
    return [-1, 0, 1].map((n) => new Date(t + n * 864e5).toISOString().slice(0, 10));
  }));
  const all = (await Promise.all(pick.flatMap((d) => ['atp', 'wta'].map((t) => tennisDay(t, d))))).flat();
  const seen = new Set<string>();
  return all.filter((g) => near.has(g.date.slice(0, 10)) && !seen.has(g.id) && seen.add(g.id));
}

function usSummary(k: string, id: string) {
  return cached(`s${k}${id}`, (x: any) => (x.done ? 1_800_000 : 45_000), async () => {
    const j = await getJson(`${ROOT}${LEAGUE[k]}/summary?event=${id}`);
    const by: Record<string, any> = {};
    for (const t of j?.boxscore?.players ?? []) for (const gr of t?.statistics ?? []) {
      if (gr?.name === 'goalies') continue;
      const keys: string[] = gr?.keys ?? [];
      for (const a of gr?.athletes ?? []) {
        const v = a?.stats ?? [], at = (n: string) => Number(String(v[keys.indexOf(n)] ?? '').split('-')[0]) || 0;
        const base = { n: a?.athlete?.displayName ?? '', tm: t?.team?.id ?? '' };
        by[a?.athlete?.id ?? base.n] = k === 'nhl'
          ? { ...base, g: at('goals'), a: at('assists'), s: at('shotsTotal'), sm: at('shotsMissed'), gr: at('goals'), ar: at('assists') }
          : { ...base, dnp: a?.didNotPlay === true || !v.length, pts: at('points'), reb: at('rebounds'), ast: at('assists'), t3: at('threePointFieldGoalsMade-threePointFieldGoalsAttempted') };
      }
    }
    // hockey : buts et passes de la prolongation retirés du décompte « temps réglementaire »
    if (k === 'nhl') for (const p of j?.plays ?? []) {
      if (!p?.scoringPlay || (p?.period?.number ?? 0) !== 4) continue;
      for (const q of p?.participants ?? []) {
        const x = by[q?.athlete?.id ?? ''];
        if (x && q?.type === 'scorer' && x.gr > 0) x.gr--;
        if (x && q?.type === 'assister' && x.ar > 0) x.ar--;
      }
    }
    const st = j?.header?.competitions?.[0]?.status?.type ?? {}, players = Object.values(by);
    return { id: `${k}:${id}`, done: !!st?.completed && players.length > 0, st: st?.state ?? '', players, teams: {} };
  });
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
    const sport = u.searchParams.get('sport') ?? 'foot';
    if (!['foot', 'nhl', 'nba', 'tennis'].includes(sport)) return json({ error: 'sport inconnu' }, 400);
    const evs = [...new Set((u.searchParams.get('events') ?? '').split(',').map((x) => x.replace(/^[a-z]+:/, '')))].filter((x) => /^\d{3,12}$/.test(x)).slice(0, 12);
    if (evs.length) {
      const out = await Promise.all(evs.map((id) => (sport === 'foot' ? summary(id) : LEAGUE[sport] ? usSummary(sport, id) : Promise.resolve(null)).catch(() => null)));
      return json({ at: Date.now(), summaries: out.filter(Boolean) }, 200, { 'Cache-Control': 'public, max-age=20' });
    }
    const dates = [...new Set((u.searchParams.get('dates') ?? '').split(','))].filter((d) => /^\d{8}$/.test(d)).slice(0, 6);
    if (!dates.length) return json({ error: 'dates ou events manquants' }, 400);
    const all = sport === 'tennis' ? await tennis(dates) : (await Promise.all(dates.map((d) => (sport === 'foot' ? day(d) : usDay(sport, d))))).flat();
    return json({ at: Date.now(), events: all }, 200, { 'Cache-Control': 'public, max-age=20' });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 502);
  }
});
