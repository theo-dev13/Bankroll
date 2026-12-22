// Fonction serveur bankroll-settle, avec base et source simulées
import {readFileSync,writeFileSync,mkdtempSync,copyFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
const root=new URL('..',import.meta.url).pathname;
if(!process.env.SETTLE){const r=spawnSync(process.execPath,['--experimental-strip-types','--no-warnings',new URL(import.meta.url).pathname],{stdio:'inherit',env:{...process.env,SETTLE:'1'}});process.exit(r.status)}
let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('ÉCHEC',m)}};
ok(readFileSync(root+'js/scores.js','utf8')===readFileSync(root+'supabase/functions/bankroll-settle/scores.js','utf8'),'moteur serveur identique à celui de l’appli (npm run sync:engine)');
const d=mkdtempSync(join(tmpdir(),'st-'));copyFileSync(root+'js/scores.js',d+'/scores.js');copyFileSync(root+'supabase/functions/bankroll-settle/index.ts',d+'/index.ts');writeFileSync(d+'/package.json','{"type":"module"}');
const FX=JSON.parse(readFileSync(root+'tests/fixtures/scores.json'));let H;globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'http://sb':k},serve:f=>{H=f}};
const RD=Date;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super('2026-12-22T09:00:00Z')}static now(){return new RD('2026-12-22T09:00:00Z').getTime()}static UTC(...a){return RD.UTC(...a)}};
const bet=(id,o)=>({user_id:'u1',id,updated_at:5,data:{date:'2026-12-20',type:'Simple',status:'pending',stake:10,odds:2,hist:[],sport:'Hockey',...o}});
let rows,cfg=[],patch=[],moved=false;
globalThis.fetch=async(u,i={})=>{const R=b=>({ok:true,status:200,text:async()=>JSON.stringify(b),json:async()=>b});u=String(u);
 if(u.includes('server_keys'))return R([{value:'s'}]);if(u.includes('kind=eq.cfg'))return R(cfg);
 if(i.method==='PATCH'){patch.push({u,b:JSON.parse(i.body)});return R(moved?[]:[{}])}if(u.includes('kind=eq.bet'))return R(rows);
 const q=new URL(u).searchParams;return R(q.get('events')?{summaries:FX.sums.filter(x=>q.get('events').split(',').includes(x.id))}:{events:FX.games.filter(g=>g.k===q.get('sport'))})};
await import(d+'/index.ts');const call=async(q='',h={'x-cron-secret':'s'})=>{patch=[];const r=await H(new Request('http://x/'+q,{headers:h}));return{s:r.status,...await r.json()}};
rows=[bet('mcd',{event:'Oilers – Ducks',market:'scorer',pick:'Connor McDavid buteur'}),bet('ot',{event:'Islanders – Rangers',pick:'Victoire Islanders'}),bet('rev',{event:'Oilers – Ducks',pick:'Victoire Oilers',hist:[{t:1,x:'Suivi automatique',auto:['*']}]})];
ok((await call('',{})).s===401,'secret exigé');
let r=await call('?dry=1');ok(r.log.length===1&&!patch.length,'simulation : rien n’est écrit');
r=await call();ok(r.settled===1&&patch.length===1&&patch[0].b.data.status==='won'&&patch[0].u.includes('updated_at=eq.5')&&patch[0].b.updated_at>5,'buteur validé, prolongation et pari repris à la main laissés');
moved=true;r=await call();ok(r.settled===0,'pari modifié entre-temps : pas écrasé');moved=false;
cfg=[{user_id:'u1'}];r=await call();ok(!patch.length,'validation automatique coupée : respectée');
console.log(fail?fail+' échec(s)':'serveur : OK');process.exit(fail?1:0);
