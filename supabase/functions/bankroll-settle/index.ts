// Bankroll : valide les paris en cours même quand l'appli est fermée, et envoie les notifications.
// Appelée toutes les 5 minutes par pg_cron, protégée par le secret gardé dans public.server_keys.
// Ne tranche qu'une fois le match terminé ; tout résultat ambigu reste à l'utilisateur. ?dry=1 : simulation, rien n'est écrit
// (avec {"bets":[…]} dans le corps, la simulation porte sur ces paris au lieu de la base).
import './scores.js';
import { sendPush, generateVapidKeys } from './webpush.js';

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

const chunk = (a: string[]) => a.map((k) => '"' + k.replace(/["\\]/g, '') + '"').join(',');
const NIGHT_END = 8;
const parisHour = () => Number(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).find((p) => p.type === 'hour')?.value);

// Envoie la file : silence de 0 h à 8 h (réglable), un seul message quand plusieurs résultats sont tombés.
async function flush(late: Map<string, Set<string>>, lateSure: boolean) {
  const due: any[] = await rest(`bankroll_notifs?sent_at=is.null&due_at=lte.${new Date().toISOString()}&order=created_at&limit=500`);
  if (!due.length) return 0;
  const users = [...new Set(due.map((n) => n.user_id))];
  const subs: any[] = await rest(`bankroll_push?user_id=in.(${users.join(',')})`);
  const loud = new Set((await rest(`bankroll_items?kind=eq.cfg&deleted=is.false&data->>quiet=eq.false&user_id=in.(${users.join(',')})&select=user_id`)).map((r: any) => r.user_id));
  const keys = Object.fromEntries((await rest('server_keys?name=in.(vapid_public,vapid_private)&select=name,value')).map((r: any) => [r.name, r.value]));
  const vapid = { publicKey: keys.vapid_public, privateKey: keys.vapid_private, subject: 'https://theo-dev13.github.io/Bankroll/' };
  const h = parisHour();
  let sent = 0;
  for (const u of users) {
    const quiet = !loud.has(u) && h < NIGHT_END;
    const mine = due.filter((n) => n.user_id === u && (n.kind === 'test' || !quiet));
    const keep = mine.filter((n) => n.kind !== 'late' || late.get(u)?.has(n.key));
    const gone = mine.filter((n) => !keep.includes(n));
    if (gone.length && lateSure) await rest(`bankroll_notifs?user_id=eq.${u}&key=in.(${encodeURIComponent(chunk(gone.map((n) => n.key)))})`, { method: 'DELETE' });
    if (!keep.length) continue;
    // réservation : deux passages simultanés n'envoient jamais deux fois
    const got: any[] = await rest(`bankroll_notifs?user_id=eq.${u}&sent_at=is.null&key=in.(${encodeURIComponent(chunk(keep.map((n) => n.key)))})`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ sent_at: new Date().toISOString() }) }) ?? [];
    const fresh = got.filter((n) => Date.now() - Date.parse(n.created_at) < 36 * 36e5);
    const tests = fresh.filter((n) => n.kind === 'test'), L = fresh.filter((n) => n.kind !== 'test');
    const held = L.some((n) => !loud.has(u) && new Date(n.created_at).getTime() < Date.now() - 20 * 6e4) && h < NIGHT_END + 2;
    const out: any[] = tests.map((n) => ({ ...n }));
    if (L.length >= 3 || (held && L.length > 1)) out.push({ ...E.digest(L, held), key: 'bilan' });
    else out.push(...L);
    for (const n of out) {
      for (const s of subs.filter((x) => x.user_id === u && (!n.endpoint || x.endpoint === n.endpoint))) {
        try {
          const st = await sendPush(s, JSON.stringify({ title: n.title, body: n.body, tag: n.key }), vapid, 43200);
          if (st === 404 || st === 410) await rest(`bankroll_push?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE' });
          else if (st >= 200 && st < 300) sent++;
          else console.error('push', st);
        } catch (e) { console.error('push', e); }
      }
    }
  }
  return sent;
}

Deno.serve(async (req) => {
  try {
    const [secret] = await rest('server_keys?name=eq.cron_secret&select=value') ?? [];
    if (!secret?.value || req.headers.get('x-cron-secret') !== secret.value) return json({ error: 'non autorisé' }, 401);
    // premier passage sur une base neuve : les clés de notification sont créées ici et ne quittent jamais le serveur
    if (!(await rest('server_keys?name=eq.vapid_public&select=name'))?.length) {
      const k = await generateVapidKeys();
      await rest('server_keys', { method: 'POST', body: JSON.stringify([{ name: 'vapid_public', value: k.publicKey }, { name: 'vapid_private', value: k.privateKey }]) });
    }
    const dry = new URL(req.url).searchParams.get('dry') === '1', today = E.dayOf(new Date());
    const sample = dry ? (await req.json().catch(() => ({})))?.bets : null;
    const rows: any[] = Array.isArray(sample) ? sample.map((b: any) => ({ user_id: '00000000-0000-0000-0000-000000000000', id: b.id, data: b, updated_at: 0 })) : await rest(`bankroll_items?kind=eq.bet&deleted=is.false&data->>status=eq.pending&data->>date=gte.${E.addDays(today, -10)}&data->>date=lte.${E.addDays(today, 1)}&select=user_id,id,data,updated_at&limit=1000`);
    const off = new Set((!rows.length ? [] : await rest('bankroll_items?kind=eq.cfg&deleted=is.false&data->>auto=eq.false&select=user_id')).map((r: any) => r.user_id));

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

    const by = new Map<any, any[]>(), open = new Map<any, any[]>();
    for (const { it, s } of todo) {
      s.sum = sums[s.g.id] ?? null;
      s.sumDone = !!s.sum?.done;
      const res = E.verdict(it, s);
      if (res) by.set(it.w, [...(by.get(it.w) ?? []), { it, res, s }]);
      else open.set(it.w, [...(open.get(it.w) ?? []), it]);
    }

    let settled = 0;
    const notes: any[] = [], late = new Map<string, Set<string>>(), closed: { u: string; id: string }[] = [];
    const watchers = new Set((rows.length ? await rest('bankroll_push?select=user_id') : []).map((r: any) => r.user_id));
    const log: string[] = [];
    for (const [w, ds] of by) {
      const out = E.settleBet(w.bet, ds);
      if (!out) continue;
      log.push(`${w.r.id} → ${out.nb.status} : ${out.notes.join(' · ')}`);
      const note = E.noticeFor(out.nb, ds);
      if (out.nb.status !== 'pending') open.delete(w);
      if (dry) { if (note) notes.push(note); continue; }
      // écrit seulement si le pari n'a pas bougé entre-temps (appli ouverte, modification à la main)
      const q = `bankroll_items?user_id=eq.${w.r.user_id}&kind=eq.bet&id=eq.${encodeURIComponent(w.r.id)}&updated_at=eq.${w.r.updated_at}&deleted=is.false`;
      const done = await rest(q, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: out.nb, updated_at: Math.max(Date.now(), w.r.updated_at + 1) }) });
      settled += done?.length ?? 0;
      if (!done?.length) continue;
      if (out.nb.status !== 'pending') closed.push({ u: w.r.user_id, id: w.r.id });
      if (note && watchers.has(w.r.user_id)) notes.push({ user_id: w.r.user_id, due_at: new Date().toISOString(), ...note });
    }
    // match terminé mais résultat impossible à trancher : on prévient au bout de 20 minutes (le temps que la feuille de match soit complète)
    for (const [w, L] of open) {
      const n = E.lateNotice(w.bet, L);
      late.set(w.r.user_id, (late.get(w.r.user_id) ?? new Set()).add(n.key));
      if (dry || watchers.has(w.r.user_id)) notes.push({ ...(dry ? {} : { user_id: w.r.user_id, due_at: new Date(Date.now() + 20 * 6e4).toISOString() }), ...n });
    }
    let sent = 0;
    if (!dry) {
      for (const c of closed) await rest(`bankroll_notifs?user_id=eq.${c.u}&sent_at=is.null&key=in.(${encodeURIComponent(chunk([c.id + ':last', 'late:' + c.id]))})`, { method: 'DELETE' });
      if (notes.length) await rest('bankroll_notifs?on_conflict=user_id,key', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(notes) });
      sent = await flush(late, !errors.length);
    }
    return json({ pending: rows.length, followed: items.length, finished: todo.length, settled, sent, dry, log, ...(dry ? { notes } : {}), errors });
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
