/* Bankroll : socle des modules (chargement, fenêtres, retour haptique, annulation). */
(()=>{
const B=window.BR;if(!B)return;
const $=B.$,esc=B.esc;
const M=window.BRM={B,_l:{}};
M.v='11';
M.on=(n,f)=>{(B.HOOK[n]||=[]).push(f)};
M.load=src=>M._l[src]||(M._l[src]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=src+(src.startsWith('http')?'':'?v='+M.v);s.async=true;s.onload=res;s.onerror=()=>{delete M._l[src];s.remove();rej(new Error(navigator.onLine?'Chargement impossible':'Hors connexion : fonction indisponible pour le moment'))};document.head.append(s)}));
M.css=href=>{if(document.querySelector(`link[data-css="${href}"]`))return;const l=document.createElement('link');l.rel='stylesheet';l.href=href+'?v='+M.v;l.dataset.css=href;document.head.append(l)};
const KP='bankroll.'+(B.DEMO?'demo.':'');
M.store=(k,def)=>{try{return JSON.parse(localStorage.getItem(KP+k)||'null')??def}catch{return def}};
M.save=(k,v)=>{try{localStorage.setItem(KP+k,JSON.stringify(v))}catch{B.toast('Stockage du navigateur plein')}};
M.P={mic:'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',sheet:'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16',share:'M12 3v12M8 7l4-4 4 4M5 12v8h14v-8',book:'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',play:'M7 4l13 8-13 8z',pause:'M7 4h4v16H7zM13 4h4v16h-4z',rew:'M11 6l-8 6 8 6zM21 6l-8 6 8 6z',users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-5-6.7',palette:'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 3 0 4.5-1A6 6 0 0 0 21 11c0-4.4-4-8-9-8zM7.5 11h.01M10 7.5h.01M15 7.5h.01',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',spark:'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',film:'M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4',flask:'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3',shield:'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z',heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',msg:'M4 5h16v11H9l-5 4z',img:'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5',flip:'M4 6h12v12H4zM16 9h4v12H8v-3M10 10h.01M8 13h4'};
M.SV=(d,w='i')=>`<svg class="${w}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
M.ic=(n,c='')=>M.P[n]?M.SV(M.P[n],'i '+c):B.ic(n,c);

/* fenêtre (feuille) au style de l'appli */
M.sheet=(id,title,o={})=>{
 let d=$(id);
 if(!d){d=document.createElement('dialog');d.id=id;d.className='sheet'+(o.cls?' '+o.cls:'');d.setAttribute('aria-labelledby',id+'T');
  d.innerHTML=`<div class="grab"></div><div class="sh">${o.back?`<button type="button" class="ib" data-back aria-label="Retour" hidden>${B.ic('back')}</button>`:''}<h2 id="${id}T"></h2><button type="button" class="ib" data-x aria-label="Fermer">${B.ic('x')}</button></div><div class="sb"></div>${o.foot?'<div class="sf"></div>':''}`;
  document.body.append(d);
  d.querySelector('[data-x]').onclick=()=>B.closeSheet(d,'no');
  d.addEventListener('cancel',e=>{e.preventDefault();B.closeSheet(d,'no')});
  d.addEventListener('click',e=>{if(e.target===d)B.closeSheet(d,'no')});
  d.addEventListener('close',()=>o.onClose?.());
 }
 d.querySelector('h2').textContent=title;
 d.body=d.querySelector('.sb');d.foot=d.querySelector('.sf');
 return d;
};
M.open=d=>{if(!d.open)B.openSheet(d);d.body.scrollTop=0;return d};

/* retour haptique : Safari iOS 18 (interrupteur natif) ou vibration Android */
let hk;
M.haptic=(n=1)=>{
 if(document.documentElement.dataset.haptic==='off')return;
 try{if(navigator.vibrate){navigator.vibrate(n>1?[8,40,8]:8);return}
  if(!hk){hk=document.createElement('label');hk.ariaHidden='true';hk.style.cssText='position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0';hk.innerHTML='<input type="checkbox" switch tabindex="-1">';document.body.append(hk)}
  hk.click();if(n>1)setTimeout(()=>hk.click(),60)}catch{}
};

/* message avec bouton « Annuler » */
let ut;
M.undo=(msg,fn,ms=6000)=>{
 let el=$('undoT');if(!el){el=document.createElement('div');el.id='undoT';el.setAttribute('role','status');el.innerHTML='<span></span><button type="button">Annuler</button>';document.body.append(el)}
 el.firstChild.textContent=msg;el.classList.add('on');clearTimeout(ut);
 el.lastChild.onclick=()=>{el.classList.remove('on');clearTimeout(ut);try{fn()}catch(e){console.error(e)}M.haptic();B.toast('Action annulée')};
 ut=setTimeout(()=>el.classList.remove('on'),ms);
};

/* entrées ajoutées aux listes « Plus » et « Réglages » */
M.entry=(where,html)=>{const host=where==='plus'?document.querySelector('[data-p="plus"] .list'):where;if(!host)return null;const t=document.createElement('template');t.innerHTML=html.trim();const el=t.content.firstChild;host.append(el);return el};
M.row=(id,icon,col,t1,t2)=>`<a href="#" id="${id}"><span class="ico ${col}">${M.ic(icon)}</span><div class="grow"><div class="t1">${t1}</div><div class="t2">${t2}</div></div>${B.ic('chev','chev')}</a>`;

/* lecture de fichiers en texte ou binaire */
M.readFile=(f,as='text')=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error||new Error('Lecture impossible'));as==='buf'?r.readAsArrayBuffer(f):r.readAsText(f)});

M.css('css/app.css');
const scripts=['js/auto.js','js/premium.js','js/search.js'];
scripts.forEach(s=>M.load(s).catch(e=>console.error(s,e)));
/* fonctions lourdes chargées seulement à l'ouverture */
const lazy=(src,fn)=>async(...a)=>{try{await M.load(src);return M[fn](...a)}catch(e){B.toast(e.message)}};
M.replay=lazy('js/replay.js','_replay');M.wrapped=lazy('js/wrapped.js','_wrapped');M.demo=lazy('js/demo.js','_demo');M.friends=lazy('js/friends.js','_friends');
if(B.DEMO)M.load('js/demo.js').catch(()=>{});
const plus=[['xSearch','search','b','Rechercher','Paris, équipes, réglages · ⌘K',()=>M.search?.()],['xReplay','film','b','Bankroll Replay','Rejoue l’évolution de ta bankroll',M.replay],['xWrapped','spark','g','Bankroll Wrapped','Ton bilan du mois ou de l’année',M.wrapped],['xFriends','users','g','Espace amis','Groupes privés, tickets partagés',M.friends],['xDemo','flask','w',B.DEMO?'Options du mode démo':'Mode démo','Découvrir l’appli avec des données fictives',M.demo]];
for(const [id,i,c,t1,t2,fn] of plus){const el=M.entry('plus',M.row(id,i,c,t1,t2));if(el)el.onclick=e=>{e.preventDefault();fn()}}
{const q=new URLSearchParams(location.search),j=q.get('join');if(j&&/^[A-Za-z0-9]{6,12}$/.test(j)){q.delete('join');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);setTimeout(()=>M.friends(j),600)}}
})();
