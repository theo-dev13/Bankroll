/* Bankroll Replay : rejoue l'évolution réelle de la bankroll (chargé à la demande). */
(()=>{
const M=window.BRM,B=M.B,$=B.$,esc=B.esc;
const DAY=864e5,dn=s=>Math.round(new Date(s+'T12:00').getTime()/DAY),ds=n=>B.iso(new Date(n*DAY));
/* mêmes règles que le graphique du tableau de bord : gains/pertes réglés, mises en cours, dépôts et retraits */
function events(){
 const E=[];
 for(const b of B.bets){if(!b.date)continue;const c=B.isCombo(b),name=c?`Combiné · ${b.legs.length} sélections`:b.event||'Pari';
  if(B.settled(b)){const p=B.profit(b);E.push({d:b.date,ts:b.ts||0,v:p,k:b.status==='void'?'void':p>=0?'win':'loss',t:name,b})}
  else if(B.realStake(b)>0)E.push({d:b.date,ts:b.ts||0,v:-B.realStake(b),k:'stake',t:name,b})}
 for(const m of B.moves){if(m.type==='fb'||!m.date)continue;E.push({d:m.date,ts:m.ts||0,v:m.type==='dep'?m.amt:-m.amt,k:m.type==='dep'?'dep':'wd',t:m.note||(m.type==='dep'?'Dépôt':'Retrait')})}
 return E.sort((a,b)=>a.d.localeCompare(b.d)||a.ts-b.ts);
}
const KL={win:'Gain',loss:'Perte',void:'Annulé',stake:'Mise en cours',dep:'Dépôt',wd:'Retrait'};
let R=null;
function build(per){
 const E=events();if(!E.length)return null;
 const end=Math.max(dn(B.today()),dn(E.at(-1).d));let from=dn(E[0].d)-1;
 if(per)from=Math.max(from,end-per);
 let v=+B.cfg.start||0;const ev=[];for(const e of E){if(dn(e.d)<=from)v+=e.v;else ev.push(e)}
 const days=end-from,vals=[v];let i=0;
 for(let d=from+1;d<=end;d++){while(i<ev.length&&dn(ev[i].d)<=d)v+=ev[i++].v;vals.push(v)}
 return{from,end,days,vals,ev,v0:vals[0]};
}
function open(){
 const d=M.sheet('rpDlg','Bankroll Replay',{cls:'rpS'});
 d.body.innerHTML=`<div class="rpH"><div><div class="label" id="rpD"></div><div class="amount tnum" id="rpV"></div><div class="chg" id="rpC"></div></div></div>
 <div class="rpW"><svg id="rpG" viewBox="0 0 600 220" preserveAspectRatio="none" role="img" aria-label="Rejeu de l’évolution de la bankroll"></svg></div>
 <div class="rpBar"><button type="button" class="ib" id="rpBack" aria-label="Revenir en arrière">${M.ic('rew')}</button><button type="button" class="ib pp" id="rpPlay" aria-label="Lecture">${M.ic('play')}</button>
 <input type="range" id="rpT" min="0" max="1000" value="0" aria-label="Position dans le temps">
 <div class="seg" id="rpS" role="group" aria-label="Vitesse">${[1,2,5,10].map(x=>`<button type="button" data-x="${x}" aria-pressed="${x===1}">x${x}</button>`).join('')}</div></div>
 <div class="rpP"><select id="rpPer" aria-label="Période"><option value="0">Tout l’historique</option><option value="365">12 derniers mois</option><option value="182">6 derniers mois</option><option value="90">3 derniers mois</option><option value="30">30 derniers jours</option></select>
 <div class="rpL"><span class="k dep">Dépôts</span><span class="k wd">Retraits</span><span class="k win">Gains</span><span class="k loss">Pertes</span></div></div>
 <ol class="rpF" id="rpF" aria-live="polite"></ol>`;
 M.open(d);
 R={t:0,x:1,play:false,last:0,per:0,shown:-1};
 setup();
 $('rpPlay').onclick=()=>toggle();
 $('rpBack').onclick=()=>{R.t=Math.max(0,R.t-Math.max(7,R.S.days*.1));R.shown=-1;frame(true)};
 $('rpT').oninput=e=>{R.t=+e.target.value/1000*R.S.days;R.shown=-1;frame(true)};
 $('rpS').onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;R.x=+b.dataset.x;$('rpS').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
 $('rpPer').onchange=e=>{R.per=+e.target.value;setup()};
 d.addEventListener('close',()=>{R&&(R.play=false);cancelAnimationFrame(R?.raf)},{once:true});
 if(R.S&&!B.reduce())setTimeout(()=>toggle(true),350);
}
function setup(){
 R.S=build(R.per);R.t=0;R.shown=-1;R.play=false;setBtn();
 if(!R.S){$('rpG').innerHTML='';$('rpF').innerHTML='';$('rpV').textContent=B.money(+B.cfg.start||0);$('rpD').textContent='Aucune donnée';$('rpC').textContent='Ajoute des paris ou des mouvements pour rejouer ton historique.';return}
 const v=R.S.vals,mn=Math.min(...v),mx=Math.max(...v),pad=(mx-mn)*.08||10;R.y=x=>200-(x-(mn-pad))/((mx+pad)-(mn-pad))*185;R.X=i=>i/Math.max(1,R.S.days)*600;
 const z=+B.cfg.start||0;
 $('rpG').innerHTML=`<defs><linearGradient id="rpGr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--blue)" stop-opacity=".3"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient></defs>
 ${z>=mn-pad&&z<=mx+pad?`<line x1="0" x2="600" y1="${R.y(z)}" y2="${R.y(z)}" class="zl"/>`:''}<path id="rpA" fill="url(#rpGr)"/><path id="rpLn" fill="none" stroke="var(--blue)" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><g id="rpDots"></g><circle id="rpDot" r="5" fill="var(--blue)" stroke="var(--card)" stroke-width="2"/>`;
 $('rpF').innerHTML='';frame(true);
}
function frame(force){
 const S=R.S;if(!S)return;const n=Math.min(S.days,Math.floor(R.t)),fr=R.t-n,v=S.vals;
 const pts=[];for(let i=0;i<=n;i++)pts.push(`${R.X(i).toFixed(1)},${R.y(v[i]).toFixed(1)}`);
 const cur=n<S.days?v[n]+(v[n+1]-v[n])*fr:v[n];pts.push(`${R.X(Math.min(R.t,S.days)).toFixed(1)},${R.y(cur).toFixed(1)}`);
 $('rpLn').setAttribute('d','M'+pts.join('L'));$('rpA').setAttribute('d','M'+pts.join('L')+`L${R.X(Math.min(R.t,S.days)).toFixed(1)},220L0,220Z`);
 const dot=$('rpDot');dot.setAttribute('cx',R.X(Math.min(R.t,S.days)));dot.setAttribute('cy',R.y(cur));
 const day=S.from+n;$('rpD').textContent=B.longD(ds(day));$('rpV').textContent=B.money(v[n]);
 const ch=v[n]-S.v0;$('rpC').innerHTML=`<span class="${B.cls(ch)}">${B.smoney(ch)}</span> depuis le ${B.fmtD(ds(S.from))}`;
 $('rpT').value=Math.round(R.t/S.days*1000);
 /* tickets et mouvements qui apparaissent */
 let k=-1;for(let i=0;i<S.ev.length;i++)if(dn(S.ev[i].d)<=day)k=i;else break;
 if(k!==R.shown){
  if(force||k<R.shown){$('rpDots').innerHTML=S.ev.slice(0,k+1).map(dotH).join('');$('rpF').innerHTML=S.ev.slice(Math.max(0,k-5),k+1).reverse().map(feedH).join('')}
  else{for(let i=R.shown+1;i<=k;i++){$('rpDots').insertAdjacentHTML('beforeend',dotH(S.ev[i]));$('rpF').insertAdjacentHTML('afterbegin',feedH(S.ev[i],true))}const F=$('rpF');while(F.children.length>6)F.lastChild.remove();if(k>R.shown)M.haptic()}
  R.shown=k}
}
const dotH=e=>{const i=dn(e.d)-R.S.from,j=Math.min(R.S.days,Math.max(0,i));return`<circle class="rpe ${e.k}" cx="${R.X(j)}" cy="${R.y(R.S.vals[j])}" r="3"/>`};
const feedH=(e,nw)=>`<li class="${e.k}${nw?' nw':''}"><i></i><span class="grow"><b>${esc(e.t)}</b><small>${KL[e.k]} · ${B.fmtD(e.d)}</small></span><b class="tnum ${B.cls(e.v)}">${B.smoney(e.v)}</b></li>`;
function setBtn(){const b=$('rpPlay');if(!b)return;b.innerHTML=M.ic(R.play?'pause':'play');b.setAttribute('aria-label',R.play?'Pause':'Lecture')}
function toggle(on){
 if(!R.S)return;R.play=on??!R.play;if(R.play&&R.t>=R.S.days){R.t=0;R.shown=-1;frame(true)}setBtn();
 if(R.play){R.last=performance.now();const step=now=>{if(!R.play)return;const dt=Math.min(100,now-R.last);R.last=now;
  /* x1 ≈ 6 jours par seconde, durée minimale de 6 s */
  const rate=Math.max(6,R.S.days/40)*R.x/1000;R.t=Math.min(R.S.days,R.t+dt*rate);frame();
  if(R.t>=R.S.days){R.play=false;setBtn();return}R.raf=requestAnimationFrame(step)};R.raf=requestAnimationFrame(step)}
}
M._replay=open;
})();
