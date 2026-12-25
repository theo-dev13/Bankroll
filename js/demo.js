/* Mode démo : données fictives isolées (session, stockage séparé, sans synchronisation). */
(()=>{
const M=window.BRM,B=M.B,$=B.$;
const KEY='bankroll.demo.v1';
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LG={'Ligue 1':['PSG','Marseille','Lyon','Monaco','Lille','Lens','Rennes','Nice','Nantes','Strasbourg','Toulouse','Brest'],'Premier League':['Arsenal','Liverpool','Manchester City','Chelsea','Tottenham','Newcastle','Aston Villa','Brighton'],'LaLiga':['Real Madrid','Barcelone','Atlético Madrid','Séville','Villarreal','Betis'],'Serie A':['Inter','Milan','Juventus','Naples','Rome','Atalanta']};
const TEN=['Sinner','Alcaraz','Djokovic','Zverev','Medvedev','Rune','Fils','Humbert'],NBA=['Celtics','Lakers','Nuggets','Bucks','Warriors','Knicks','Heat','Suns'];
function generate(){
 const r=rng(20261219),pick=a=>a[Math.floor(r()*a.length)],today=new Date(),bets=[],moves=[];let n=0;
 const day=k=>{const d=new Date(today);d.setDate(d.getDate()-k);return B.iso(d)};
 const leg=()=>{const s=r();if(s<.7){const c=pick(Object.keys(LG)),T=LG[c];let h=pick(T),a=pick(T);while(a===h)a=pick(T);const m=r();
   const [p,o]=m<.45?[`Victoire ${h}`,1.35+r()*1.6]:m<.6?['Match nul',2.9+r()*.8]:m<.8?['Plus de 2,5 buts',1.55+r()*.5]:['Les deux équipes marquent',1.6+r()*.4];
   return{event:`${h} – ${a}`,pick:p,odds:+o.toFixed(2),sport:'Football',comp:c}}
  if(s<.85){let h=pick(TEN),a=pick(TEN);while(a===h)a=pick(TEN);return{event:`${h} – ${a}`,pick:h,odds:+(1.3+r()*1.4).toFixed(2),sport:'Tennis',comp:'ATP'}}
  let h=pick(NBA),a=pick(NBA);while(a===h)a=pick(NBA);return{event:`${h} – ${a}`,pick:`Victoire ${h}`,odds:+(1.45+r()*1.1).toFixed(2),sport:'Basket',comp:'NBA'}};
 const res=o=>r()<.93/o?'won':'lost';
 for(let k=182;k>=0;k--){const cnt=r()<.35?0:r()<.7?1:2;
  for(let j=0;j<cnt;j++){const book=pick(['Winamax','Betclic','Unibet','Parions Sport']),stake=pick([2,3,5,5,5,8,10,10,15,20]),ts=Date.now()-k*864e5+j*6e5,id='demo-'+(n++);
   const pend=k<=1&&r()<.6;
   if(r()<.22){const L=Array.from({length:2+Math.floor(r()*3)},(_,i)=>({id:'l'+i,...leg()}));L.forEach(l=>l.st=pend&&r()<.6?'pending':res(l.odds));
    const odds=+L.reduce((a,l)=>a*l.odds,1).toFixed(2),st=L.some(l=>l.st==='lost')?'lost':L.every(l=>l.st==='won')?'won':'pending';
    bets.push({id,ts,date:day(k),book,stake:Math.min(stake,5),odds,status:st,type:'Combiné',sport:L[0].sport,legs:L})}
   else{const l=leg();bets.push({id,ts,date:day(k),book,stake,type:'Simple',...l,status:pend?'pending':res(l.odds),freebet:r()<.04,boost:r()<.05})}}
  if(k%45===20)moves.push({id:'demo-m'+k,ts:Date.now()-k*864e5,date:day(k),type:'dep',amt:100,note:'Dépôt fictif'});
  if(k===60)moves.push({id:'demo-w',ts:Date.now()-k*864e5,date:day(k),type:'wd',amt:80,note:'Retrait fictif'});
  if(k===150||k===40)moves.push({id:'demo-f'+k,ts:Date.now()-k*864e5,date:day(k),type:'fb',amt:10,note:'Freebet fictif'});
 }
 return{bets,moves,cfg:{start:300,goal:1000,lim:{day:40,week:120}}};
}
function start(){try{localStorage.setItem(KEY,JSON.stringify(generate()));sessionStorage.setItem('bankroll.demo','1');sessionStorage.setItem('bankroll.demoTour','1')}catch{return B.toast('Stockage indisponible')}location.hash='#accueil';location.reload()}
function reset(){localStorage.setItem(KEY,JSON.stringify(generate()));location.reload()}
function exit(){try{sessionStorage.removeItem('bankroll.demo');Object.keys(localStorage).filter(k=>k.startsWith('bankroll.demo.')).forEach(k=>localStorage.removeItem(k))}catch{}location.hash='#accueil';location.reload()}
async function intro(){
 if(B.DEMO)return menu();
 if(await B.ask('Essayer le mode démo ?','<p class="hint">Six mois de tickets fictifs pour découvrir l’appli. Tes vraies données ne sont ni modifiées ni synchronisées, et tu peux revenir à ton compte à tout moment.</p>','Lancer la démo'))start();
}
function menu(){const d=M.sheet('demoDlg','Mode démo');d.body.innerHTML=`<p class="hint" style="margin-bottom:12px">Toutes les données affichées sont fictives. Rien n’est enregistré dans ton compte ni envoyé en ligne.</p><div class="list">${M.row('dmTour','spark','b','Visite guidée','Les fonctions principales en 6 étapes')}${M.row('dmReset','rew','w','Réinitialiser la démo','Recrée des données fictives')}${M.row('dmExit','back','g','Quitter la démo','Retour immédiat à ton compte')}</div>`;
 d.body.onclick=e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();B.closeSheet(d);if(a.id==='dmTour')setTimeout(tour,250);if(a.id==='dmReset')reset();if(a.id==='dmExit')exit()};M.open(d)}
/* visite guidée */
const STEPS=[['#accueil','.hero','Ton solde','Le solde disponible et sa courbe. Touche deux fois le montant pour le masquer.'],['#accueil','[data-w=profit]','Bénéfice et ROI','Tes résultats nets, calculés sur l’argent réellement misé.'],['#accueil','.dash>.wg:nth-child(2)','Tableau de bord sur mesure','Appui long sur un widget pour le déplacer, le redimensionner ou le masquer.'],['#paris','#list .bet','Tes tickets','Glisse un ticket pour le valider ou le supprimer, touche-le deux fois pour voir son verso.'],['#stats','.page[data-p=stats] .card','Statistiques','Analyse par sport, bookmaker, cote et période.'],['#accueil','[data-new]','Ajouter un ticket','Photo du ticket, collage, dictée ou import d’un fichier.']];
function tour(i=0){
 document.querySelector('.tourP')?.remove();document.querySelector('.tourH')?.remove();if(i>=STEPS.length)return;
 const [h,sel,t,x]=STEPS[i];if(location.hash!==h)location.hash=h;
 setTimeout(()=>{const el=[...document.querySelectorAll(sel)].find(e=>e.offsetParent);if(!el)return tour(i+1);
  el.scrollIntoView({block:'center',behavior:B.reduce()?'auto':'smooth'});
  setTimeout(()=>{const r=el.getBoundingClientRect(),hl=document.createElement('div');hl.className='tourH';Object.assign(hl.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:Math.min(r.height,innerHeight*.6)+12+'px'});
   const p=document.createElement('div');p.className='tourP';p.setAttribute('role','dialog');p.setAttribute('aria-label',t);
   p.innerHTML=`<small>${i+1} / ${STEPS.length}</small><b>${t}</b><p>${x}</p><div><button type="button" class="btn sm ghost" data-q>Quitter</button><button type="button" class="btn sm pri" data-n>${i===STEPS.length-1?'Terminer':'Suivant'}</button></div>`;
   document.body.append(hl,p);const below=r.top+Math.min(r.height,innerHeight*.6)+150<innerHeight;p.style.top=(below?Math.min(r.bottom,r.top+innerHeight*.6)+18:Math.max(12,r.top-p.offsetHeight-18))+'px';
   p.querySelector('[data-n]').onclick=()=>tour(i+1);p.querySelector('[data-q]').onclick=()=>tour(99);p.querySelector('[data-n]').focus()},B.reduce()?30:420)},180);
}
if(B.DEMO){
 const bn=document.createElement('div');bn.id='demoBar';bn.setAttribute('role','status');bn.innerHTML=`${M.ic('flask')}<span><b>Mode démo</b> · données fictives</span><button type="button" data-dm="menu">Options</button><button type="button" data-dm="exit">Quitter</button>`;document.body.append(bn);document.documentElement.classList.add('demo');
 bn.onclick=e=>{const b=e.target.closest('[data-dm]');if(!b)return;b.dataset.dm==='exit'?exit():menu()};
 if(sessionStorage.getItem('bankroll.demoTour')){sessionStorage.removeItem('bankroll.demoTour');setTimeout(tour,900)}
}
M._demo=intro;M.demoGenerate=generate;
})();
