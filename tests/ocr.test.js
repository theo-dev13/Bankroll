/* Lecture des images (OCR réel, sur des captures GÉNÉRÉES) puis interprétation : node tests/ocr.test.js
   Nécessite Playwright + Chromium. Les images sont fabriquées à partir du corpus synthétique
   (thème clair, sombre, petite résolution, très longue capture, photo tournée) : ce ne sont pas
   de vraies captures d'applis, les chiffres ne valent que pour ces images. */
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const F=require('./fixtures/tickets.js'),{score,textRate}=require('./compare.js');
const ROOT=path.resolve(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});

const STY={light:{bg:'#ffffff',fg:'#111418',mut:'#6b7280',acc:'#d9001b'},dark:{bg:'#0f1115',fg:'#f2f4f7',mut:'#9aa1ad',acc:'#ff4d5e'},winamax:{bg:'#111111',fg:'#ffffff',mut:'#b0b0b0',acc:'#e3001b'},unibet:{bg:'#f4f6f4',fg:'#0b1f12',mut:'#5b6b60',acc:'#147b45'}};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function html(text,st,font=17){const S=STY[st];
 const rows=text.split('\n').map(l=>{const p=l.split(/\s{3,}/);return p.length>1?`<div class="r"><b>${esc(p[0])}</b><b>${esc(p.slice(1).join(' '))}</b></div>`:/^(simple|combin|pari|bet builder|winamax|unibet|cote totale|mise|gains)/i.test(l)?`<div class="h">${esc(l)}</div>`:`<div>${esc(l)}</div>`}).join('');
 return`<html><body style="margin:0;background:${S.bg};color:${S.fg};font:${font}px/1.5 -apple-system,Helvetica,Arial,sans-serif"><div style="height:44px;background:${S.acc}"></div><div style="padding:18px 20px 30px">${rows}</div><style>.r{display:flex;justify-content:space-between;gap:12px;font-weight:600}.h{font-weight:700}div>div{margin:3px 0}div>div:nth-child(4n+3){color:${S.mut}}</style></body></html>`}
const longCombo=n=>{const T=['Lens - Nantes','Lyon - Lille','Nice - Brest','Rennes - Reims','Monaco - Lorient','Toulouse - Angers','Arsenal - Everton','Chelsea - Fulham','Liverpool - Leeds','Inter Milan - Genoa','Juventus - Parme','Naples - Côme','Séville - Getafe','Valence - Gérone'],O=[1.62,1.75,1.8,1.45,1.5,1.9,1.4,1.55,1.3,1.65,1.7,1.35,1.85,2.05];
 const legs=T.slice(0,n).map((e,i)=>({e,p:e.split(' - ')[0],o:O[i]}));const tot=+legs.reduce((a,l)=>a*l.o,1).toFixed(2);
 const text=[`Combiné (${n})`,'En cours',...legs.flatMap(l=>[`${l.p}   ${l.o.toFixed(2).replace('.',',')}`,'Résultat (T.Rég)',l.e,'sam. 21 déc. • 17:00']),`Cote totale ${tot.toFixed(2).replace('.',',')}`,'Mise 2,00 €',`Gains potentiels ${(tot*2).toFixed(2).replace('.',',')} €`].join('\n');
 return{id:`long-combine-${n}`,text,x:{book:'Betclic',type:'Combiné',stake:2,total:tot,gain:+(tot*2).toFixed(2),legs:legs.map(l=>({event:l.e.replace(' - ',' – '),pick:l.p,odds:l.o}))}}};

(async()=>{
 await new Promise(r=>server.listen(0,r));const URL=`http://localhost:${server.address().port}/`;
 const b=await chromium.launch();
 const shot=await b.newPage({viewport:{width:390,height:600},deviceScaleFactor:3});
 const app=await b.newPage();app.on('pageerror',e=>console.log('erreur page :',e.message));
 await app.goto(URL);await app.waitForFunction(()=>!!window.BROCR&&!!window.BRT);
 const pick=id=>F.find(f=>f.id===id);
 const CASES=[
  ...['betclic-simple','betclic-combine-3','betclic-boost','betclic-freebet','betclic-betbuilder','betclic-cashout-effectue','incomplet-sans-mise'].map(id=>({f:pick(id),st:'light',tag:'clair'})),
  ...['betclic-simple','betclic-combine-3','winamax-simple','winamax-combine','winamax-boost'].map(id=>({f:pick(id),st:id.startsWith('winamax')?'winamax':'dark',tag:'sombre'})),
  ...['unibet-simple','unibet-combine','unibet-superboost'].map(id=>({f:pick(id),st:'unibet',tag:'clair'})),
  {f:pick('betclic-combine-3'),st:'light',tag:'petite résolution (×2)',dpr:2},
  {f:longCombo(12),st:'light',tag:'capture très longue'},
  {f:longCombo(12),st:'dark',tag:'capture très longue sombre'},
  {f:pick('winamax-simple'),st:'light',tag:'photo tournée (JPEG)',rot:1},
 ];
 const res=[];
 for(const c of CASES){
  await shot.setViewportSize({width:390,height:600});
  const pg=c.dpr?await b.newPage({viewport:{width:390,height:600},deviceScaleFactor:c.dpr}):shot;
  await pg.setContent(html(c.f.text,c.st));let png=await pg.screenshot({fullPage:true});if(c.dpr)await pg.close();
  let type='image/png',name='capture.png';
  if(c.rot){png=Buffer.from(await app.evaluate(async b64=>{const i=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))]));const cv=document.createElement('canvas');cv.width=i.height;cv.height=i.width;const x=cv.getContext('2d');x.translate(cv.width,0);x.rotate(Math.PI/2);x.drawImage(i,0,0);const bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',.85));return btoa(String.fromCharCode(...new Uint8Array(await bl.arrayBuffer())))},png.toString('base64')),'base64');type='image/jpeg';name='photo.jpg'}
  const out=await app.evaluate(async([b64,type,name])=>{const f=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],name,{type});const t0=performance.now();
   try{const r=await BROCR.read(f,{timeout:90000});const t1=performance.now();const T=BRT.parseTicket(r.rows.length?r.rows:r.text);URL.revokeObjectURL(r.orig);
    return{ok:1,ocrMs:Math.round(t1-t0),parseMs:+(performance.now()-t1).toFixed(1),tiles:r.tiles,rot:r.rot,conf:r.conf,text:r.text,T:{book:T.book,type:T.type,status:T.status,stake:T.stake,total:T.total,gain:T.gain,cash:T.cash||0,free:T.free,boost:T.boost,legs:T.legs.map(l=>({event:l.event,pick:l.pick,odds:l.odds,market:l.market,comp:l.comp,sport:l.sport,players:l.players}))}}}
   catch(e){return{ok:0,err:e.code+' '+e.message,ocrMs:Math.round(performance.now()-t0)}}},[png.toString('base64'),type,name]);
  const row={id:c.f.id,tag:c.tag,size:png.length,...out};
  if(out.ok){row.rate=textRate(c.f.text,out.text);row.sc=score(out.T,c.f.x)}
  res.push(row);
  console.log(`${out.ok?'·':'✗'} ${c.f.id} [${c.tag}] ${out.ok?`${out.ocrMs} ms · ${out.tiles} section(s)${out.rot?` · rotation ${out.rot}°`:''} · texte ${(row.rate*100).toFixed(1)} % · champs ${row.sc.ok}/${row.sc.fields}`:out.err}`);
  if(out.ok&&row.sc.bad.length)console.log('    '+row.sc.bad.join('\n    '));
 }
 // ---- robustesse : délai, annulation, lectures simultanées, fichiers invalides, reprise après erreur ----
 await shot.setContent(html(longCombo(14).text,'light'));const big=(await shot.screenshot({fullPage:true})).toString('base64');
 await shot.setContent(html(pick('betclic-simple').text,'light'));const small=(await shot.screenshot({fullPage:true})).toString('base64');
 const R=await app.evaluate(async([big,small])=>{const mk=(b,n='c.png',t='image/png')=>new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n,{type:t});const o={};
  const run=async(f,opt)=>{const t0=performance.now();try{const r=await BROCR.read(f,opt);return{ok:1,ms:Math.round(performance.now()-t0),partial:r.partial,read:r.read,tiles:r.tiles,legs:BRT.parseTicket(r.rows).legs.length}}catch(e){return{ok:0,code:e.code,ms:Math.round(performance.now()-t0)}}};
  o.timeout=await run(mk(big),{timeout:150});
  o.afterTimeout=await run(mk(small),{timeout:60000});
  const p=run(mk(big),{timeout:60000});await new Promise(r=>setTimeout(r,250));const ta=performance.now();BROCR.abort();o.abort=await p;o.abortDelay=Math.round(performance.now()-ta);
  o.afterAbort=await run(mk(small),{timeout:60000});
  const a=run(mk(big),{timeout:60000}),b=run(mk(small),{timeout:60000});o.concurrentFirst=await a;o.concurrentSecond=await b;
  o.notImage=await run(new File(['bonjour'],'a.txt',{type:'text/plain'}),{});
  o.corrupt=await run(new File([new Uint8Array([137,80,78,71,1,2,3,4,5])],'x.png',{type:'image/png'}),{});
  o.empty=await run(new File([],'v.png',{type:'image/png'}),{});
  o.afterErrors=await run(mk(small),{timeout:60000});
  o.busy=BROCR.busy();return o},[big,small]);
 const exp=[['délai dépassé → arrêt (ou lecture partielle conservée)',R.timeout.ok?R.timeout.partial:R.timeout.code==='timeout'],['nouvelle lecture après délai dépassé',R.afterTimeout.ok&&R.afterTimeout.legs===1],
  ['annulation → arrêt immédiat',!R.abort.ok&&R.abort.code==='abort'&&R.abortDelay<500],['nouvelle lecture après annulation',R.afterAbort.ok&&R.afterAbort.legs===1],
  ['lectures simultanées : la première est arrêtée',!R.concurrentFirst.ok&&R.concurrentFirst.code==='abort'],['lectures simultanées : la seconde aboutit',R.concurrentSecond.ok&&R.concurrentSecond.legs===1],
  ['fichier non image refusé',R.notImage.code==='fmt'],['image corrompue refusée sans blocage',!R.corrupt.ok&&R.corrupt.ms<5000],['fichier vide refusé',R.empty.code==='fmt'],
  ['lecture correcte après ces erreurs',R.afterErrors.ok&&R.afterErrors.legs===1],['aucune lecture restée active',!R.busy]];
 console.log('\nRobustesse');for(const[l,v]of exp)console.log(`${v?'·':'✗'} ${l}`);const robFail=exp.filter(e=>!e[1]).length;if(robFail)console.log(JSON.stringify(R));
 const ok=res.filter(r=>r.ok),sum=(k)=>ok.reduce((a,r)=>a+k(r),0);
 console.log('\nRésumé (images générées, pas de vraies captures)');
 console.log(`Images lues : ${ok.length}/${res.length} · temps moyen ${Math.round(sum(r=>r.ocrMs)/ok.length)} ms (max ${Math.max(...ok.map(r=>r.ocrMs))} ms)`);
 console.log(`Taux de reconnaissance du texte : ${(sum(r=>r.rate)/ok.length*100).toFixed(1)} %`);
 console.log(`Exactitude des champs : ${sum(r=>r.sc.ok)}/${sum(r=>r.sc.fields)} (${(sum(r=>r.sc.ok)/sum(r=>r.sc.fields)*100).toFixed(1)} %)`);
 console.log(`Sélections : nombre correct ${sum(r=>r.sc.legsOk)}/${ok.length} tickets · sélections entièrement justes ${sum(r=>r.sc.selOk)}/${sum(r=>r.sc.sel)}`);
 console.log(`Erreurs de mise/gain : ${sum(r=>r.sc.moneyErr)} · erreurs de cote : ${sum(r=>r.sc.oddsErr)} · valeurs inventées : ${sum(r=>r.sc.invent)}`);
 await b.close();server.close();process.exitCode=ok.length===res.length&&!robFail?0:1;
})();
