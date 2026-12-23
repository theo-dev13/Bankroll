// Fonction serveur bankroll-settle : base, source de scores et service de notifications simulés
import {readFileSync,writeFileSync,mkdtempSync,copyFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
const root=new URL('..',import.meta.url).pathname;
if(!process.env.SETTLE){const r=spawnSync(process.execPath,['--experimental-strip-types','--no-warnings',new URL(import.meta.url).pathname],{stdio:'inherit',env:{...process.env,SETTLE:'1'}});process.exit(r.status)}
let fail=0;const ok=(c,m,x)=>{if(!c){fail++;console.log('ÉCHEC',m,x??'')}};
ok(readFileSync(root+'js/scores.js','utf8')===readFileSync(root+'supabase/functions/bankroll-settle/scores.js','utf8'),'moteur serveur identique à celui de l’appli (npm run sync:engine)');
const d=mkdtempSync(join(tmpdir(),'st-'));for(const f of['scores.js','webpush.js','index.ts'])copyFileSync(root+'supabase/functions/bankroll-settle/'+f,d+'/'+f);writeFileSync(d+'/package.json','{"type":"module"}');
const FX=JSON.parse(readFileSync(root+'tests/fixtures/scores.json'));let H;globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'http://sb':k},serve:f=>{H=f}};
const RD=Date;let NOW='2026-12-22T09:00:00Z';globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return new RD(NOW).getTime()}static UTC(...a){return RD.UTC(...a)}static parse(x){return RD.parse(x)}};
const{generateVapidKeys,b64u}=await import(d+'/webpush.js'),V=await generateVapidKeys(),UA=await generateVapidKeys();
const bet=(id,o)=>({user_id:'u1',id,updated_at:5,data:{id,date:'2026-12-20',type:'Simple',status:'pending',stake:10,odds:2,hist:[],sport:'Hockey',market:'',...o}});
const leg=(id,event,pick,st='wait')=>({id,event,pick,odds:2,sport:'Hockey',comp:'NHL',market:'scorer',st,dt:''});
let rows=[],cfg=[],quietOff=[],subs=[],Q=[],patch=[],pushed=[],moved=false,pushStatus=201;
const keysOf=u=>{const m=decodeURIComponent(u).match(/key=in\.\(([^)]*)\)/);return m?m[1].split(',').map(x=>x.replace(/"/g,'')):null};
globalThis.fetch=async(u,i={})=>{const R=b=>({ok:true,status:200,text:async()=>b===undefined?'':JSON.stringify(b),json:async()=>b,arrayBuffer:async()=>new ArrayBuffer(0)});u=String(u);
 if(u.startsWith('https://web.push.apple.com')){pushed.push(u);return{ok:true,status:pushStatus,arrayBuffer:async()=>new ArrayBuffer(0)}}
 if(u.includes('server_keys?name=eq.cron'))return R([{value:'s'}]);if(u.includes('server_keys'))return R([{name:'vapid_public',value:V.publicKey},{name:'vapid_private',value:V.privateKey}]);
 if(u.includes('bankroll_push')){if(i.method==='DELETE'){subs=[];return R()}return R(subs)}
 if(u.includes('bankroll_notifs')){const k=keysOf(u);
  if(i.method==='POST'){for(const n of JSON.parse(i.body))if(!Q.some(x=>x.key===n.key))Q.push({created_at:NOW,sent_at:null,...n});return R()}
  if(i.method==='DELETE'){Q=Q.filter(n=>!k.includes(n.key));return R()}
  if(i.method==='PATCH'){const g=Q.filter(n=>!n.sent_at&&k.includes(n.key));g.forEach(n=>n.sent_at=NOW);return R(g)}
  return R(Q.filter(n=>!n.sent_at&&new RD(n.due_at)<=new RD(NOW)))}
 if(u.includes('data->>quiet'))return R(quietOff);if(u.includes('kind=eq.cfg'))return R(cfg);
 if(i.method==='PATCH'){patch.push({u,b:JSON.parse(i.body)});return R(moved?[]:[{}])}if(u.includes('kind=eq.bet'))return R(rows);
 const q=new URL(u).searchParams;return R(q.get('events')?{summaries:FX.sums.filter(x=>q.get('events').split(',').includes(x.id))}:{events:FX.games.filter(g=>g.k===q.get('sport'))})};
await import(d+'/index.ts');const call=async(q='',h={'x-cron-secret':'s'})=>{patch=[];pushed=[];const r=await H(new Request('http://x/'+q,{headers:h}));return{s:r.status,...await r.json()}};
const mcd=bet('mcd',{event:'Oilers – Ducks',market:'scorer',pick:'Connor McDavid buteur'}),ot=bet('ot',{event:'Islanders – Rangers',pick:'Victoire Islanders'}),his=bet('his',{event:'Devils – Predators',market:'scorer',pick:'Nico Hischier buteur'});
rows=[mcd,ot,bet('rev',{event:'Oilers – Ducks',pick:'Victoire Oilers',hist:[{t:1,x:'Suivi automatique',auto:['*']}]})];
ok((await call('',{})).s===401,'secret exigé');
let r=await call('?dry=1');ok(r.log.length===1&&!patch.length&&!Q.length&&r.notes.length===2,'simulation : rien n’est écrit',r);
ok(r.notes[0].title==='Gagné, +10,00 €'&&r.notes[0].body==='Connor McDavid buteur · Oilers 3–2 Ducks','texte d’un pari gagné',r.notes[0]);
r=await call();ok(r.settled===1&&patch.length===1&&patch[0].b.data.status==='won'&&patch[0].u.includes('updated_at=eq.5')&&patch[0].b.updated_at>5,'buteur validé, prolongation et pari repris à la main laissés',r);
ok(!Q.length&&!pushed.length,'aucun appareil abonné : aucune notification');
moved=true;r=await call();ok(r.settled===0,'pari modifié entre-temps : pas écrasé');moved=false;
cfg=[{user_id:'u1'}];r=await call();ok(!patch.length,'validation automatique coupée : respectée');cfg=[];
// --- notifications
subs=[{user_id:'u1',endpoint:'https://web.push.apple.com/abc',p256dh:UA.publicKey,auth:b64u.enc(new Uint8Array(16).fill(7))}];
rows=[mcd,ot];r=await call();ok(pushed.length===1&&r.sent===1&&Q.find(n=>n.key==='mcd:won')?.sent_at,'notification envoyée',r);
r=await call();ok(!pushed.length,'jamais deux fois la même');
rows=[ot];NOW='2026-12-22T09:25:00Z';r=await call();ok(pushed.length===1&&Q.find(n=>n.key==='late:ot').title==='Pari à régler','résultat ambigu : prévenu après 20 minutes',r);
Q=[];NOW='2026-12-22T09:00:00Z';await call();rows=[];NOW='2026-12-22T09:30:00Z';await call();ok(!pushed.length&&!Q.length,'réglé à la main entre-temps : pas de rappel');
// silence de la nuit puis bilan à 8 h
Q=[];NOW='2026-12-22T03:00:00Z';rows=[mcd,his];r=await call();ok(!pushed.length&&Q.length===2,'4 h du matin : on attend',r);
rows=[];NOW='2026-12-22T07:00:00Z';r=await call();ok(pushed.length===1&&Q.every(n=>n.sent_at),'8 h : un seul message',r);
Q=[];quietOff=[{user_id:'u1'}];NOW='2026-12-22T03:00:00Z';rows=[mcd];await call();ok(pushed.length===1,'silence désactivé : envoyé la nuit');quietOff=[];
Q=[{user_id:'u1',key:'test:1',kind:'test',title:'t',body:'',endpoint:subs[0].endpoint,created_at:NOW,due_at:NOW,sent_at:null}];rows=[];await call();ok(pushed.length===1,'confirmation envoyée même la nuit');
NOW='2026-12-22T09:00:00Z';
const combo=(id,legs,o={})=>bet(id,{type:'Combiné',event:'x',pick:'x',stake:5,odds:8,oddsManual:8,legs,...o});
rows=[combo('c1',[leg('a','Oilers – Ducks','Connor McDavid buteur'),leg('b','Devils – Predators','Timo Meier buteur'),leg('z','Kraken – Sharks','Macklin Celebrini buteur')])];Q=[];await call();
ok(Q.length===1&&Q[0].title==='Plus qu’une sélection'&&Q[0].body==='Macklin Celebrini buteur · Kraken – Sharks · 40,00 € à gagner','combiné : dernière sélection',Q);
rows=[combo('c2',[leg('a','Oilers – Ducks','Connor McDavid buteur'),leg('b','Devils – Predators','Nico Hischier buteur'),leg('z','Kraken – Sharks','x')])];Q=[];await call();ok(Q[0]?.title==='Combiné perdu, −5,00 €'&&Q[0].body==='Nico Hischier buteur · Devils – Predators','combiné perdu',Q);
rows=[combo('c3',[leg('a','Oilers – Ducks','Connor McDavid buteur'),leg('b','Devils – Predators','Timo Meier buteur')],{freebet:false})];Q=[];await call();ok(Q[0]?.title==='Combiné gagné, +35,00 €'&&Q[0].body==='2 sélections sur 2 gagnées','combiné gagné',Q);
pushStatus=410;Q=[];await call();ok(!subs.length,'appareil désabonné : retiré');
const E=globalThis.BRS;const g=E.digest([{kind:'won',amount:12.85},{kind:'lost',amount:-5},{kind:'lost',amount:-2.5},{kind:'late'}],true);ok(g.title==='Cette nuit : 1 gagné, 2 perdus'&&g.body==='Bilan +5,35 € · 1 pari à régler','bilan',g);
console.log(fail?fail+' échec(s)':'serveur : OK');process.exit(fail?1:0);
