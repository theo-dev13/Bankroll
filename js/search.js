/* Bankroll : recherche universelle (⌘K / Ctrl+K). */
(()=>{
const M=window.BRM;if(!M)return;
const B=M.B,$=B.$,esc=B.esc;
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9€+.,% -]/g,' ').replace(/\s+/g,' ').trim();
/* distance d'édition bornée (tolérance aux fautes de frappe) */
function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const c=[i];let m=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<m)m=c[j]}if(m>max)return max+1;p=c}return p[b.length]}
function score(q,item){
 const hay=item._f||(item._f=fold(item.t+' '+(item.k||'')));const words=item._w||(item._w=hay.split(' '));
 let s=0;
 for(const t of q){
  if(hay.includes(t)){s+=words.some(w=>w.startsWith(t))?3:2;continue}
  if(t.length<3)return 0;
  const max=t.length>=7?2:1;let best=9;for(const w of words){if(w.length<3)continue;const d=lev(t,w.slice(0,t.length+1),max);if(d<best)best=d;if(!best)break}
  if(best<=max)s+=1.2-best*.3;else return 0;
 }
 return s+(fold(item.t).startsWith(q.join(' '))?2:0)+(item.w||0);
}
const go=h=>{if(location.hash!==h)location.hash=h;else B.route()};
const filterBets=q=>{go('#paris');setTimeout(()=>{document.querySelector('#segStatus [data-s=""]')?.click();const i=$('q');i.value=q;i.dispatchEvent(new Event('input'))},60)};
const FEAT=[
 ['Nouveau pari','ajouter ticket saisir pari capture photo','plus',()=>B.openAdd()],
 ['Dicter un pari','voix micro dictee vocale','mic',()=>M.voiceUI?.()],
 ['Importer des paris','csv excel pdf historique import masse fichier','sheet',()=>M.importUI?.()],
 ['Partager depuis l’iPhone','raccourci partage capture ios','share',()=>M.shareHelp?.()],
 ['Dictionnaire personnel','corrections equipes noms ocr','book',()=>M.dictUI?.()],
 ['Statistiques','stats roi analyse rendement','chart',()=>go('#stats')],
 ['Calculateur','calcul cote mise surebet','calc',()=>go('#calculateur')],
 ['Mouvements','depots retraits freebets transactions','swap',()=>go('#mouvements')],
 ['Budget et limites','limites pertes pause jeu responsable','target',()=>go('#budget')],
 ['Bankroll Replay','rejouer historique animation evolution','film',()=>M.replay?.()],
 ['Bankroll Wrapped','bilan mensuel annuel story recap','spark',()=>M.wrapped?.()],
 ['Mode démo','demonstration donnees fictives essai visite','flask',()=>M.demo?.()],
 ['Espace amis','groupe prive amis partage tickets','users',()=>M.friends?.()],
 ['Personnaliser le tableau de bord','widgets disposition dashboard','grid',()=>{go('#accueil');setTimeout(()=>M.enterEdit?.(),250)}]];
const SET=[
 ['Apparence','theme sombre clair oled couleur accent flou transparence','palette',()=>M.apUI?.()],
 ['Masquer les montants','confidentialite cacher argent','eyeoff',()=>M.togglePriv?M.togglePriv():B.toggleHide()],
 ['Confidentialité','double tap face id masquage','shield',()=>M.privUI?.()],
 ['Bankroll de départ et objectif','capital initial objectif','target',()=>{go('#reglages/bankroll');setTimeout(()=>$('sStart')?.focus(),200)}],
 ['Verrouillage et Face ID','code pin securite face id touch id','lock',()=>go('#reglages/compte')],
 ['Synchronisation','compte connexion supabase appareils cloud','sync',()=>go('#reglages/compte')],
 ['Sauvegarde et export','export json sauvegarde restaurer donnees','file',()=>go('#reglages/donnees')],
 ['Suivi des scores en direct','live espn scores validation automatique','chart',()=>go('#reglages/scores')]];
function index(){
 const out=[],teams=new Map(),add=(m,k,n)=>{if(!k)return;const f=fold(k);if(f.length<2)return;const o=m.get(f)||{t:k,n:0};o.n++;m.set(f,o)},comps=new Map(),books=new Map(),sel=new Map();
 for(const b of B.bets){
  const legs=b.legs?.length?b.legs:[b],c=B.isCombo(b);
  out.push({g:'bet',t:c?`Combiné · ${legs.map(l=>l.event).filter(Boolean).slice(0,3).join(' · ')}`:b.event||'Pari',k:[b.pick,b.comp,b.book,b.sport,b.note,...legs.flatMap(l=>[l.event,l.pick,l.comp])].join(' '),s:`${b.book||''}${b.book?' · ':''}${B.dec(b.odds)} · ${B.fmtD(b.date)}`,st:b.status,date:b.date,run:()=>B.openDet(b.id),r:b.status});
  for(const l of legs){(B.splitTeams(l.event||'')||[]).forEach(x=>add(teams,x));add(comps,l.comp||b.comp);if(l.pick&&!/^(victoire|match nul|plus|moins|les deux|oui|non)\b/i.test(l.pick))add(sel,l.pick)}
  add(books,b.book);
 }
 for(const [,o] of teams)out.push({g:'team',t:o.t,s:`${o.n} pari${o.n>1?'s':''}`,run:()=>filterBets(o.t),w:.2});
 for(const [,o] of comps)out.push({g:'comp',t:o.t,s:`${o.n} pari${o.n>1?'s':''}`,run:()=>filterBets(o.t)});
 for(const [,o] of books)out.push({g:'book',t:o.t,s:`${o.n} pari${o.n>1?'s':''}`,run:()=>filterBets(o.t)});
 for(const [f,o] of sel)if(!teams.has(f))out.push({g:'player',t:o.t,s:`Sélection · ${o.n} pari${o.n>1?'s':''}`,run:()=>filterBets(o.t)});
 const ML={dep:'Dépôt',wd:'Retrait',fb:'Freebet'};
 for(const m of B.moves)out.push({g:'move',t:`${ML[m.type]||'Mouvement'}${m.note?' · '+m.note:''}`,k:ML[m.type]+' '+B.dec(m.amt),s:`${B.money(m.amt)} · ${B.fmtD(m.date)}`,date:m.date,run:()=>go('#mouvements')});
 FEAT.forEach(([t,k,i,run])=>out.push({g:'feat',t,k,i,run,w:.5}));
 SET.forEach(([t,k,i,run])=>out.push({g:'set',t,k,i,run,w:.3}));
 return out;
}
const GL={bet:'Paris',team:'Équipes',player:'Joueurs et sélections',comp:'Compétitions',book:'Bookmakers',move:'Transactions',feat:'Fonctions',set:'Réglages'};
const GI={bet:'ticket',team:'users',player:'users',comp:'target',book:'file',move:'swap',feat:'spark',set:'settings'};
const ST={pending:'En cours',won:'Gagnés',lost:'Perdus'};
let IDX=null,sel=0,shown=[],F={g:new Set(),st:'',per:0};
const recent=()=>M.store('recentQ',[]);
const pushRecent=q=>{q=q.trim();if(q.length<2)return;M.save('recentQ',[q,...recent().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8))};
function ui(){
 let d=$('srch');if(d)return d;
 d=M.sheet('srch','Rechercher',{cls:'srch'});
 d.body.innerHTML=`<div class="sbx">${M.ic('search')}<input id="srQ" type="search" aria-controls="srR" aria-label="Rechercher" placeholder="Paris, équipes, réglages…" autocomplete="off" enterkeyhint="search"><kbd class="desk">esc</kbd></div>
 <div class="srf" role="group" aria-label="Filtres">${Object.entries(GL).map(([k,l])=>`<button type="button" class="chip" data-g="${k}" aria-pressed="false">${l}</button>`).join('')}</div>
 <div class="srf" role="group" aria-label="Filtres des paris"><button type="button" class="chip" data-st="" aria-pressed="true">Tous statuts</button>${Object.entries(ST).map(([k,l])=>`<button type="button" class="chip" data-st="${k}" aria-pressed="false">${l}</button>`).join('')}<select id="srP" aria-label="Période"><option value="0">Toute période</option><option value="7">7 jours</option><option value="30">30 jours</option><option value="90">3 mois</option><option value="365">12 mois</option></select></div>
 <div id="srR" role="region" aria-live="polite" aria-label="Résultats"></div>`;
 const q=$('srQ');
 q.addEventListener('input',()=>{sel=0;draw()});
 q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,Math.min(shown.length-1,sel+(e.key==='ArrowDown'?1:-1)));mark()}else if(e.key==='Enter'){e.preventDefault();pick(shown[sel])}});
 d.body.addEventListener('click',e=>{
  const g=e.target.closest('[data-g]');if(g){F.g.has(g.dataset.g)?F.g.delete(g.dataset.g):F.g.add(g.dataset.g);g.setAttribute('aria-pressed',F.g.has(g.dataset.g));draw();return}
  const s=e.target.closest('[data-st]');if(s){F.st=s.dataset.st;d.querySelectorAll('[data-st]').forEach(b=>b.setAttribute('aria-pressed',b===s));draw();return}
  const r=e.target.closest('[data-ri]');if(r)return pick(shown[+r.dataset.ri]);
  const rc=e.target.closest('[data-rq]');if(rc){q.value=rc.dataset.rq;draw();q.focus();return}
  if(e.target.closest('[data-clr]')){M.save('recentQ',[]);draw()}
 });
 $('srP').onchange=e=>{F.per=+e.target.value;draw()};
 return d;
}
function results(qs){
 const q=fold(qs).split(' ').filter(Boolean);let lim='';if(F.per){const x=new Date();x.setDate(x.getDate()-F.per);lim=B.iso(x)}
 return IDX.filter(it=>(!F.g.size||F.g.has(it.g))&&(!F.st||it.g!=='bet'||it.st===F.st)&&(!F.st||it.g==='bet'||F.g.size)&&(!lim||!it.date||it.date>=lim)&&(!lim||it.date||F.g.size))
  .map(it=>({it,s:q.length?score(q,it):(F.g.size||F.st||F.per?1:0)})).filter(x=>x.s>0)
  .sort((a,b)=>b.s-a.s||(b.it.date||'').localeCompare(a.it.date||'')).slice(0,60).map(x=>x.it);
}
function draw(){
 const qs=$('srQ').value,box=$('srR');
 if(!qs.trim()&&!F.g.size&&!F.st&&!F.per){
  const R=recent(),sug=IDX.filter(i=>i.g==='team').sort((a,b)=>parseInt(b.s)-parseInt(a.s)).slice(0,5);
  shown=[];box.innerHTML=`${R.length?`<div class="srg"><span>Recherches récentes</span><button type="button" class="lnk2" data-clr>Effacer</button></div><div class="srs">${R.map(r=>`<button type="button" class="chip" data-rq="${esc(r)}">${M.ic('rew')}${esc(r)}</button>`).join('')}</div>`:''}
  ${sug.length?`<div class="srg"><span>Suggestions</span></div><div class="srs">${sug.map(s=>`<button type="button" class="chip" data-rq="${esc(s.t)}">${esc(s.t)}</button>`).join('')}</div>`:''}
  <div class="srg"><span>Raccourcis</span></div>${row(IDX.filter(i=>i.g==='feat').slice(0,6))}`;
  return;
 }
 shown=results(qs);
 if(!shown.length){box.innerHTML=`<p class="hint sre">Aucun résultat pour « ${esc(qs)} ». Vérifie l’orthographe ou retire un filtre.</p>`;return}
 const by={};shown.forEach(it=>(by[it.g]||(by[it.g]=[])).push(it));shown=Object.values(by).flat();
 let i=0;box.innerHTML=Object.entries(by).map(([g,L])=>`<div class="srg"><span>${GL[g]}</span><small>${L.length}</small></div>${row(L,()=>i++)}`).join('');mark();
}
function row(L,ix){return L.map(it=>{const n=ix?ix():shown.push(it)-1;return`<button type="button" class="sri" id="sri${n}" data-ri="${n}"><span class="ico ${it.r==='won'?'g':it.r==='lost'?'n':'b'}">${M.ic(it.i||GI[it.g])}</span><span class="grow"><span class="t1">${esc(it.t)}</span>${it.s?`<span class="t2">${esc(it.s)}</span>`:''}</span>${it.r?`<span class="badge ${it.r}">${B.STL[it.r]||''}</span>`:''}</button>`}).join('')}
function mark(){document.querySelectorAll('#srR .sri').forEach(b=>b.toggleAttribute('aria-current',+b.dataset.ri===sel));const a=$('sri'+sel);if(a)a.scrollIntoView({block:'nearest'})}
function pick(it){if(!it)return;const q=$('srQ').value;if(q.trim())pushRecent(q);B.closeSheet($('srch'));setTimeout(()=>it.run(),B.reduce()?0:200)}
function open(q=''){IDX=index();const d=ui();$('srQ').value=q;sel=0;draw();M.open(d);setTimeout(()=>$('srQ').focus(),50)}
M.search=open;
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if($('srch')?.open)B.closeSheet($('srch'));else if(!document.querySelector('dialog[open]'))open()}});
/* boutons d'accès */
/* un seul accès, sur l'accueil : la page Paris a sa recherche dans « Filtres » */
document.querySelectorAll('.page[data-p="accueil"] .ph').forEach(h=>{const t=h.querySelector('.t:last-child')||h;if(h.querySelector('[data-srch]'))return;
 const b=document.createElement('button');b.type='button';b.className='ib srb';b.dataset.srch='';b.setAttribute('aria-label','Rechercher (⌘K)');b.innerHTML=M.ic('search');
 if(h.querySelector('.t:last-child'))t.prepend(b);else h.append(b)});
document.addEventListener('click',e=>{if(e.target.closest('[data-srch]'))open()});
})();
