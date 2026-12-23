/* Bankroll : lecture des captures de tickets, entièrement sur l'appareil.
   Moteur Tesseract hébergé avec l'appli (vendor/tesseract), aucune image envoyée.
   - un seul moteur à la fois, recréé après toute erreur, délai dépassé ou annulation ;
   - délai maximal par capture ; annulation qui arrête vraiment le moteur ;
   - captures longues découpées en sections qui se chevauchent, puis recousues ;
   - résolution adaptée à la taille du texte, une seule rotation testée si nécessaire ;
   - toile réutilisée et libérée, image source fermée dans tous les cas. */
(function(){'use strict';
const BASE=new URL('vendor/tesseract/',document.baseURI).href;
/* fichiers Excel et HEIC : ouverts dans un cadre isolé, sans accès aux données de l'appli ; arrêté s'il ne répond pas */
function box(kind,buf,ms=45e3){return new Promise((res,rej)=>{const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts');f.hidden=true;f.src=new URL('vendor/files/box.html',document.baseURI).href;
 const end=(fn,v)=>{clearTimeout(t);removeEventListener('message',on);f.remove();fn(v)},t=setTimeout(()=>end(rej,new Error('Ce fichier met trop de temps à s’ouvrir.')),ms);
 const on=e=>{if(e.source!==f.contentWindow)return;if(e.data?.ready)return f.contentWindow.postMessage({kind,buf},'*');e.data?.error?end(rej,new Error(e.data.error)):end(res,e.data)};
 addEventListener('message',on);document.body.append(f)})}
const cfg={timeout:60e3,initTimeout:90e3,tileArea:3.2e6,maxW:2400,textPx:34};
const E=(m,code)=>Object.assign(new Error(m),{code});
const tick=()=>new Promise(r=>setTimeout(r,0));
const now=()=>performance.now();

function loadScript(src,test){return new Promise((res,rej)=>{if(test())return res();const sc=document.createElement('script');sc.src=src;sc.crossOrigin='anonymous';
 sc.onload=()=>test()?res():rej(E('Outil de lecture incomplet.','load'));
 sc.onerror=()=>{sc.remove();rej(E(navigator.onLine?'Impossible de charger l’outil de lecture. Réessaie dans un instant.':'Pas de connexion : la première lecture a besoin d’internet pour télécharger l’outil (environ 4 Mo).','net'))};document.head.append(sc)})}
let libP=null;const loadLib=()=>libP||(libP=loadScript(BASE+'tesseract.min.js',()=>!!window.Tesseract).catch(e=>{libP=null;throw e}));

/* une lecture = un « job » : délai, annulation, garde sur chaque étape asynchrone */
class Job{
 constructor(ms){this.ms=ms;this.reset();this.aborted=null;this.p=new Promise((_,rej)=>{this.rej=rej});this.p.catch(()=>{});this.settled=new Promise(r=>{this.end=r})}
 reset(){this.deadline=now()+this.ms}
 left(){return this.deadline-now()}
 abort(err){if(this.aborted)return;this.aborted=err;this.rej(err)}
 guard(p,code='timeout',ms){p=Promise.resolve(p);p.catch(()=>{});if(this.aborted)return Promise.reject(this.aborted);let t;const lim=ms??Math.max(0,this.left());
  return Promise.race([p,this.p,new Promise((_,rej)=>{t=setTimeout(()=>rej(E(code==='init'?'Le moteur de lecture met trop de temps à démarrer. Vérifie ta connexion puis réessaie.':'Lecture trop longue : arrêtée après '+Math.round(this.ms/1000)+' s.',code==='init'?'init':'timeout')),lim)})]).finally(()=>clearTimeout(t))}
}

/* l'image est convertie avant d'appeler le moteur : une annulation pendant la conversion ne parle plus à un moteur arrêté */
async function recog(w,cv,job,opt,out){const b=await new Promise((res,rej)=>cv.toBlob(x=>x?res(x):rej(E('Image illisible.','fmt')))),u=new Uint8Array(await b.arrayBuffer());if(job.aborted)throw job.aborted;if(ENG.w!==w)throw E('Lecture interrompue.','abort');return w.recognize(u,opt,out)}
/* moteur : un seul worker, jeté au moindre problème */
const ENG={w:null,p:null,gen:0,idle:0,log:null,
 get(job){clearTimeout(this.idle);if(this.w)return Promise.resolve(this.w);
  if(!this.p){const g=this.gen;
   this.p=loadLib().then(()=>Tesseract.createWorker('fra',1,{workerPath:BASE+'worker.min.js',corePath:BASE,langPath:BASE+'lang',gzip:true,workerBlobURL:false,cacheMethod:'none',
     logger:m=>this.log?.(m),errorHandler:e=>{console.warn('OCR',e)}}))
    .then(async w=>{if(g!==this.gen){w.terminate().catch(()=>{});throw E('Lecture interrompue.','abort')}await w.setParameters({...NORMAL,preserve_interword_spaces:'1',user_defined_dpi:'300'});this.w=w;this.p=null;return w})
    .catch(e=>{this.p=null;throw e.code?e:E(navigator.onLine?'Le moteur de lecture n’a pas pu démarrer sur ce navigateur. Ferme d’autres onglets puis réessaie.':'Pas de connexion : la première lecture a besoin d’internet.','init')});}
  return job.guard(this.p,'init',cfg.initTimeout)},
 kill(){clearTimeout(this.idle);this.gen++;this.p=null;const w=this.w;this.w=null;if(w)w.terminate().catch(()=>{})},
 release(){clearTimeout(this.idle);this.idle=setTimeout(()=>this.kill(),90e3)}};

/* décodage : PNG, JPEG, WEBP, HEIC (natif dans Safari, sinon convertisseur gratuit) */
const isHeic=f=>/image\/hei[cf]/i.test(f.type||'')||/\.hei[cf]$/i.test(f.name||'');
async function decodeImage(file){
 if(!file||!file.size)throw E('Fichier vide ou illisible.','fmt');
 if(file.size>45e6)throw E('Image trop lourde (plus de 45 Mo).','size');
 if(file.type&&!/^image\//.test(file.type)&&!isHeic(file))throw E('Ce fichier n’est pas une image. Choisis une capture PNG, JPEG, WEBP ou HEIC.','fmt');
 const viaBitmap=b=>createImageBitmap(b,{imageOrientation:'from-image'}),viaImg=b=>new Promise((res,rej)=>{const u=URL.createObjectURL(b),i=new Image();i.decoding='async';i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej()};i.src=u});
 const tryAll=async b=>{try{return await viaBitmap(b)}catch{}return viaImg(b)};
 try{return await tryAll(file)}catch{}
 if(isHeic(file)){
  let out;try{out=new Blob([(await box('heic',await file.arrayBuffer())).jpeg],{type:'image/jpeg'})}catch{throw E('Cette photo HEIC n’a pas pu être convertie. Fais plutôt une capture d’écran (PNG).','fmt')}
  return tryAll(out);
 }
 throw E('Format d’image non reconnu. Utilise une capture PNG, JPEG, WEBP ou HEIC.','fmt');
}
const dims=s=>({W:s.width||s.naturalWidth,H:s.height||s.naturalHeight});
const freeCanvas=c=>{if(c){c.width=c.height=0}};
function thumbOf(src,max=900){const{W,H}=dims(src),k=Math.min(1,max/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',.8);freeCanvas(c);return u}

/* aperçu réduit : fond clair ou sombre, contraste, taille du texte, zone utile, sens du texte */
function survey(src){
 const{W,H}=dims(src),sw=Math.min(360,W),k=sw/W,sh=Math.max(1,Math.round(H*k)),c=document.createElement('canvas');c.width=sw;c.height=sh;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,sw,sh);const p=x.getImageData(0,0,sw,sh).data;freeCanvas(c);
 const n=sw*sh,g=new Uint8Array(n),gm=new Uint8Array(n),gx=new Uint8Array(n),hist=new Uint32Array(256);for(let i=0,j=0;j<n;i+=4,j++){const v=(p[i]*77+p[i+1]*150+p[i+2]*29)>>8;g[j]=v;gm[j]=Math.min(p[i],p[i+1],p[i+2]);gx[j]=Math.max(p[i],p[i+1],p[i+2]);hist[v]++}
 let acc=0,med=0;for(let v=0;v<256;v++){acc+=hist[v];if(acc>=n/2){med=v;break}}
 let lo=0,hi=255,a=0;for(let v=0;v<256;v++){a+=hist[v];if(a<=n*.01)lo=v;if(a<n*.99)hi=v}if(hi-lo<40){lo=0;hi=255}
 const rowInk=new Uint16Array(sh),colInk=new Uint16Array(sw);for(let y=0;y<sh;y++)for(let X=0;X<sw;X++)if(Math.abs(g[y*sw+X]-med)>55){rowInk[y]++;colInk[X]++}
 const runs=(prof,len,min)=>{const r=[];let s=-1;for(let i=0;i<=len;i++){const on=i<len&&prof[i]>min;if(on&&s<0)s=i;if(!on&&s>=0){r.push(i-s);s=-1}}return r};
 const rr=runs(rowInk,sh,sw*.004),cr=runs(colInk,sw,sh*.004),srt=rr.filter(v=>v>=2).sort((a,b)=>a-b),mh=srt.length?srt[srt.length>>1]:0;
 let t=0,b=sh-1,l=0,r=sw-1;while(t<b&&rowInk[t]<=sw*.002)t++;while(b>t&&rowInk[b]<=sw*.002)b--;while(l<r&&colInk[l]<=sh*.002)l++;while(r>l&&colInk[r]<=sh*.002)r--;
 // fond de chaque rangée (médiane) et contraste local : pour les captures à plusieurs fonds (bandeau rouge, carte sombre)
 // fond sombre : canal le plus faible (les couleurs vives rejoignent le fond) ; fond clair : canal le plus fort
 const rowBg=new Uint8Array(sh),rowDv=new Uint8Array(sh),rowLt=new Uint8Array(sh),tmp=new Uint8Array(sw);
 for(let y=0;y<sh;y++){tmp.set(g.subarray(y*sw,y*sw+sw));tmp.sort();const lt=tmp[sw>>1]>=128,G=lt?gx:gm;rowLt[y]=lt?1:0;tmp.set(G.subarray(y*sw,y*sw+sw));tmp.sort();const bg=tmp[sw>>1];rowBg[y]=bg;const d=new Uint8Array(sw);for(let X=0;X<sw;X++)d[X]=Math.abs(G[y*sw+X]-bg);d.sort();rowDv[y]=d[Math.floor(sw*.98)]}
 const win=Math.max(3,Math.round(mh||6)),rowSpan=new Uint8Array(sh);for(let y=0;y<sh;y++){let m=0;for(let j=Math.max(0,y-win);j<=Math.min(sh-1,y+win);j++)if(rowDv[j]>m)m=rowDv[j];rowSpan[y]=Math.max(90,m)}
 const bgs=new Set();for(let y=0;y<sh;y+=4){tmp.set(g.subarray(y*sw,y*sw+sw));tmp.sort();bgs.add(tmp[sw>>1]>>5)}
 return{dark:med<100,lo,hi,textH:mh/k,rowBg,rowSpan,rowLt,multi:bgs.size>2,bounds:{t:t/k,b:(b+1)/k,l:l/k,r:(r+1)/k},rowRuns:rr.length,colRuns:cr.length,rowInk,k}
}

/* tuile : niveaux de gris, contraste étiré, inversion du mode sombre, netteté légère ; renvoie la netteté mesurée */
async function paintTile(cv,src,T,sv,lut){
 const x=cv.getContext('2d',{willReadFrequently:true});cv.width=T.w;cv.height=T.h;x.imageSmoothingQuality='high';x.setTransform(1,0,0,1,0,0);
 if(!T.rot)x.drawImage(src,T.l/T.k,T.y/T.k,T.w/T.k,T.h/T.k,0,0,T.w,T.h);
 else{const{W,H}=dims(src),OW=T.rot%180?H*T.k:W*T.k,OH=T.rot%180?W*T.k:H*T.k;x.translate(-T.l,-T.y);x.translate(OW/2,OH/2);x.rotate(T.rot*Math.PI/180);x.drawImage(src,-W*T.k/2,-H*T.k/2,W*T.k,H*T.k);x.setTransform(1,0,0,1,0,0)}
 const W=T.w,H=T.h,d=x.getImageData(0,0,W,H),p=d.data,g=new Uint8Array(W*H);
 if(!T.rot&&sv.multi&&!T.classic){// fond variable : écart au fond local de la rangée, texte foncé sur blanc quel que soit le thème
  const n=sv.rowBg.length;for(let y=0;y<H;y++){const pr=Math.min(n-1,Math.max(0,Math.floor((T.y+y)/T.k*sv.k))),bg=sv.rowBg[pr],sp=sv.rowSpan[pr]*.85,lt=sv.rowLt[pr];
   for(let X=0,i=y*W*4,j=y*W;X<W;X++,i+=4,j++){const r=p[i],gg=p[i+1],b=p[i+2],v=lt?(r>gg?(r>b?r:b):(gg>b?gg:b)):(r<gg?(r<b?r:b):(gg<b?gg:b)),t=Math.abs(v-bg)/sp*255;g[j]=t>=255?0:255-t}}}
 else for(let i=0,j=0;j<g.length;i+=4,j++)g[j]=lut[(p[i]*77+p[i+1]*150+p[i+2]*29)>>8];
 await tick();
 let s=0,s2=0,n=0;
 for(let y=0;y<H;y++){if(y%220===219)await tick();const row=y*W;
  for(let X=0;X<W;X++){const i=row+X;let v=g[i];if(y&&X&&y<H-1&&X<W-1){const lap=4*v-g[i-1]-g[i+1]-g[i-W]-g[i+W];if(!(y%3)&&!(X%3)){s+=lap;s2+=lap*lap;n++}v=v+lap*.13}const o=i*4;p[o]=p[o+1]=p[o+2]=v<0?0:v>255?255:v;p[o+3]=255}}
 x.putImageData(d,0,0);return n?s2/n-(s/n)**2:0;
}

/* rangées de texte reconstruites à partir de la position des mots ; repli sur le texte brut */
function rowsOf(data){
 const W=[];for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[])for(const w of l.words||[]){const t=(w.text||'').trim();if(t)W.push({t,c:w.confidence,x0:w.bbox.x0,x1:w.bbox.x1,y0:w.bbox.y0,y1:w.bbox.y1})}
 W.sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1));const R=[];
 for(const w of W){const h=w.y1-w.y0,cy=(w.y0+w.y1)/2;let best=null,bo=0;
  for(const r of R.slice(-6)){const ov=Math.min(r.y1,w.y1)-Math.max(r.y0,w.y0),rh=r.y1-r.y0;const f=ov/Math.min(h,rh);if(f>.55&&Math.abs(cy-(r.y0+r.y1)/2)<Math.max(h,rh)*.6&&f>bo){bo=f;best=r}}
  if(best){best.w.push(w);best.y0=Math.min(best.y0,w.y0);best.y1=Math.max(best.y1,w.y1)}else R.push({w:[w],y0:w.y0,y1:w.y1})}
 return R.map(r=>{r.w.sort((a,b)=>a.x0-b.x0);const h=Math.max(...r.w.map(w=>w.y1-w.y0));let t='';r.w.forEach((w,i)=>{if(i){const gap=w.x0-r.w[i-1].x1;t+=gap>h*1.6?'  ':' '}t+=w.t});
  return{t,cf:Math.round(r.w.reduce((a,w)=>a+w.c,0)/r.w.length),y:r.y0,h:r.y1-r.y0,x0:r.w[0].x0,x1:r.w.at(-1).x1}}).sort((a,b)=>a.y-b.y);
}
function rowsSafe(data,th){let R=[];try{R=rowsOf(data)}catch{}
 if(!R.length&&data?.text){const L=String(data.text).split(/\r?\n/).map(t=>t.trim()).filter(Boolean);R=L.map((t,i)=>({t,cf:Math.round(data.confidence||50),y:Math.round((i+.5)/L.length*th),h:1,raw:1}))}
 return R}

/* pastilles jaunes de cote (méthode zones.mjs, bornes élargies aux écrans 1179 px et iPad où la pastille est plus large ou plus basse en proportion) :
   pixels d'origine, avant toute préparation. Une zone est une candidate, jamais une preuve. */
function zonesJaunes(data,sw,x0,w,h){const rows=[],out=[];
 for(let y=0;y<h;y++){let a=w,b=-1,n=0;
  for(let x=Math.max(x0,Math.floor(w*.74));x<w;x++){const k=(y*sw+x-x0)*4;
   if(data[k]>205&&data[k+1]>164&&data[k+2]<135&&data[k]-data[k+2]>90){if(x<a)a=x;b=x;n++}}
  if(n<w*.024||b-a>w*.24||a<=w*.745)continue;
  const r=rows[rows.length-1];if(!r||y-r.end>3)rows.push({start:y,end:y,a,b});else{r.end=y;r.a=Math.min(a,r.a);r.b=Math.max(b,r.b)}}
 for(const{start,end,a,b}of rows){const height=end-start+1,width=b-a+1;if(height<Math.max(14,w*.03)||height>w*.15||width<w*.06)continue;
  const pad=Math.round(height*.16);out.push({left:a+3,top:start+pad,width:width-6,height:height-2*pad})}
 return out}
const coteLue=raw=>{const s=String(raw||'').trim().replace(/\s/g,'');return/^\d{1,3}[.,]\d{2}$/.test(s)&&Number(s.replace(',','.'))>=1?Number(s.replace(',','.')):null};
const NORMAL={tessedit_pageseg_mode:'11',tessedit_char_whitelist:''},DIGITS={tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789,.'};
async function readZones(job,w,src){
 const{W,H}=dims(src);if(W<300||W*H>4e7)return[];
 const x0=Math.floor(W*.74),sw=W-x0,cv=document.createElement('canvas');cv.width=sw;cv.height=H;
 try{const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(src,x0,0,sw,H,0,0,sw,H);
  const R=zonesJaunes(x.getImageData(0,0,sw,H).data,sw,x0,W,H);if(!R.length||R.length>8)return R.map(r=>({...r,raw:'',cote:null}));
  const out=[];if(ENG.w!==w)throw E('Lecture interrompue.','abort');await job.guard(w.setParameters(DIGITS));
  try{for(const r of R){const res=await job.guard(recog(w,cv,job,{rectangle:{left:r.left-x0,top:r.top,width:r.width,height:r.height}},{text:true}));const raw=(res.data.text||'').trim();
    out.push({...r,raw,cote:coteLue(raw),entier:/^\d{1,3}$/.test(raw)?+raw:0,conf:Math.round(res.data.confidence||0)})}}
  finally{// paramètres de lecture normale restaurés, même après une erreur ; sinon le moteur est jeté
   try{if(!job.aborted&&ENG.w===w)await job.guard(w.setParameters(NORMAL),'timeout',5000);else ENG.kill()}catch{ENG.kill()}}
  return out}
 finally{freeCanvas(cv)}}
const isShot=f=>/png/i.test(f.type||'')||/\.png$/i.test(f.name||'');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let cur=null;
async function read(file,o={}){
 if(cur){cur.abort(E('Lecture interrompue.','abort'));ENG.kill();await cur.settled}
 const job=new Job(o.timeout||cfg.timeout);cur=job;
 const step=s=>{if(!job.aborted)o.onStep?.(s)},prog=v=>{if(!job.aborted)o.onProgress?.(clamp(v,0,1))};
 let src=null,cv=null;const out={rows:[],text:'',thumb:'',orig:'',dark:false,sharp:999,conf:0,tiles:0,read:0,partial:false,rot:0,ms:0,zones:[]};const t0=now();
 try{
  step('decode');src=await job.guard(decodeImage(file));
  out.orig=URL.createObjectURL(file);out.thumb=thumbOf(src);
  const sv=survey(src);out.dark=sv.dark;await tick();
  ENG.log=m=>{if(job.aborted)return;if(m.status==='recognizing text'){if(job.tile!=null)prog((job.tile+m.progress)/job.n)}else if(/load|initiali/i.test(m.status||''))o.onLoad?.(m.progress||0)};
  step('engine');let w=await ENG.get(job);job.reset();
  // sens du texte : une photo tournée a des « lignes » verticales ; on ne teste qu'un sens
  let rot=0;if(!isShot(file)&&sv.colRuns>sv.rowRuns*1.6&&sv.colRuns>=6)rot=90;
  // cotes en pastille jaune lues d'abord, sur l'image d'origine (capture droite uniquement)
  if(!rot){step('zones');try{out.zones=await readZones(job,w,src)}catch(e){if(job.aborted)throw e;out.zones=[]}if(!ENG.w){w=await ENG.get(job)}}
  const{W,H}=dims(src),sw=rot%180?H:W,sh=rot%180?W:H,th=rot?0:sv.textH;
  let k=th>4?cfg.textPx/th:sw<1000?1600/sw:sw>2200?2200/sw:1;k=clamp(k,.45,2.6);if(sw*k>cfg.maxW)k=cfg.maxW/sw;
  const bd=rot?{t:0,b:sh,l:0,r:sw}:sv.bounds,m=14,l=Math.max(0,Math.floor(bd.l*k)-m),r=Math.min(Math.round(sw*k),Math.ceil(bd.r*k)+m),top=Math.max(0,Math.floor(bd.t*k)-m),bot=Math.min(Math.round(sh*k),Math.ceil(bd.b*k)+m);
  const cw=Math.max(32,r-l),tileH=clamp(Math.round(cfg.tileArea/cw),700,2600),ov=clamp(Math.round((th>4?th*k:40)*3.2),90,260);
  const tiles=[];for(let y=top;y<bot;){const e=Math.min(bot,y+tileH);tiles.push({y,h:e-y});if(e>=bot)break;y=e-ov}
  if(tiles.length>1&&tiles.at(-1).h<ov*1.5){const a=tiles.pop();tiles.at(-1).h=a.y+a.h-tiles.at(-1).y}
  job.n=tiles.length;out.tiles=tiles.length;out.rot=rot;
  const raw=sv.lo,rng=Math.max(1,sv.hi-sv.lo),lut=new Uint8ClampedArray(256);for(let v=0;v<256;v++){let t=(v-raw)/rng*255;if(sv.dark)t=255-t;lut[v]=t}
  cv=document.createElement('canvas');let confSum=0,sharpMin=Infinity;
  const tryRot=async(T)=>{const s=await paintTile(cv,src,T,sv,lut);const res=await job.guard(recog(w,cv,job,{rotateAuto:!isShot(file)},{blocks:true,text:true}));return{s,res}};
  for(let i=0;i<tiles.length;i++){job.tile=i;step('read');
   const T={...tiles[i],l,w:cw,k,rot};
   let{s,res}=await tryRot(T);
   // photo tournée : premier essai médiocre → l'autre sens, une seule fois
   if(i===0&&rot===90&&(res.data.confidence||0)<55){const T2={...T,rot:270};const b=await tryRot(T2);if((b.res.data.confidence||0)>(res.data.confidence||0)){({s,res}=b);rot=270;out.rot=270}}
   // contraste par fond local peu concluant (rendu différent selon le navigateur) : relecture avec le réglage global, la meilleure est gardée
   if(!T.rot&&sv.multi){const sc=r=>(r.data.confidence||0)*Math.min(30,(r.data.text||'').split(/\s+/).filter(w=>w.length>1).length);
    if((res.data.confidence||0)<70||sc(res)<600){const b=await tryRot({...T,classic:1});if(sc(b.res)>sc(res))({s,res}=b)}}
   sharpMin=Math.min(sharpMin,s);confSum+=res.data.confidence||0;
   const R=rowsSafe(res.data,T.h).map(x=>({...x,y:x.y+T.y}));
   const cutA=i?tiles[i].y+ov/2:-Infinity,cutB=i<tiles.length-1?tiles[i+1].y+ov/2:Infinity;
   for(const x of R){const cy=x.y+x.h/2;if(cy<cutA||cy>=cutB)continue;
    const dup=out.rows.slice(-4).some(p=>p.t===x.t&&Math.abs(p.y-x.y)<Math.max(p.h,x.h)*2);if(!dup)out.rows.push(x)}
   out.read=i+1;prog((i+1)/tiles.length);await tick();
  }
  out.sharp=sharpMin===Infinity?999:sharpMin;out.conf=Math.round(confSum/Math.max(1,out.read));
  return out;
 }catch(e){
  const err=e&&e.code?e:E(String(e?.message||e||'Lecture impossible'),'ocr');
  if(err.code!=='fmt'&&err.code!=='size'&&err.code!=='net')ENG.kill();
  // délai dépassé après au moins une section : on garde ce qui a été lu
  if(err.code==='timeout'&&out.rows.length){out.partial=true;out.conf=out.conf||50;out.err=err.message;return out}
  if(out.orig){URL.revokeObjectURL(out.orig)}throw err;
 }finally{
  out.ms=Math.round(now()-t0);out.text=out.rows.map(r=>r.t).join('\n');
  freeCanvas(cv);try{src?.close?.()}catch{}src=null;ENG.log=null;if(cur===job)cur=null;job.end();if(ENG.w)ENG.release();
 }
}
function abort(){if(cur)cur.abort(E('Lecture annulée.','abort'));ENG.kill()}
/* image prête pour la lecture IA : JPEG (côté long ≤ 2000 px), aperçu et original, sans OCR */
async function prepare(file,max=2000){const src=await decodeImage(file);const{W,H}=dims(src),k=Math.min(1,max/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);
 const jpeg=c.toDataURL('image/jpeg',.85);freeCanvas(c);const thumb=thumbOf(src);try{src.close?.()}catch{}return{jpeg:jpeg.slice(jpeg.indexOf(',')+1),thumb,orig:URL.createObjectURL(file)}}
window.BROCR={box,read,abort,isHeic,cfg,ready:()=>!!ENG.w,busy:()=>!!cur,rowsOf,zonesJaunes,coteLue,prepare};
})();
