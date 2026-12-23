/* Bankroll : appli hors ligne. Le cache ne contient que les fichiers de l'appli, jamais tes données ni tes identifiants. */
const V='bankroll-v21',EXT='bankroll-fonts',LIB='bankroll-lib',OCRC='bankroll-ocr-5.1.1';
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./js/app.js','./js/scores.js','./js/notifs.js','./js/ticket.js','./js/ocr.js','./js/auto.js','./js/premium.js','./js/search.js','./js/solde.js','./js/replay.js','./js/wrapped.js','./js/demo.js','./js/friends.js','./css/app.css'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('bankroll-')&&k!==V&&k!==EXT&&k!==LIB&&k!==OCRC&&k!=='bankroll-share').map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* notifications : le texte vient du serveur ; un appui ouvre les paris */
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(Promise.all([self.registration.showNotification(d.title||'Bankroll',{body:d.body||'Un pari a été mis à jour.',tag:d.tag||'bankroll',icon:'./icon-192.png',badge:'./icon-192.png',lang:'fr'}),
  self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.filter(c=>c.url.startsWith(self.registration.scope)).forEach(c=>c.postMessage({push:1})))]))});
self.addEventListener('notificationclick',e=>{e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(c=>c.url.startsWith(self.registration.scope));if(c){c.postMessage({go:'paris'});return c.focus()}return self.clients.openWindow('./#paris')}))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);res(r)},e=>{clearTimeout(t);rej(e)})});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 // partage d'images depuis le menu Partager (Android, ordinateur) : les fichiers restent sur l'appareil
 if(r.method==='POST'&&u.origin===location.origin&&u.pathname.endsWith('/share')){e.respondWith((async()=>{try{const f=await r.formData(),c=await caches.open('bankroll-share');let i=0;
  for(const v of f.getAll('images')){if(v&&v.size){await c.put('./__share/'+Date.now()+'-'+(i++)+'-'+encodeURIComponent(v.name||'capture.png'),new Response(v,{headers:{'Content-Type':v.type||'image/png'}}))}}
  const t=String(f.get('text')||'');return Response.redirect('./?shared=1'+(t&&!i?'&share='+encodeURIComponent(t):''),303)}catch{return Response.redirect('./',303)}})());return}
 if(r.method!=='GET')return;
 // moteur de lecture hébergé avec l'appli : versionné dans son chemin, gardé d'une mise à jour à l'autre
 if(u.origin===location.origin&&u.pathname.includes('/vendor/tesseract/')){
  e.respondWith(caches.open(OCRC).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return;
 }
 if(u.origin===location.origin){
  if(r.mode==='navigate'){
   const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./index.html',cp))}return res});
   e.respondWith(timeout(net,4000).catch(()=>caches.match('./index.html').then(m=>m||net)));
   e.waitUntil(net.catch(()=>{}));return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>{const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res});if(m){e.waitUntil(net.catch(()=>{}));return m}return net}));
  return;
 }
 // outil de lecture (tesseract, convertisseur HEIC) : versions figées, mises en cache en CORS uniquement
 if(u.hostname==='cdnjs.cloudflare.com'&&/^\/ajax\/libs\/(xlsx|pdf\.js)\/\d/.test(u.pathname)){
  e.respondWith(caches.open(LIB).then(c=>c.match(r.url).then(m=>m||fetch(r.url,{mode:'cors',credentials:'omit'}).then(res=>{if(res.ok&&res.type==='cors')c.put(r.url,res.clone());return res}))));return;
 }
 if(u.hostname==='cdn.jsdelivr.net'&&/^\/npm\/(tesseract\.js(-core)?|@tesseract\.js-data\/fra|heic2any)@\d/.test(u.pathname)){
  e.respondWith(caches.open(LIB).then(c=>c.match(r.url).then(m=>m||fetch(r.url,{mode:'cors',credentials:'omit'}).then(res=>{if(res.ok&&res.type==='cors')c.put(r.url,res.clone());return res}))));return;
 }
 if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
  e.respondWith(caches.open(EXT).then(c=>c.match(r).then(m=>{const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res});if(m){e.waitUntil(net.catch(()=>{}));return m}return net})));
 }
});
