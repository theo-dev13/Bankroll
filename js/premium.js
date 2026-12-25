/* Mizlio : expérience premium — tickets Wallet, tableau de bord personnalisable, gestes, apparence, confidentialité. */
(()=>{
const M=window.BRM;if(!M)return;
const B=M.B,$=B.$,esc=B.esc,H=document.documentElement,ui=B.ui;
const touch=()=>matchMedia('(pointer:coarse)').matches;
const anim=()=>!B.reduce();
const findBet=id=>B.bets.find(b=>b.id===id);

/* ================= 9. Apparence ================= */
const ACC={blue:['Mizlio','#8C8FF0'],green:['Vert','#14895a'],violet:['Violet','#7446d8'],orange:['Orange','#c35a12'],pink:['Rose','#cc3570']};
const AP0={acK:'blue',ac:'',glass:62,blur:28,chart:'area',card:'m',density:'normal',motion:'full',haptic:'on'};
const ap=()=>({...AP0,...(ui.ap||{})});
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const mixBlack=(h,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*(1-k)).toString(16).padStart(2,'0')).join('');
/* garantit un contraste suffisant avec le texte blanc des boutons */
const safeAcc=h=>{if(!/^#[0-9a-f]{6}$/i.test(h))return ACC.blue[1];let k=0,x=h;while(1.05/(lum(x)+.05)<3.2&&k<.9){k+=.06;x=mixBlack(h,k)}return x};
function applyAp(){
 const a=ap(),d=H.dataset;
 for(const [k,def] of [['chart','area'],['card','m'],['density','normal'],['motion','full']])a[k]===def?delete d[k]:d[k]=a[k];
 if(a.acK==='blue'&&!a.ac){delete d.accent;H.style.removeProperty('--ac')}else{d.accent='';H.style.setProperty('--ac',a.ac||ACC[a.acK]?.[1]||ACC.blue[1])}
 a.glass===62?H.style.removeProperty('--gO'):H.style.setProperty('--gO',a.glass+'%');
 a.blur===28?H.style.removeProperty('--gB'):H.style.setProperty('--gB',a.blur+'px');
 a.haptic==='off'?d.haptic='off':delete d.haptic;
}
function setAp(k,v){ui.ap={...(ui.ap||{}),[k]:v};if(k==='acK'&&v!=='custom')ui.ap.ac='';B.saveUi();applyAp();if(k==='chart'||k==='acK'||k==='ac')B.drawChart(false);paintAp()}
const segH=(k,opts)=>`<div class="seg" role="group" data-ap="${k}">${opts.map(([v,l])=>`<button type="button" data-v="${v}">${l}</button>`).join('')}</div>`;
function apUI(){
 const d=M.sheet('apDlg','Apparence',{foot:true,cls:'apS'});
 if(!d._init){d._init=1;
  d.body.innerHTML=`<div class="apPrev" aria-hidden="true"><div class="hero card"><div class="lb">Solde disponible</div><div class="amount tnum" data-pv>1 248,50 €</div><svg viewBox="0 0 300 70" class="pvc" preserveAspectRatio="none"><defs><linearGradient id="pvg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".28"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs><path d="M0 58 L40 50 L80 54 L120 38 L160 42 L200 24 L240 30 L300 12 L300 70 L0 70Z" fill="url(#pvg)"/><path d="M0 58 L40 50 L80 54 L120 38 L160 42 L200 24 L240 30 L300 12" fill="none" stroke="var(--acc)" stroke-width="2"/></svg><div class="pvr"><span class="btn pri sm">Nouveau ticket</span><span class="pvl">Sélection</span></div></div></div>
  <div class="grp">Thème</div><div class="list"><div class="li"><div class="grow" id="apTheme"></div></div></div>
  <div class="grp">Couleur d’accentuation</div><div class="list"><div class="li"><div class="sws" role="radiogroup" aria-label="Couleur d’accentuation">${Object.entries(ACC).map(([k,[l,c]])=>`<button type="button" role="radio" data-acc="${k}" style="--c:${c}" aria-label="${l}"><i></i><span>${l}</span></button>`).join('')}<label class="cus" data-acc="custom"><input type="color" id="apCustom" aria-label="Couleur personnalisée"><i></i><span>Perso</span></label></div></div></div>
  <div class="grp">Verre</div><div class="list">
   <div class="li"><div class="grow"><div class="t1">Opacité du verre <b class="tnum" id="apGlassV"></b></div><input type="range" min="45" max="100" step="1" id="apGlass" aria-label="Opacité du verre"></div></div>
   <div class="li"><div class="grow"><div class="t1">Flou <b class="tnum" id="apBlurV"></b></div><input type="range" min="0" max="40" step="1" id="apBlur" aria-label="Intensité du flou"></div></div></div>
  <div class="grp">Affichage</div><div class="list">
   <div class="li col"><div class="t1">Style des graphiques</div>${segH('chart',[['area','Aire'],['line','Ligne'],['bold','Épais']])}</div>
   <div class="li col"><div class="t1">Taille des cartes</div>${segH('card',[['s','Compacte'],['m','Standard'],['l','Grande']])}</div>
   <div class="li col"><div class="t1">Densité</div>${segH('density',[['compact','Serrée'],['normal','Normale'],['airy','Aérée']])}</div>
   <div class="li col"><div class="t1">Animations</div>${segH('motion',[['full','Complètes'],['reduced','Réduites'],['off','Aucune']])}</div>
   <div class="li"><div class="grow"><div class="t1">Retour haptique</div><div class="t2">Vibrations légères lors des gestes</div></div><button class="sw" type="button" role="switch" id="apHap" aria-label="Retour haptique"></button></div></div>`;
  d.foot.innerHTML=`<button type="button" class="btn ghost" id="apReset">Réinitialiser</button><button type="button" class="btn pri" data-x2>Terminé</button>`;
  const seg=$('themeSeg');if(seg){if(!seg.querySelector('[data-v="oled"]'))seg.insertAdjacentHTML('beforeend','<button type="button" data-v="oled">OLED</button>');$('apTheme').append(seg);seg.hidden=false;seg.style.flex='1'}
  d.addEventListener('click',e=>{
   const s=e.target.closest('[data-ap] [data-v]');if(s){setAp(s.parentNode.dataset.ap,s.dataset.v);M.haptic();return}
   const a=e.target.closest('button[data-acc]');if(a){setAp('acK',a.dataset.acc);M.haptic();return}
   if(e.target.closest('[data-x2]'))B.closeSheet(d);
   if(e.target.closest('#apHap')){setAp('haptic',ap().haptic==='off'?'on':'off');M.haptic()}
  });
  $('apCustom').addEventListener('input',e=>{ui.ap={...(ui.ap||{}),acK:'custom',ac:safeAcc(e.target.value)};B.saveUi();applyAp();paintAp()});
  $('apCustom').addEventListener('change',()=>B.drawChart(false));
  $('apGlass').addEventListener('input',e=>setAp('glass',+e.target.value));
  $('apBlur').addEventListener('input',e=>setAp('blur',+e.target.value));
  $('apReset').onclick=()=>{delete ui.ap;ui.theme='dark';B.saveUi();B.applyTheme();B.syncTheme();applyAp();B.drawChart(false);paintAp();B.toast('Apparence par défaut rétablie')};
 }
 paintAp();M.open(d);
}
function paintAp(){
 const d=$('apDlg');if(!d)return;const a=ap();
 d.querySelectorAll('[data-ap]').forEach(g=>g.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===a[g.dataset.ap])));
 d.querySelectorAll('[data-acc]').forEach(b=>{const on=b.dataset.acc===a.acK;if(b.tagName==='BUTTON')b.setAttribute('aria-checked',on);b.classList.toggle('on',on)});
 const cu=d.querySelector('.cus');cu.style.setProperty('--c',a.acK==='custom'&&a.ac?a.ac:'conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red)');if(a.ac)$('apCustom').value=a.ac;
 $('apGlass').value=a.glass;$('apGlassV').textContent=a.glass+' %';$('apBlur').value=a.blur;$('apBlurV').textContent=a.blur+' px';
 $('apHap').setAttribute('aria-checked',a.haptic!=='off');
 d.querySelector('[data-pv]').textContent=B.money(1248.5);
 B.syncTheme();
 const r=$('apRow');if(r)r.querySelector('.t2').textContent=apSum();
}
const apSum=()=>{const a=ap();return[{system:'Automatique',light:'Riviera (clair)',dark:'Minuit (sombre)',oled:'Noir pur'}[ui.theme]||'Automatique',a.acK==='custom'?'Accent personnalisé':ACC[a.acK]?.[0],{s:'cartes compactes',m:'',l:'grandes cartes'}[a.card]].filter(Boolean).join(' · ')};

/* ================= 10. Confidentialité ================= */
const PV0={dbl:true,auto:false,cover:true,auth:true};
const pv=()=>({...PV0,...(ui.priv||{})});
const needAuth=()=>ui.hide&&pv().auth&&B.lockOn();
let authP=null;
function reauth(){
 if(authP)return authP;
 authP=new Promise(res=>{B.lockNow();const t0=Date.now(),iv=setInterval(()=>{if(!B.locked){clearInterval(iv);res(true)}else if(Date.now()-t0>3e5){clearInterval(iv);res(false)}},250)}).finally(()=>authP=null);
 return authP;
}
async function togglePriv(){if(needAuth()&&!(await reauth()))return;B.toggleHide();M.haptic();B.toast(ui.hide?'Montants masqués':'Montants affichés')}
/* intercepte les boutons œil / interrupteur pour exiger Face ID ou le code avant d'afficher */
document.addEventListener('click',e=>{
 const h=e.target.closest('[data-hide],#hideSw');if(!h||!needAuth())return;
 e.stopImmediatePropagation();e.preventDefault();togglePriv();
},true);
/* double tap sur le solde */
let lastTap={t:0,x:0,y:0};
document.addEventListener('pointerup',e=>{
 if(!pv().dbl||!e.target.closest('#hBank'))return;
 const n=Date.now();if(n-lastTap.t<320&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30){lastTap.t=0;clearTimeout(tapT);togglePriv()}else lastTap={t:n,x:e.clientX,y:e.clientY};
});
/* un seul appui sur le solde : le corriger (on attend un éventuel deuxième appui) */
let tapT;
document.addEventListener('click',e=>{if(document.querySelector('.dash.edit'))return;if(e.target.closest('[data-fix]'))return M.fixBalance?.();
 if(!e.target.closest('#hBank'))return;clearTimeout(tapT);if(!pv().dbl)return M.fixBalance?.();if(lastTap.t)tapT=setTimeout(()=>{if(lastTap.t)M.fixBalance?.()},340)});
document.addEventListener('dblclick',e=>{if(e.target.closest('#hBank')&&e.pointerType!=='touch')e.preventDefault()});
/* masquage automatique en arrière-plan et protection de l'aperçu */
const cover=document.createElement('div');cover.id='privCover';cover.setAttribute('aria-hidden','true');cover.innerHTML=`<div>${M.ic('shield')}<b>Mizlio</b></div>`;document.body.append(cover);
const hideAway=()=>{const p=pv();if(p.cover)cover.classList.add('on');if(p.auto&&!ui.hide)B.toggleHide()};
document.addEventListener('visibilitychange',()=>{document.visibilityState==='hidden'?hideAway():setTimeout(()=>cover.classList.remove('on'),B.locked?0:120)});
addEventListener('pagehide',hideAway);addEventListener('pageshow',()=>cover.classList.remove('on'));
function privUI(){
 const d=M.sheet('privDlg','Confidentialité');
 const rows=[['dbl','Double tap sur le solde','Masque ou affiche tous les montants'],['auto','Masquer en quittant l’appli','Les montants restent masqués au retour'],['cover','Protéger l’aperçu','Cache l’écran dans le sélecteur d’applis'],['auth','Face ID ou code pour réafficher',B.lockOn()?'Demandé avant d’afficher les montants':'Active d’abord le verrouillage dans Sécurité']];
 d.body.innerHTML=`<div class="list">${rows.map(([k,t,s])=>`<div class="li"><div class="grow"><div class="t1">${t}</div><div class="t2">${s}</div></div><button class="sw" type="button" role="switch" data-pv="${k}" aria-label="${t}" aria-checked="${pv()[k]}" ${k==='auth'&&!B.lockOn()?'disabled':''}></button></div>`).join('')}</div>
 <p class="hint" style="margin-top:12px">Le masquage cache les montants partout : tableau de bord, paris, statistiques, graphiques et exports d’images. Les pourcentages restent visibles.</p>
 <button type="button" class="btn full" style="margin-top:14px" id="pvNow">${ui.hide?'Afficher les montants':'Masquer maintenant'}</button>`;
 d.body.onclick=e=>{const s=e.target.closest('[data-pv]');if(s&&!s.disabled){ui.priv={...pv(),[s.dataset.pv]:!pv()[s.dataset.pv]};B.saveUi();s.setAttribute('aria-checked',pv()[s.dataset.pv]);M.haptic()}
  if(e.target.closest('#pvNow'))togglePriv().then(()=>{$('pvNow').textContent=ui.hide?'Afficher les montants':'Masquer maintenant'})};
 M.open(d);
}

/* ================= 6. Tickets façon Wallet ================= */
const BK={winamax:'#d4141e',betclic:'#e3001b',unibet:'#147b45',pmu:'#00703c','parions sport':'#0c4ea2',fdj:'#0c4ea2',zebet:'#111827',bwin:'#1a1a1a',pokerstars:'#c8102e',netbet:'#1c2c5b',vbet:'#0b1c3c',genybet:'#d71c24',feelingbet:'#5b2a86',olybet:'#0a6cb6',barriere:'#9c7a2b',betsson:'#f26b21','france pari':'#1f4e9c'};
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const bkCol=n=>{const f=fold(n);for(const k in BK)if(f.includes(k))return BK[k];let h=0;for(const c of f)h=(h*31+c.charCodeAt(0))%360;return`hsl(${h} 45% 38%)`};
const bkMono=n=>{const w=String(n).trim().split(/\s+/);return(w.length>1?w[0][0]+w[1][0]:w[0].slice(0,2)).toUpperCase()};
M.bkTag=n=>n?`<span class="bk" style="--bk:${bkCol(n)}" aria-hidden="true">${esc(bkMono(n))}</span>`:"";
const team=n=>M.logoImg?M.logoImg({n,lo:M.logo?.(n)||'',ab:n.replace(/^(FC|AS|RC|OGC|SC|AJ|US|Stade|Olympique)\s+/i,'').slice(0,3).toUpperCase()},'sm'):'';
const LST={won:'Gagnée',lost:'Perdue',void:'Annulée',pending:'En attente'};
function enhance(art){
 const isC=art.classList.contains('combo'),id=art.dataset.bet||art.dataset.combo,b=findBet(id);if(!b||art.dataset.w)return;
 art.dataset.w='1';art.classList.add('wal','st-'+b.status);
 const live=isC?b.legs.some(l=>B.LIVE.link[b.id+':'+l.id]?.live):B.LIVE.link[b.id]?.live;if(live&&ui.track)art.classList.add('live');
 if(art.classList.contains('mini')||art.classList.contains('tkc'))return;
 const h=art.querySelector('.bet-h');
 if(h&&b.book)h.insertAdjacentHTML('afterbegin',`<span class="bk" style="--bk:${bkCol(b.book)}" title="${esc(b.book)}" aria-hidden="true">${esc(bkMono(b.book))}</span>`);
 const kb=h?.querySelector('[data-menu]');kb?.insertAdjacentHTML('beforebegin',`<button class="ib flipb" type="button" data-flip aria-label="Voir le verso du ticket">${M.ic('flip')}</button>`);
 if(!isC){const tt=B.splitTeams(b.event||'');const ev=art.querySelector('.bet-ev');if(tt&&tt.length===2&&ev)ev.insertAdjacentHTML('afterbegin',`<span class="tms">${team(tt[0])}${team(tt[1])}</span>`)}
 else{const pk=art.querySelector('.bet-pick');if(pk){const L=b.legs,n=L.length;pk.outerHTML=`<ol class="legs">${L.slice(0,3).map(l=>`<li class="ls-${l.st||'pending'}"><i role="img" aria-label="${LST[l.st||'pending']||''}"></i><span>${esc(l.event||'')}</span><small>${esc(l.pick||'')}</small><b class="tnum">${l.odds?B.dec(l.odds):''}</b></li>`).join('')}${n>3?`<li class="more">+ ${n-3} sélection${n-3>1?'s':''}</li>`:''}</ol>`}}
 if(flipped.has(id))showBack(art,b,false);
}
const flipped=new Set();
function backHTML(b){
 const c=B.isCombo(b),p=B.profit(b),pend=b.status==='pending',id=esc(b.id),Lk=B.LIVE.link;
 const kv=(k,v)=>v?`<div><span>${k}</span><b>${v}</b></div>`:'';
 return `<div class="bet-back"><div class="bb-h"><b>Verso du ticket</b><button class="ib" type="button" data-flip aria-label="Revenir au recto">${M.ic('flip')}</button></div>
 <div class="bb-g">${kv('Bookmaker',esc(b.book||'–'))}${kv('Type',esc(c?(b.bb?'Bet Builder':'Combiné · '+b.legs.length):(b.type||'Simple')))}${kv('Date',esc(B.longD(b.date)))}${kv('Sport',esc(b.sport||''))}${kv('Compétition',esc(b.comp||''))}${kv('Cote',B.isAdj(b)?'':B.dec(b.odds))}${kv('Mise',B.money(b.stake)+(b.freebet?' · freebet':''))}${kv(pend?'Retour potentiel':'Résultat',pend?B.money(B.potRet(b)):B.smoney(p))}${b.boost?kv('Bonus','Cote boostée'):''}${!c&&Lk[b.id]?.g?kv('Score',`${Lk[b.id].s1}–${Lk[b.id].s2}${Lk[b.id].live?' · '+esc(Lk[b.id].g.clk||'en direct'):''}`):''}</div>
 ${c?`<ol class="legs full">${b.legs.map(l=>`<li class="ls-${l.st||'pending'}"><i></i><span>${esc(l.event||'')}</span><small>${esc(l.pick||'')}</small><b class="tnum">${l.odds?B.dec(l.odds):''}</b></li>`).join('')}</ol>`:''}
 ${b.note?`<p class="hint">${esc(b.note)}</p>`:''}
 <div class="bb-a">${pend?`<button class="btn sm win" type="button" data-a="won" data-id="${id}">${B.ic('check')}Gagné</button><button class="btn sm lossb" type="button" data-a="lost" data-id="${id}">${B.ic('x')}Perdu</button>`:''}<button class="btn sm" type="button" data-a="edit" data-id="${id}">${B.ic('edit')}Modifier</button><button class="btn sm" type="button" data-a="dup" data-id="${id}">${B.ic('dup')}Dupliquer</button>${c?'':`<button class="btn sm" type="button" data-a="det" data-id="${id}">${B.ic('file')}Fiche</button>`}</div></div>`;
}
function showBack(art,b,animate=true){
 const swap=()=>{art.style.minHeight=art.offsetHeight+'px';art.insertAdjacentHTML('beforeend',backHTML(b));art.classList.add('flipped');flipped.add(b.id)};
 flip(art,swap,animate);
}
function hideBack(art,animate=true){flip(art,()=>{art.querySelector('.bet-back')?.remove();art.classList.remove('flipped');art.style.minHeight='';flipped.delete(art.dataset.bet||art.dataset.combo)},animate)}
function flip(art,swap,animate){
 if(!animate||!anim()||!art.animate){swap();return}
 art.animate([{transform:'perspective(900px) rotateY(0)'},{transform:'perspective(900px) rotateY(90deg)'}],{duration:130,easing:'ease-in'}).onfinish=()=>{swap();art.animate([{transform:'perspective(900px) rotateY(-90deg)'},{transform:'perspective(900px) rotateY(0)'}],{duration:170,easing:'cubic-bezier(.2,.8,.2,1)'})};
}
const toggleFlip=art=>{const b=findBet(art.dataset.bet||art.dataset.combo);if(!b)return;M.haptic();art.classList.contains('flipped')?hideBack(art):showBack(art,b)};
const enhanceAll=root=>root.querySelectorAll('article.bet:not([data-w])').forEach(enhance);
const mo=new MutationObserver(()=>{enhanceAll($('list'));enhanceAll($('detDlg'))});
mo.observe($('list'),{childList:true});
/* ouverture fluide de la fiche depuis le ticket touché */
let fromRect=null;
document.addEventListener('click',e=>{const a=e.target.closest('article.bet');if(a)fromRect={r:a.getBoundingClientRect(),t:Date.now()}},true);
new MutationObserver(()=>{const d=$('detDlg');if(!d.open||!fromRect||Date.now()-fromRect.t>900||!anim())return;const r=fromRect.r;fromRect=null;
 requestAnimationFrame(()=>{const q=d.getBoundingClientRect();if(!q.width)return;const sx=r.width/q.width,sy=Math.min(1,r.height/q.height),dx=r.left-q.left,dy=r.top-q.top;
  d.animate([{transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`,transformOrigin:'top left',opacity:.6,borderRadius:'20px'},{transform:'none',transformOrigin:'top left',opacity:1}],{duration:320,easing:'cubic-bezier(.22,.85,.25,1.05)'})})}).observe($('detDlg'),{attributes:true,attributeFilter:['open']});

/* ================= 8. Gestes ================= */
let dblWait=null,passClick=false,swallow=0;
document.addEventListener('click',e=>{
 if(Date.now()<swallow){e.stopImmediatePropagation();e.preventDefault();return}
 if(passClick){passClick=false;return}
 const art=e.target.closest('#list article.bet');if(!art)return;
 if(e.target.closest('[data-flip]')){e.stopImmediatePropagation();toggleFlip(art);return}
 if(e.target.closest('button,a,input,select,summary,details'))return;
 if(art.classList.contains('flipped')){e.stopImmediatePropagation();return}
 if(art.classList.contains('swiped')){e.stopImmediatePropagation();closeSwipe();return}
 e.stopImmediatePropagation();
 if(art.matches('.tkc.combo')){B.toggleTk(art);M.haptic();return}
 if(art.matches('.mini,.tkc')){B.openDet(art.dataset.bet||art.dataset.combo);return}
 if(dblWait&&dblWait.art===art){clearTimeout(dblWait.t);dblWait=null;toggleFlip(art);return}
 const tg=e.target;clearTimeout(dblWait?.t);
 dblWait={art,t:setTimeout(()=>{dblWait=null;if(!tg.isConnected)return;passClick=true;tg.click()},280)};
},true);

/* glisser horizontalement : actions ; appui long : menu */
let G=null,openSw=null;
const SWA=76;
function closeSwipe(){if(!openSw)return;const a=openSw;openSw=null;a.classList.remove('swiped');a.style.setProperty('--sx','0px');setTimeout(()=>{if(!a.classList.contains('swiped'))a.querySelector('.swa')?.remove()},260)}
function swActions(art,b,side){
 let el=art.querySelector('.swa');if(!el){el=document.createElement('div');el.className='swa';art.prepend(el)}
 const pend=b.status==='pending',id=esc(b.id);
 el.className='swa '+side;
 el.innerHTML=side==='l'?(pend?`<button type="button" tabindex="-1" class="g">${B.ic('check')}<span>Gagné</span></button>`:`<button type="button" data-a="dup" data-id="${id}" class="b">${B.ic('dup')}<span>Dupliquer</span></button>`)
  :pend?`<button type="button" tabindex="-1" class="r">${B.ic('x')}<span>Perdu</span></button>`:`<button type="button" data-a="edit" data-id="${id}" class="n">${B.ic('edit')}<span>Modifier</span></button><button type="button" data-a="del" data-id="${id}" class="r">${B.ic('trash')}<span>Supprimer</span></button>`;
 el.classList.toggle('one',pend);return pend?Math.min(150,art.offsetWidth*.36):el.children.length*SWA;
}
const list=$('list');
list.addEventListener('pointerdown',e=>{
 if(e.button>0)return;const art=e.target.closest('article.bet');
 if(openSw&&openSw!==art)closeSwipe();
 if(!art||art.classList.contains('flipped')||e.target.closest('input,select,.swa'))return;
 G={art,x:e.clientX,y:e.clientY,id:e.pointerId,mode:null,t:setTimeout(()=>{if(G&&!G.mode){G.mode='lp';const kb=art.querySelector('[data-menu]');if(kb){M.haptic(2);swallow=Date.now()+600;B.openMenu(kb)}}},520),base:art.classList.contains('swiped')?parseFloat(art.style.getPropertyValue('--sx'))||0:0};
});
list.addEventListener('pointermove',e=>{
 if(!G||e.pointerId!==G.id||G.mode==='lp'||G.mode==='no')return;
 const dx=e.clientX-G.x,dy=e.clientY-G.y;
 if(!G.mode){if(Math.abs(dx)<9&&Math.abs(dy)<9)return;clearTimeout(G.t);
  if(e.pointerType==='mouse'||Math.abs(dy)>Math.abs(dx)*.8){G.mode='no';return}
  G.mode='sw';G.art.classList.add('dragging');try{G.art.setPointerCapture(e.pointerId)}catch{}}
 const b=findBet(G.art.dataset.bet||G.art.dataset.combo);if(!b)return;
 let x=G.base+dx;const side=x>0?'l':'r';G.w=swActions(G.art,b,side);
 G.pend=b.status==='pending'?(x>0?'won':'lost'):'';const lim=G.w+28;if(Math.abs(x)>lim)x=Math.sign(x)*(lim+(Math.abs(x)-lim)*.25);
 {const on=Math.abs(x)>G.w*(G.pend?.85:.6);if(on&&!G.hap)M.haptic();G.hap=on;G.art.querySelector('.swa')?.classList.toggle('go',on)}
 G.x2=x;G.art.style.setProperty('--sx',x+'px');
});
const endG=e=>{if(!G||(e&&e.pointerId!==G.id))return;clearTimeout(G.t);const g=G;G=null;
 if(g.mode==='lp'){return}
 if(g.mode!=='sw')return;
 g.art.classList.remove('dragging');swallow=Date.now()+350;
 const x=g.x2||0;
 if(g.pend){openSw=g.art;closeSwipe();if(e?.type!=='pointercancel'&&Math.abs(x)>g.w*.85)settle(findBet(g.art.dataset.bet||g.art.dataset.combo),g.pend);return}
 if(Math.abs(x)>g.w*.45){g.art.classList.add('swiped');g.art.style.setProperty('--sx',Math.sign(x)*g.w+'px');openSw=g.art}
 else{openSw=g.art;closeSwipe()}};
list.addEventListener('pointerup',endG);list.addEventListener('pointercancel',endG);
addEventListener('scroll',()=>{if(openSw&&!G)closeSwipe()},{passive:true});
/* pari en cours : glisser à droite = gagné, à gauche = perdu, avec annulation */
function settle(b,st){
 if(!b||!B.store||b.status!=='pending')return;
 const prev=structuredClone(b),nb=B.logChanges(b,{...b,status:st,...(B.isCombo(b)?{manual:true}:{})});B.store.saveBet(nb);M.haptic();
 M.undo(`${st==='won'?'Gagné':'Perdu'} : ${B.smoney(B.profit(nb))}`,()=>B.store.saveBet(prev));
}
document.addEventListener('click',e=>{if(e.target.closest('.swa [data-a]'))closeSwipe()});
M.on('deleted',b=>{M.haptic();M.undo('Pari supprimé',()=>B.store.saveBet(b));return b});

/* tirer pour actualiser */
const ptr=document.createElement('div');ptr.id='ptr';ptr.setAttribute('aria-hidden','true');ptr.innerHTML=M.SV('M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4','i');document.body.append(ptr);
let P=null,busy=false;
addEventListener('touchstart',e=>{if(busy||e.touches.length>1||scrollY>0||document.querySelector('dialog[open]')||e.target.closest('#chartw,.dash.edit,input,textarea,select,.menu'))return;P={y:e.touches[0].clientY,x:e.touches[0].clientX,d:0}},{passive:true});
addEventListener('touchmove',e=>{if(!P)return;const t=e.touches[0],d=t.clientY-P.y;if(Math.abs(t.clientX-P.x)>Math.abs(d)&&P.d<10){P=null;return}
 P.d=Math.max(0,d);const k=Math.min(1,P.d/90);ptr.style.setProperty('--p',k);ptr.classList.toggle('on',P.d>12);if(k>=1&&!P.h){P.h=1;M.haptic()}},{passive:true});
addEventListener('touchend',async()=>{if(!P)return;const go=P.d>=90;P=null;if(!go){ptr.classList.remove('on');return}
 busy=true;ptr.classList.add('spin');
 try{if(!navigator.onLine)B.toast('Hors connexion : données locales affichées');else{const r=await Promise.allSettled([B.sync(),B.track()]);B.render();B.toast(r.some(x=>x.status==='rejected')?'Actualisation partielle':'Données à jour')}}
 finally{busy=false;ptr.classList.remove('spin','on')}},{passive:true});

/* glisser vers le bas pour fermer une fenêtre */
let S=null;
addEventListener('touchstart',e=>{const d=e.target.closest('dialog.sheet[open]');if(!d||d.id==='lockDlg'||innerWidth>=768||e.touches.length>1)return;
 if(e.target.closest('input,textarea,select,[type=range],.chartw,.impL,.map'))return;
 const head=e.target.closest('.grab,.sh'),sb=d.querySelector('.sb'),sc=e.target.closest('.sb');
 if(!head&&!(sc&&sb.scrollTop<=0))return;
 S={d,y:e.touches[0].clientY,x:e.touches[0].clientX,t:Date.now(),dy:0,head:!!head}},{passive:true});
addEventListener('touchmove',e=>{if(!S)return;const t=e.touches[0],dy=t.clientY-S.y;
 if(!S.on){if(Math.abs(t.clientX-S.x)>Math.abs(dy)||dy<6||(!S.head&&S.d.querySelector('.sb').scrollTop>0)){if(Math.abs(dy)>6||Math.abs(t.clientX-S.x)>6)S=null;return}S.on=1;S.d.style.transition='none'}
 S.dy=Math.max(0,dy);S.d.style.transform=`translateY(${S.dy}px)`},{passive:true});
addEventListener('touchend',()=>{if(!S)return;const s=S;S=null;if(!s.on)return;
 const v=s.dy/(Date.now()-s.t);s.d.style.transition='transform .22s cubic-bezier(.2,.8,.2,1)';
 if(s.dy>120||v>.7){s.d.style.transform='translateY(105%)';M.haptic();setTimeout(()=>{s.d.style.transition='none';s.d.style.transform='';B.closeSheet(s.d,'no');requestAnimationFrame(()=>s.d.style.transition='')},200)}
 else{s.d.style.transform='';setTimeout(()=>s.d.style.transition='',230)}},{passive:true});

/* ================= 7. Tableau de bord personnalisable ================= */
const dash=document.querySelector('.dash');
const WD={bal:'Résultat et graphique',sol:'Solde et en jeu',lim:'Limite de la semaine',profit:'Bénéfice net',roi:'ROI',pend:'Tickets en cours',pn:'Nombre de tickets en cours',staked:'Argent engagé',stats:'Réussite et cote moyenne',goal:'Objectif',bud:'Budget',form:'Derniers résultats',recent:'Derniers tickets',cal:'Calendrier',moves:'Transactions récentes'};
/* l'essentiel par défaut ; les autres blocs restent disponibles dans « Personnaliser » */
const REST=[['profit','S',1],['roi','S',1],['pn','S',1],['staked','S',1],['stats','M',1],['bud','M',1],['form','M',1],['cal','M',1],['moves','M',1]];
const DEF={phone:[['bal','L'],['sol','L'],['pend','L'],['lim','L'],['goal','L'],['recent','L',1],...REST.map(([k,s])=>[k,s==='M'?'L':s,1])],
 tablet:[['bal','L'],['sol','L'],['pend','M'],['recent','M'],['lim','M'],['goal','M'],...REST]};
const dev=()=>innerWidth>=768?'tablet':'phone';
let DZ=M.store('dash',{});
/* passage à l'accueil allégé : l'ancienne disposition personnalisée est gardée dans « Dispositions » */
if(!DZ.v2){for(const k of ['phone','tablet'])if(DZ[k]){(DZ.named||(DZ.named=[])).push({n:'Ancien accueil',dev:k,items:DZ[k]});delete DZ[k]}DZ.v2=1;M.save('dash',DZ)}
/* passage à Mizlio : même principe, la disposition d'avant reste dans « Dispositions » */
if(!DZ.v3){for(const k of ['phone','tablet'])if(DZ[k]){(DZ.named||(DZ.named=[])).push({n:'Avant Mizlio',dev:k,items:DZ[k]});delete DZ[k]}DZ.v3=1;M.save('dash',DZ)}
const items=()=>{const cur=DZ[dev()]||DEF[dev()].map(([k,sz,h])=>({k,sz,h:!!h}));const ks=new Set(cur.map(i=>i.k));return[...cur.filter(i=>WD[i.k]),...DEF[dev()].filter(([k])=>!ks.has(k)).map(([k,sz])=>({k,sz,h:true}))]};
const W={};
function buildDash(){
 const kp=dash.querySelector('.kp'),ks=dash.querySelector('.ks'),side=dash.querySelector('.dside');
 const [k1,k2]=kp.querySelectorAll('.kpi'),cells=[...ks.children];
 const staked=document.createElement('div');staked.className='kpi';staked.innerHTML='<div class="label">Argent engagé</div>';const ksv=$('kStaked');ksv.className='v tnum';staked.append(ksv);staked.insertAdjacentHTML('beforeend','<div class="s" id="kEng"></div>');
 const pn=cells[3];pn.classList.add('kpi');pn.firstElementChild.className='label';
 cells[2].remove();pn.remove();
 const mk=(k,el)=>{const w=document.createElement('div');w.className='wg';w.dataset.w=k;w.append(el);W[k]=w;return w};
 const cal=document.createElement('div');cal.className='card';cal.id='calCard';
 const mv=document.createElement('div');mv.className='card';mv.id='mvCard';
 [['bal',dash.querySelector('.hero')],['sol',$('solCard')],['profit',k1],['roi',k2],['lim',$('limCard')],['pend',$('pendCard')],['pn',pn],['staked',staked],['stats',ks],['goal',$('goalCard')],['bud',$('budCard')],['form',$('formCard')],['recent',$('recentCard')],['cal',cal],['moves',mv]].forEach(([k,el])=>dash.append(mk(k,el)));
 kp.remove();side.remove();dash.classList.add('cz');
 for(const k in W)W[k].insertAdjacentHTML('afterbegin',`<div class="wgt" aria-label="${WD[k]}"><button type="button" class="ib hd" data-dz="drag" aria-label="Déplacer ${WD[k]}">${M.SV('M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01','i')}</button><span class="wn">${WD[k]}</span><button type="button" class="ib" data-dz="up" aria-label="Monter">${M.SV('M12 19V5M6 11l6-6 6 6','i')}</button><button type="button" class="ib" data-dz="down" aria-label="Descendre">${M.SV('M12 5v14M6 13l6 6 6-6','i')}</button><button type="button" class="sz" data-dz="size" aria-label="Taille"></button><button type="button" class="ib" data-dz="vis"></button></div>`);
 applyDash();
}
function applyDash(){
 for(const it of items()){const w=W[it.k];if(!w)continue;dash.append(w);w.dataset.sz=it.k==='pend'&&it.sz==='S'?'L':it.sz;w.hidden=it.h&&!dash.classList.contains('edit');w.classList.toggle('off',!!it.h);
  w.querySelector('[data-dz=size]').textContent=it.sz;w.querySelector('[data-dz=size]').setAttribute('aria-label',`Taille ${it.sz==='S'?'petite':it.sz==='M'?'moyenne':'grande'}, changer`);
  const v=w.querySelector('[data-dz=vis]');v.innerHTML=it.h?M.SV('M12 5v14M5 12h14','i'):M.SV('M5 12h14','i');v.setAttribute('aria-label',(it.h?'Afficher ':'Masquer ')+WD[it.k]);v.classList.toggle('add',!!it.h)}
 autoHide();B.drawChart(false);
}
/* objectif, limite et paris en cours : le bloc disparaît quand il n'a rien à dire */
function autoHide(){const ed=dash.classList.contains('edit');for(const [k,id] of [['goal','goalCard'],['lim','limCard'],['pend','pendCard']]){const w=W[k];if(!w)continue;const empty=k==='goal'?!(+B.cfg.goal>0):$(id).hidden;w.hidden=!ed&&(w.classList.contains('off')||empty)}}
const readDom=()=>[...dash.querySelectorAll(':scope>.wg')].map(w=>({k:w.dataset.w,sz:w.dataset.sz,h:w.classList.contains('off')}));
const saveDash=()=>{DZ[dev()]=readDom();M.save('dash',DZ)};
let bar=null;
function enterEdit(){if(dash.classList.contains('edit'))return;closeSwipe();dash.classList.add('edit');M.haptic(2);applyDash();
 if(!bar){bar=document.createElement('div');bar.id='dzBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Personnalisation du tableau de bord');bar.innerHTML=`<button type="button" class="btn sm" data-dz="lay">${M.ic('grid')}Dispositions</button><button type="button" class="btn sm" data-dz="reset">Par défaut</button><button type="button" class="btn pri sm" data-dz="done">Terminé</button>`;document.body.append(bar);bar.addEventListener('click',dzClick)}
 bar.hidden=false;if(!M.store("dzTip"))M.save("dzTip",1),B.toast('Touche une poignée pour déplacer, la lettre pour redimensionner')}
function exitEdit(){dash.classList.remove('edit');if(bar)bar.hidden=true;saveDash();applyDash();M.haptic()}
function dzClick(e){const b=e.target.closest('[data-dz]');if(!b)return;const a=b.dataset.dz,w=b.closest('.wg');
 if(a==='done')return exitEdit();
 if(a==='reset'){const old=DZ[dev()];delete DZ[dev()];M.save('dash',DZ);applyDash();M.undo('Disposition par défaut rétablie',()=>{DZ[dev()]=old;M.save('dash',DZ);applyDash()});return}
 if(a==='lay')return layUI();
 if(!w)return;
 if(a==='size'){const S=w.dataset.w==='bal'?['L','M']:['S','M','L'];w.dataset.sz=S[(S.indexOf(w.dataset.sz)+1)%S.length]}
 if(a==='vis')w.classList.toggle('off');
 if(a==='up'&&w.previousElementSibling)dash.insertBefore(w,w.previousElementSibling);
 if(a==='down'&&w.nextElementSibling)dash.insertBefore(w.nextElementSibling,w);
 saveDash();applyDash();M.haptic();if(a==='up'||a==='down')b.focus();
}
dash.addEventListener('click',e=>{if(dash.classList.contains('edit')&&e.target.closest('[data-dz]'))dzClick(e)});
/* appui long pour entrer en mode édition, glisser la poignée pour déplacer */
let LP=null,D=null;
dash.addEventListener('pointerdown',e=>{
 if(dash.classList.contains('edit')){const h=e.target.closest('[data-dz=drag]');if(!h)return;const w=h.closest('.wg'),r=w.getBoundingClientRect();
  D={w,id:e.pointerId,ox:e.clientX-r.left,oy:e.clientY-r.top};w.classList.add('drag');try{h.setPointerCapture(e.pointerId)}catch{};e.preventDefault();return}
 if(e.button>0||e.target.closest('#chartw,#periods,input,select,textarea'))return;
 LP={x:e.clientX,y:e.clientY,t:setTimeout(()=>{LP=null;swallow=Date.now()+700;enterEdit()},560)};
});
dash.addEventListener('pointermove',e=>{
 if(LP&&Math.hypot(e.clientX-LP.x,e.clientY-LP.y)>8){clearTimeout(LP.t);LP=null}
 if(!D||e.pointerId!==D.id)return;
 D.w.style.transform='none';const r=D.w.getBoundingClientRect();
 D.w.style.transform=`translate(${e.clientX-D.ox-r.left}px,${e.clientY-D.oy-r.top}px)`;
 D.w.style.pointerEvents='none';const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.dash>.wg');D.w.style.pointerEvents='';
 if(el&&el!==D.w){const q=el.getBoundingClientRect(),after=(e.clientY>q.top+q.height/2)||(Math.abs(e.clientY-(q.top+q.height/2))<q.height/4&&e.clientX>q.left+q.width/2);
  const ref=after?el.nextElementSibling:el;if(ref!==D.w&&D.w.nextElementSibling!==ref){dash.insertBefore(D.w,ref);M.haptic()}}
 if(e.clientY<90)scrollBy(0,-12);else if(e.clientY>innerHeight-140)scrollBy(0,12);
});
const endD=e=>{if(LP){clearTimeout(LP.t);LP=null}if(!D||(e&&e.pointerId!==D.id))return;const w=D.w;D=null;w.classList.remove('drag');
 if(anim()){const r0=w.getBoundingClientRect();w.style.transform='';const r1=w.getBoundingClientRect();w.animate([{transform:`translate(${r0.left-r1.left}px,${r0.top-r1.top}px)`},{transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'})}else w.style.transform='';saveDash()};
dash.addEventListener('pointerup',endD);dash.addEventListener('pointercancel',endD);
dash.addEventListener('contextmenu',e=>{if(touch()&&!e.target.closest('#chartw'))e.preventDefault()});
addEventListener('hashchange',()=>{if(dash.classList.contains('edit'))exitEdit()});
let lastDev=dev();addEventListener('resize',()=>{if(dev()!==lastDev){lastDev=dev();applyDash()}});
function layUI(){
 const d=M.sheet('layDlg','Dispositions',{});const L=DZ.named||[];
 d.body.innerHTML=`<p class="hint" style="margin-bottom:12px">Enregistre plusieurs agencements et passe de l’un à l’autre. Disposition actuelle : ${dev()==='tablet'?'iPad / grand écran':'iPhone'}.</p>
 <div class="list">${L.length?L.map((x,i)=>`<div class="li"><span class="ico b">${M.ic('grid')}</span><div class="grow"><div class="t1">${esc(x.n)}</div><div class="t2">${x.items.filter(i=>!i.h).length} widgets · ${x.dev==='tablet'?'iPad':'iPhone'}</div></div><button type="button" class="btn sm" data-ly="ap" data-i="${i}">Appliquer</button><button type="button" class="ib" data-ly="del" data-i="${i}" aria-label="Supprimer ${esc(x.n)}">${M.ic('trash')}</button></div>`).join(''):'<div class="li"><div class="grow t2">Aucune disposition enregistrée.</div></div>'}</div>
 <label class="fld" style="margin-top:14px"><span>Nom de la disposition actuelle</span><input id="lyN" maxlength="30" placeholder="Ex. Week-end, Analyse…"></label>
 <button type="button" class="btn pri full" data-ly="save" style="margin-top:10px">Enregistrer</button>
 <button type="button" class="btn ghost full" data-ly="def" style="margin-top:8px">Restaurer la disposition par défaut</button>`;
 d.body.onclick=e=>{const b=e.target.closest('[data-ly]');if(!b)return;const a=b.dataset.ly,i=+b.dataset.i;DZ.named=DZ.named||[];
  if(a==='save'){const n=$('lyN').value.trim()||'Disposition '+(DZ.named.length+1);DZ.named.push({n,dev:dev(),items:readDom()});M.save('dash',DZ);B.toast('Disposition enregistrée');layUI()}
  if(a==='ap'){DZ[dev()]=structuredClone(DZ.named[i].items);M.save('dash',DZ);applyDash();B.closeSheet(d);B.toast('Disposition appliquée')}
  if(a==='del'){const x=DZ.named.splice(i,1)[0];M.save('dash',DZ);layUI();M.undo('Disposition supprimée',()=>{DZ.named.splice(i,0,x);M.save('dash',DZ);if(d.open)layUI()})}
  if(a==='def'){delete DZ[dev()];M.save('dash',DZ);applyDash();B.closeSheet(d);B.toast('Disposition par défaut rétablie')}};
 M.open(d);
}
/* nouveaux widgets : calendrier, argent engagé, transactions */
let calM=null;
function renderCal(){
 const el=$('calCard');if(!el||W.cal?.classList.contains('off')&&!dash.classList.contains('edit'))return;
 const now=new Date(),m=calM||new Date(now.getFullYear(),now.getMonth(),1),y=m.getFullYear(),mo=m.getMonth(),n=new Date(y,mo+1,0).getDate(),off=(new Date(y,mo,1).getDay()+6)%7;
 const pre=`${y}-${String(mo+1).padStart(2,'0')}-`,day={};let tot=0,cnt=0;
 for(const b of B.bets){if(!b.date?.startsWith(pre))continue;const d=+b.date.slice(8,10),o=day[d]||(day[d]={p:0,n:0,pe:0});o.n++;cnt++;if(B.settled(b)){const p=B.profit(b);o.p+=p;tot+=p}else o.pe++}
 const td=B.today();
 el.innerHTML=`<div class="ch"><h3>Calendrier</h3><div class="calnav"><button type="button" class="ib" data-cal="-1" aria-label="Mois précédent">${B.ic('back')}</button><span>${B.MOL?B.MOL[mo]:mo+1} ${y}</span><button type="button" class="ib" data-cal="1" aria-label="Mois suivant">${B.ic('chev')}</button></div></div>
 <div class="calg" role="grid" aria-label="Résultats du mois">${['L','M','M','J','V','S','D'].map(x=>`<b aria-hidden="true">${x}</b>`).join('')}${'<i></i>'.repeat(off)}${Array.from({length:n},(_,i)=>{const d=i+1,o=day[d],c=o?(o.p>0?'p':o.p<0?'l':o.pe?'w':'z'):'',iso=pre+String(d).padStart(2,'0');return`<span role="gridcell" class="${c}${iso===td?' td':''}" aria-label="${d} : ${o?`${o.n} ticket${o.n>1?'s':''}${o.n-o.pe?', '+B.smoney(o.p):''}${o.pe?', '+o.pe+' en cours':''}`:'aucun ticket'}">${d}${o?.pe?'<em></em>':''}</span>`}).join('')}</div>
 <div class="calf"><span>${cnt} ticket${cnt>1?'s':''}</span><b class="tnum ${B.cls(tot)}">${B.smoney(tot)}</b></div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cal]');if(!b)return;const n=new Date(),m=calM||new Date(n.getFullYear(),n.getMonth(),1);calM=new Date(m.getFullYear(),m.getMonth()+ +b.dataset.cal,1);renderCal()});
const MVL={dep:['Dépôt','g',1],wd:['Retrait','n',-1],fb:['Freebet','b',1]};
function renderMoves(){
 const el=$('mvCard');if(!el)return;const L=[...B.moves].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0)).slice(0,5);
 el.innerHTML=`<div class="ch"><h3>Transactions récentes</h3><a class="lnk" href="#mouvements">Tout voir${B.ic('chev')}</a></div><div class="rows">${L.length?L.map(m=>{const [l0,c,s]=MVL[m.type]||MVL.dep,l=m.adj?'Ajustement du solde':l0;return`<div class="row"><span class="ico ${c}">${s>0?B.ic('plus'):M.SV('M5 12h14','i')}</span><div class="grow"><div class="t1">${l}</div><div class="t2">${esc(m.note||'')}${m.note?' · ':''}${B.fmtD(m.date)}</div></div><div class="amt tnum">${s>0?'+':'−'}${B.money(m.amt)}</div></div>`}).join(''):'<p class="hint">Aucun dépôt ni retrait enregistré.</p>'}</div>`;
}
function renderEng(t){const el=$('kEng');if(!el)return;const pre=B.today().slice(0,7),mon=B.bets.filter(b=>b.date?.startsWith(pre)&&b.status!=='void').reduce((a,b)=>a+B.realStake(b),0);el.textContent=`${B.money(t.pend)} en jeu · ${B.money(mon)} ce mois`}
M.on('render',t=>{autoHide();renderCal();renderMoves();renderEng(t);enhanceAll($('detDlg'));return t});

/* ================= entrées dans les réglages ================= */
function settings(){
 const seg=$('themeSeg'),li=seg?.closest('.li');
 if(li&&!$('apRow')){const a=document.createElement('a');a.href='#';a.id='apRow';a.className='li';a.innerHTML=`<span class="ico b">${M.ic('palette')}</span><div class="grow"><div class="t1">Apparence</div><div class="t2">${apSum()}</div></div>${B.ic('chev','chev')}`;li.replaceWith(a);a.append(seg);seg.hidden=true;
  if(!seg.querySelector('[data-v="oled"]'))seg.insertAdjacentHTML('beforeend','<button type="button" data-v="oled">OLED</button>');a.onclick=e=>{if(e.target.closest('#themeSeg'))return;e.preventDefault();apUI()}}
 const hs=$('hideSw')?.closest('.li');
 if(hs&&!$('pvRow')){hs.insertAdjacentHTML('afterend',`<a href="#" class="li" id="pvRow"><span class="ico n">${M.ic('shield')}</span><div class="grow"><div class="t1">Confidentialité</div><div class="t2">Double tap, masquage auto, Face ID</div></div>${B.ic('chev','chev')}</a><a href="#" class="li" id="dzRow"><span class="ico b">${M.ic('grid')}</span><div class="grow"><div class="t1">Personnaliser le tableau de bord</div><div class="t2">Ou appui long sur un widget</div></div>${B.ic('chev','chev')}</a>`);
  $('pvRow').onclick=e=>{e.preventDefault();privUI()};$('dzRow').onclick=e=>{e.preventDefault();location.hash='#accueil';setTimeout(enterEdit,250)}}
}
/* l'ancien sélecteur de thème vit désormais dans la fenêtre Apparence */
document.addEventListener('click',e=>{if(e.target.closest('#themeSeg [data-v]'))setTimeout(()=>{paintAp();B.drawChart(false)},0)});

applyAp();buildDash();settings();enhanceAll($('list'));B.render();
M.apUI=apUI;M.privUI=privUI;M.enterEdit=enterEdit;M.togglePriv=togglePriv;
})();
