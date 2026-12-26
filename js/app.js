/* Mizlio : socle des modules (chargement, fenêtres, retour haptique, annulation). */
(()=>{
const B=window.BR;if(!B)return;
const $=B.$,esc=B.esc;
const M=window.BRM={B,_l:{}};
M.v='31';
M.on=(n,f)=>{(B.HOOK[n]||=[]).push(f)};
M.load=src=>M._l[src]||(M._l[src]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=src+(src.startsWith('http')?'':'?v='+M.v);s.async=true;s.onload=res;s.onerror=()=>{delete M._l[src];s.remove();rej(new Error(navigator.onLine?'Chargement impossible':'Hors connexion : fonction indisponible pour le moment'))};document.head.append(s)}));
M.css=href=>{if(document.querySelector(`link[data-css="${href}"]`))return;const l=document.createElement('link');l.rel='stylesheet';l.href=href+'?v='+M.v;l.dataset.css=href;document.head.append(l)};
const KP='bankroll.'+(B.DEMO?'demo.':'');
M.store=(k,def)=>{try{return JSON.parse(localStorage.getItem(KP+k)||'null')??def}catch{return def}};
M.save=(k,v)=>{try{localStorage.setItem(KP+k,JSON.stringify(v))}catch{B.toast('Stockage du navigateur plein')}};
M.P={mic:'M12 19v3M19 10v2a7 7 0 0 1-14 0v-2M12 2h0a3 3 0 0 1 3 3v7a3 3 0 0 1 -3 3h0a3 3 0 0 1 -3 -3v-7a3 3 0 0 1 3 -3z',sheet:'M3 9h18M9 3v18M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z',share:'M12 2v13M0 0m16 6-4-4-4 4M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8',book:'M12 5v16M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z',trash:'M10 11v6M14 11v6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',search:'M0 0m21 21-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0',play:'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z',pause:'M15 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-16a1 1 0 0 1 1 -1zM6 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-16a1 1 0 0 1 1 -1z',rew:'M12 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 12 18zM22 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 22 18z',users:'M18 21a8 8 0 0 0-16 0M5 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3',palette:'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8zM13 6.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0M17 10.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0M6 12.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0M8 7.5a0.5 0.5 0 1 0 1 0a0.5 0.5 0 1 0 -1 0',film:'M0 0m12.296 3.464 3.02 3.956M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3zM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM0 0m6.18 5.276 3.1 3.899',spark:'M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1zM21.21 15.89A10 10 0 1 1 8 2.83',flask:'M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2M6.453 15h11.094M8.5 2h7',grid:'M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z',flip:'M0 0m2 9 3-3 3 3M13 18H7a2 2 0 0 1-2-2V6M0 0m22 15-3 3-3-3M11 6h6a2 2 0 0 1 2 2v10',shield:'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM0 0m9 12 2 2 4-4',heart:'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',msg:'M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719',img:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2zM7 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M0 0m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'};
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
M.entry=(where,html)=>{const host=where==='plus'?$('toolsList'):where;if(!host)return null;const t=document.createElement('template');t.innerHTML=html.trim();const el=t.content.firstChild;host.append(el);return el};
M.row=(id,icon,col,t1,t2)=>`<a href="#" id="${id}"><span class="ico ${col}">${M.ic(icon)}</span><div class="grow"><div class="t1">${t1}</div><div class="t2">${t2}</div></div>${B.ic('chev','chev')}</a>`;

/* lecture de fichiers en texte ou binaire */
M.readFile=(f,as='text')=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error||new Error('Lecture impossible'));as==='buf'?r.readAsArrayBuffer(f):r.readAsText(f)});

M.css('css/app.css');
const scripts=['js/auto.js','js/premium.js','js/search.js','js/solde.js'];
scripts.forEach(s=>M.load(s).catch(e=>console.error(s,e)));
/* fonctions lourdes chargées seulement à l'ouverture */
const lazy=(src,fn)=>async(...a)=>{try{await M.load(src);return M[fn](...a)}catch(e){B.toast(e.message)}};
M.replay=lazy('js/replay.js','_replay');M.wrapped=lazy('js/wrapped.js','_wrapped');M.demo=lazy('js/demo.js','_demo');M.friends=lazy('js/friends.js','_friends');
if(B.DEMO)M.load('js/demo.js').catch(()=>{});
const plus=[['xReplay','film','b','Mizlio Replay','Rejoue l’évolution de ta bankroll',M.replay],['xWrapped','spark','g','Mizlio Wrapped','Ton bilan du mois ou de l’année',M.wrapped],['xFriends','users','g','Espace amis','Groupes privés, tickets partagés',M.friends],['xDemo','flask','w',B.DEMO?'Options du mode démo':'Mode démo','Découvrir l’appli avec des données fictives',M.demo]];
for(const [id,i,c,t1,t2,fn] of plus){const el=M.entry('plus',M.row(id,i,c,t1,t2));if(el)el.onclick=e=>{e.preventDefault();fn()}}
{const q=new URLSearchParams(location.search),j=q.get('join');if(j&&/^[A-Za-z0-9]{6,12}$/.test(j)){q.delete('join');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);setTimeout(()=>M.friends(j),600)}}
})();
