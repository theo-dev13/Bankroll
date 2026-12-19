/* Bankroll : appli hors ligne. Le cache ne contient que les fichiers de l'appli, jamais tes données ni tes identifiants. */
const V='bankroll-v6',EXT='bankroll-fonts',LIB='bankroll-lib';
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('bankroll-')&&k!==V&&k!==EXT&&k!==LIB).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);res(r)},e=>{clearTimeout(t);rej(e)})});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin===location.origin){
  if(r.mode==='navigate'){
   const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./index.html',cp))}return res});
   e.respondWith(timeout(net,4000).catch(()=>caches.match('./index.html').then(m=>m||net)));
   e.waitUntil(net.catch(()=>{}));return;
  }
  e.respondWith(caches.match(r).then(m=>{const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res});if(m){e.waitUntil(net.catch(()=>{}));return m}return net}));
  return;
 }
 // outil de lecture (tesseract, convertisseur HEIC) : versions figées, mises en cache en CORS uniquement
 if(u.hostname==='cdn.jsdelivr.net'&&/^\/npm\/(tesseract\.js(-core)?|@tesseract\.js-data\/fra|heic2any)@\d/.test(u.pathname)){
  e.respondWith(caches.open(LIB).then(c=>c.match(r.url).then(m=>m||fetch(r.url,{mode:'cors',credentials:'omit'}).then(res=>{if(res.ok&&res.type==='cors')c.put(r.url,res.clone());return res}))));return;
 }
 if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
  e.respondWith(caches.open(EXT).then(c=>c.match(r).then(m=>{const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res});if(m){e.waitUntil(net.catch(()=>{}));return m}return net})));
 }
});
