/* Tickets Betclic : node tests/betclic.test.js [--root DOSSIER] [--quick]
   Référence : tests/betclic/attendus.json (annoté à la main, montants en centimes), utilisé UNIQUEMENT ici.
   1) Si tests/betclic/captures/ contient les PNG originaux (non publiés, ignorés par git), ils sont lus tels quels.
   2) Sinon, et en plus : écrans RECONSTITUÉS à partir du JSON (brouillon, carte partagée, historique, pastille jaune),
      à plusieurs largeurs. Ce ne sont pas de vraies captures : les chiffres ne valent que pour ces images.
   --root permet de mesurer une autre version du code (ex. l'ancienne, extraite avec git archive). */
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:null};
const ROOT=path.resolve(arg('--root')||path.join(__dirname,'..')),QUICK=process.argv.includes('--quick');
const CAS=JSON.parse(fs.readFileSync(path.join(__dirname,'betclic/attendus.json'),'utf8'));
const CAP=path.join(__dirname,'betclic/captures');
const REELS=fs.existsSync(path.join(__dirname,'betclic/attendus-reels.json'))?JSON.parse(fs.readFileSync(path.join(__dirname,'betclic/attendus-reels.json'),'utf8')):[];
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.wasm':'application/wasm'};
const server=http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});

/* ---------- écrans reconstitués (mise en page plausible, pas une copie d'écran réelle) ---------- */
const eur=c=>(c/100).toFixed(2).replace('.',',')+' €',cote=v=>v.toFixed(2).replace('.',','),esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const BADGE=v=>`<span class="bd">${cote(v)}</span>`;
function screen(c){
 const R=[],row=(l,r='',cls='')=>R.push(`<div class="r ${cls}"><span>${l}</span>${r?`<span class="v">${r}</span>`:''}</div>`);
 const combo=c.type!=='simple',S=c.selections,day=c.dateTicket?c.dateTicket.slice(0,5):'';
 if(c.etatCapture==='brouillon'){
  row('Coupon','Solde 152,30 €','top');row('Simple','Combiné','tabs');
  for(const s of S){row(esc(s.match),'','mut');row(esc(s.marche),'','mut');row(`<b>${esc(s.choix)}</b>`,combo?`<b>${cote(s.cote)}</b>`:BADGE(c.cote),combo?'':'big')}
  if(combo)row('<b>Cote totale</b>',BADGE(c.cote),'big');
  if(/supersub/i.test(c.note||''))row('SuperSub : boostez vos gains sur ce match','','promo');
  if(/assurance/i.test(c.note||''))row('Assurance combiné','désactivée','mut');
  row('Mise',`<span class="fld">${eur(c.miseCentimes)}</span>`);row('+5 €&nbsp;&nbsp;&nbsp;+10 €&nbsp;&nbsp;&nbsp;+20 €','','keys');
  row('Gains potentiels',eur(c.retourCentimes));
  for(const k of['1 2 3','4 5 6','7 8 9',', 0 ⌫'])row(k.split(' ').join('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'),'','kb');
  row(`<b>Parier ${eur(c.miseCentimes)}</b>`,'','btn');
 }else if(c.etatCapture==='partage_a_confirmer'){
  row('<b>Prêt à vibrer ?</b>','','top');row(combo?`Pari combiné (${S.length})`:'Pari simple');
  for(const s of S){row(`<b>${esc(s.choix)}</b>`,combo?`<b>${cote(s.cote)}</b>`:'');row(esc(s.marche),'','mut');row(esc(s.match),'','mut');if(s.heure)row(`${day} · ${s.heure}`,'','mut')}
  if(c.boost)row('Cote boostée','','promo');
  row('<b>Cote</b>',BADGE(c.cote),'big');row('Mise',eur(c.miseCentimes));row('Gains potentiels',eur(c.retourCentimes));
  if(c.boost)row('Boost limité à 10 € de mise','','mut');
  row(c.dateTicket,'','mut');
 }else{
  row('En cours&nbsp;&nbsp;&nbsp;&nbsp;Gagnés&nbsp;&nbsp;&nbsp;&nbsp;Perdus','','tabs');
  row(combo?`<b>Combiné (${S.length})</b>`:'<b>Simple</b>',c.etatCapture==='gagné'?'<b>Gagné</b>':'En cours');
  const sc=(c.note||'').match(/Score (\d+)-(\d+)/);
  for(const s of S){row(`<b>${esc(s.choix)}</b>`,combo?`<b>${cote(s.cote)}</b>`:'');row(esc(s.marche),'','mut');
   const[a,b]=s.match.split(' - ');row(sc?`${esc(a)} ${sc[1]} - ${sc[2]} ${esc(b)}`:esc(s.match),'','mut');if(s.heure)row(`${day} · ${s.heure}`,'','mut')}
  row(combo?'<b>Cote totale</b>':'<b>Cote</b>',BADGE(c.cote),'big');row('Mise',eur(c.miseCentimes));
  row(c.etatCapture==='gagné'?'Gains':'Gains potentiels',eur(c.retourCentimes));if(c.natureRetour==='encaissé')row('Gains encaissés','','mut');
  row(`Placé le ${c.dateTicket.replace(' ',' à ')}`,'','mut');
  if(c.etatCapture==='en_attente'){row('Annuler ce pari','','btn');row('<b>Simple</b>','<b>Gagné</b>');row('Lens - Nantes','','mut')}
 }
 return`<html><body><main>${R.join('')}</main><style>
 body{margin:0;background:#fff;color:#14161a;font:17px/1.35 -apple-system,Helvetica,Arial,sans-serif}main{padding:14px 18px 28px}
 .r{display:flex;justify-content:space-between;align-items:center;min-height:30px;margin:6px 0;gap:10px}.mut{color:#6b7280;font-size:15px}
 .big{min-height:44px}.bd{display:inline-flex;align-items:center;justify-content:center;width:84px;height:40px;background:#ffd21e;color:#111;font-weight:800;font-size:21px;border-radius:8px}.top{font-size:15px}.tabs{color:#555;font-size:15px;border-bottom:1px solid #ddd}.promo{color:#b10b1b;font-size:15px}
 .fld{border:1px solid #bbb;border-radius:6px;padding:4px 10px}.keys{color:#333}.kb{justify-content:center;color:#222;font-size:22px}
 .btn{justify-content:center;background:#e30613;color:#fff;border-radius:10px;min-height:46px}</style></body></html>`;
}

/* ---------- mesure ---------- */
const f=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9+]+/g,' ').trim();
const cents=v=>Math.round((+v||0)*100);
const STATE={brouillon:'draft',partage_a_confirmer:'share','gagné':'won',en_attente:'pending'};
function measure(T,c){
 const legs=T.legs||[],sel=c.selections;
 const legOk=(l,s)=>l&&f(l.event)===f(s.match)&&f(l.pick)===f(s.choix)&&f(l.mkText)===f(s.marche)&&Math.abs((l.odds||0)-s.cote)<.006;
 const o={cote:Math.abs((T.total||0)-c.cote)<.006,mise:cents(T.stake)===c.miseCentimes,retour:cents(T.gain)===c.retourCentimes,
  statut:(T.state||(T.status==='won'?'won':'pending'))===STATE[c.etatCapture],type:f(T.type)===f(c.type),
  selections:legs.length===sel.length&&sel.every((s,i)=>legOk(legs[i],s)),
  date:c.dateTicket?(T.placed||'').replace(/^(\d{4})-(\d\d)-(\d\d)T/,'$3/$2/$1 ')===c.dateTicket:!T.placed,
  boost:!!T.boost===c.boost};
 o.selN=sel.length;o.selOK=sel.filter((s,i)=>legOk(legs[i],s)).length;
 o.invent=(!c.dateTicket&&T.placed?1:0);
 o.why=[];if(!o.cote)o.why.push(`cote ${T.total}≠${c.cote}`);if(!o.mise)o.why.push(`mise ${T.stake}`);if(!o.retour)o.why.push(`retour ${T.gain}`);if(!o.statut)o.why.push(`statut ${T.state||T.status}`);if(!o.type)o.why.push(`type ${T.type}`);if(!o.date)o.why.push(`date ${T.placed}`);if(!o.boost)o.why.push(`boost ${T.boost}`);
 sel.forEach((s,i)=>{const l=legs[i];if(!legOk(l,s))o.why.push(`sél.${i+1} ${l?`[${l.event} | ${l.pick} | ${l.mkText} | ${l.odds}]`:'absente'}`)});
 if(legs.length>sel.length)o.why.push(`${legs.length-sel.length} sélection(s) en trop`);
 return o}
const KEYS=['cote','mise','retour','statut','type','selections','date','boost'];
function report(title,rows){
 console.log(`\n${title}`);const n=rows.length;
 for(const k of KEYS)console.log(`  ${k.padEnd(11)} ${rows.filter(r=>r.m[k]).length}/${n}`);
 console.log(`  sélections justes une à une ${rows.reduce((a,r)=>a+r.m.selOK,0)}/${rows.reduce((a,r)=>a+r.m.selN,0)} · valeurs inventées ${rows.reduce((a,r)=>a+r.m.invent,0)} · zones lues ${rows.filter(r=>r.zone!=null).length}/${n} (cote de zone juste ${rows.filter(r=>r.zoneOk).length})`);
 return KEYS.reduce((a,k)=>a+rows.filter(r=>r.m[k]).length,0)}

(async()=>{
 await new Promise(r=>server.listen(0,r));const URL=`http://localhost:${server.address().port}/`;
 const b=await chromium.launch();const ctx=await b.newContext({serviceWorkers:'block'});
 const app=await ctx.newPage();app.on('pageerror',e=>console.log('erreur page :',e.message));
 await app.goto(URL);await app.waitForFunction(()=>!!window.BROCR&&!!window.BRT);
 const read=async(png,name)=>app.evaluate(async([b64,name])=>{const file=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],name,{type:'image/png'});const t0=performance.now();
  try{const r=await BROCR.read(file,{timeout:90000});URL.revokeObjectURL(r.orig);const T=BRT.parseTicket(r.rows.length?r.rows:r.text,{book:'Betclic',zones:r.zones});
   const z=(r.zones||[]).filter(x=>x.cote);
   return{ok:1,ms:Math.round(performance.now()-t0),zone:z.length===1?z[0].cote:null,nz:(r.zones||[]).length,text:r.text,T:JSON.parse(JSON.stringify(T))}}
  catch(e){return{ok:0,err:e.code+' '+e.message}}},[png.toString('base64'),name]);
 const shotOf=async(c,w,dpr)=>{const p=await b.newPage({viewport:{width:w,height:700},deviceScaleFactor:dpr});await p.setContent(screen(c));const png=await p.screenshot({fullPage:true});await p.close();return png};
 const run=async(label,list)=>{const rows=[];
  for(const{c,png}of list){const r=await read(png,c.image);if(!r.ok){console.log(`✗ ${c.image} ${r.err}`);rows.push({m:measure({legs:[]},c),zone:null});continue}
   const m=measure(r.T,c),row={c,m,zone:r.zone,zoneOk:r.zone!=null&&Math.abs(r.zone-c.cote)<.006,T:r.T};rows.push(row);if(process.argv.includes('--texte'))console.log('\n===== '+c.image+'\n'+r.text);
   console.log(`${m.why.length?'·':'✓'} ${c.image} ${r.ms} ms · zones ${r.nz}${r.zone!=null?` (${r.zone})`:''}${m.why.length?' · '+m.why.join(' · '):''}`)}
  return{score:report(label,rows),rows}};
 let total=0,max=0;
 // 1) vraies captures, si présentes localement
 const real=fs.existsSync(CAP)?[...CAS,...REELS].filter(c=>fs.existsSync(path.join(CAP,c.image))):[];
 if(real.length){console.log(`Captures originales trouvées : ${real.length}`);const R=await run(`Vraies captures (${real.length})`,real.map(c=>({c,png:fs.readFileSync(path.join(CAP,c.image))})));total+=R.score;max+=real.length*KEYS.length}
 else console.log('Aucune capture originale dans tests/betclic/captures/ : mesure sur écrans reconstitués uniquement.');
 if(process.argv.includes('--reels')){await b.close();server.close();return}
 // 2) écrans reconstitués, plusieurs largeurs (iPhone 1290/1179/828 px, iPad 2048 px)
 const SIZES=QUICK?[[430,3]]:[[430,3],[393,3],[414,2],[1024,2]];let last=null;
 for(const[w,d]of SIZES){const list=[];for(const c of CAS)list.push({c,png:await shotOf(c,w,d)});
  console.log(`\nÉcrans reconstitués, largeur ${w*d} px`);const R=await run(`Reconstitués ${w*d} px`,list);total+=R.score;max+=CAS.length*KEYS.length;if(w===430)last=R.rows}
 // 3) imports multiples : ne pas fusionner des tickets distincts aux montants ou joueurs communs
 const byImg=Object.fromEntries(last.map(r=>[r.c.image,r.T]));
 const M=await app.evaluate(L=>{const g=ids=>BRT.sameTicket(ids.map(i=>L[i]).filter(Boolean)),n=ids=>BRT.groupTickets?BRT.groupTickets(ids.map(i=>L[i]).filter(Boolean)).length:-1,k=Object.keys(L);
  return{a:g(['IMG_9666.png','IMG_9670.png']),b:g(['IMG_9675.png','IMG_9677.png']),all:g(k),n:k.length,ga:n(['IMG_9666.png','IMG_9670.png']),gb:n(['IMG_9675.png','IMG_9677.png']),gall:n(k),gdup:n(k.flatMap(x=>[x,x]))}},byImg);
 const multi=[['9666 et 9670 restent distincts',!M.a],['9675 et 9677 restent distincts',!M.b],['11 imports ensemble : pas de fusion',!M.all]];
 if(M.ga>=0)multi.push(['regroupement : 9666/9670 → 2 tickets',M.ga===2],['regroupement : 9675/9677 → 2 tickets',M.gb===2],[`regroupement : ${M.n} captures → ${M.n} tickets`,M.gall===M.n],[`chaque capture importée deux fois de suite → ${M.n} tickets (doublons écartés)`,M.gdup===M.n]);
 console.log('\nImports multiples');for(const[l,v]of multi)console.log(`  ${v?'✓':'✗'} ${l}`);
 // 4) paramètres du moteur restaurés après la lecture des pastilles (même en cas d'annulation)
 const plain=await (async()=>{const p=await b.newPage({viewport:{width:430,height:400},deviceScaleFactor:3});await p.setContent('<body style="font:18px Arial;padding:20px">Lens - Nantes<br>Résultat (T.Rég)<br>Lens 1,85<br>Mise 10,00 €</body>');const x=await p.screenshot();await p.close();return x})();
 const zpng=await shotOf(CAS.find(c=>c.type!=='simple'),430,3);
 const Q=await app.evaluate(async([a,z])=>{const mk=b=>new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'c.png',{type:'image/png'});const t=async f=>{const r=await BROCR.read(f);URL.revokeObjectURL(r.orig);return r};
  const o={};await t(mk(z));o.after=(await t(mk(a))).text;BROCR.abort();o.fresh=(await t(mk(a))).text;
  const p=t(mk(z));await new Promise(r=>setTimeout(r,60));BROCR.abort();try{await p;o.ab='fini'}catch(e){o.ab=e.code}
  o.afterAbort=(await t(mk(a))).text;o.busy=BROCR.busy();return o},[plain.toString('base64'),zpng.toString('base64')]);
 const rob=[['lecture normale identique après les pastilles',Q.after===Q.fresh&&/Lens/.test(Q.fresh)],['annulation pendant la lecture : arrêt propre',Q.ab==='abort'||Q.ab==='fini'],['lecture normale identique après annulation',Q.afterAbort===Q.fresh],['aucune lecture restée active',!Q.busy]];
 console.log('\nRobustesse du moteur');for(const[l,v]of rob)console.log(`  ${v?'✓':'✗'} ${l}`);
 process.exitCode=multi.every(x=>x[1])&&rob.every(x=>x[1])?0:1;
 console.log(`\nScore global : ${total}/${max} champs (${(total/max*100).toFixed(1)} %) · racine ${ROOT}`);
 await b.close();server.close();
})();
