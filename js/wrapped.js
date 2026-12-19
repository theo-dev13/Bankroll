/* Bankroll Wrapped : bilan mensuel ou annuel en « stories » (chargé à la demande). */
(()=>{
const M=window.BRM,B=M.B,$=B.$,esc=B.esc;
const W={per:'',mask:false,i:0,t:null,paused:false,S:[]};
const MOL=B.MOL||['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const perLabel=p=>p.length===4?`l’année ${p}`:`${MOL[+p.slice(5)-1]} ${p.slice(0,4)}`;
const range=p=>p.length===4?[p+'-01-01',p+'-12-31']:[p+'-01',B.iso(new Date(+p.slice(0,4),+p.slice(5),0))];
const prevP=p=>{if(p.length===4)return String(+p-1);const d=new Date(+p.slice(0,4),+p.slice(5)-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
function periods(){const s=new Set();B.bets.forEach(b=>b.date&&(s.add(b.date.slice(0,7)),s.add(b.date.slice(0,4))));return[...s].sort().reverse().sort((a,b)=>b.slice(0,4).localeCompare(a.slice(0,4))||b.length-a.length||b.localeCompare(a))}
function stats(p){
 const [a,z]=range(p),inP=d=>d>=a&&d<=z,L=B.bets.filter(b=>b.date&&inP(b.date)),st=L.filter(B.settled),nv=L.filter(b=>b.status!=='void');
 const staked=nv.reduce((s,b)=>s+B.realStake(b),0),net=st.reduce((s,b)=>s+B.profit(b),0);
 const rs=st.filter(b=>!b.freebet&&b.status!=='void'),rst=rs.reduce((s,b)=>s+b.stake,0),roi=rst?rs.reduce((s,b)=>s+B.profit(b),0)/rst*100:null;
 /* solde au jour le jour sur la période */
 const E=[...B.bets.filter(B.settled).map(b=>({d:b.date,v:B.profit(b)})),...B.moves.filter(m=>m.type!=='fb').map(m=>({d:m.date,v:m.type==='dep'?m.amt:-m.amt}))].filter(e=>e.d);
 let v0=+B.cfg.start||0;E.filter(e=>e.d<a).forEach(e=>v0+=e.v);
 const byDay={};E.filter(e=>inP(e.d)).forEach(e=>byDay[e.d]=(byDay[e.d]||0)+e.v);
 const days=[],end=z<B.today()?z:B.today();let v=v0,pk=v0,dd=0;
 for(let d=new Date(a+'T12:00');B.iso(d)<=end;d.setDate(d.getDate()+1)){v+=byDay[B.iso(d)]||0;days.push(v);if(v>pk)pk=v;if(pk-v>dd)dd=pk-v}
 const pd={};st.forEach(b=>pd[b.date]=(pd[b.date]||0)+B.profit(b));const de=Object.entries(pd).sort((x,y)=>y[1]-x[1]);
 const sp={};L.forEach(b=>{const s=b.sport||(B.isCombo(b)?b.legs[0]?.sport:'')||'Autre';sp[s]=(sp[s]||0)+1});
 const avgO=st.length?st.reduce((s,b)=>s+(+b.odds||0),0)/st.length:0,avgS=nv.length?staked/nv.length:0;
 return{p,L,n:L.length,combos:L.filter(B.isCombo).length,W:st.filter(b=>b.status==='won').length,Lo:st.filter(b=>b.status==='lost').length,staked,net,roi,v0,v1:days.at(-1)??v0,days,dd,pk,best:de[0],worst:de.at(-1),sports:Object.entries(sp).sort((x,y)=>y[1]-x[1]).slice(0,3),avgO,avgS,byLoss:Object.entries(pd)};
}
function budget(s){
 const Lm=B.lim?B.lim():{},out=[];
 if(Lm.day>0){const over=s.byLoss.filter(([,v])=>-v>Lm.day).length,tot=new Set(s.L.map(b=>b.date)).size;out.push(['Limite de perte quotidienne',over?`dépassée ${over} jour${over>1?'s':''} sur ${tot}`:'respectée chaque jour'])}
 if(Lm.week>0){const wk={};s.byLoss.forEach(([d,v])=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()-(x.getDay()+6)%7);const k=B.iso(x);wk[k]=(wk[k]||0)+v});const over=Object.values(wk).filter(v=>-v>Lm.week).length;out.push(['Limite hebdomadaire',over?`dépassée ${over} semaine${over>1?'s':''}`:'respectée'])}
 if(Lm.month>0&&s.p.length===7)out.push(['Limite mensuelle',-s.net>Lm.month?'dépassée':'respectée']);
 return out;
}
function slides(p,mask){
 const s=stats(p),q=stats(prevP(p)),m=n=>mask||B.ui.hide?'•••• €':B.eur(n),sm=n=>mask||B.ui.hide?'••••':B.sgn(n),pl=perLabel(p),S=[];
 if(!s.n)return[{k:'Bankroll Wrapped',h:`Aucun pari sur ${pl}`,sub:'Choisis une autre période.'}];
 S.push({k:'Bankroll Wrapped',h:`Ton bilan de ${pl}`,big:String(s.n),u:`ticket${s.n>1?'s':''}`,sub:`${s.n-s.combos} simple${s.n-s.combos>1?'s':''} · ${s.combos} combiné${s.combos>1?'s':''}`});
 S.push({k:'Argent engagé',h:'Total misé sur la période',big:m(s.staked),sub:`Mise moyenne ${m(s.avgS)} · cote moyenne ${s.avgO?B.dec(s.avgO):'–'}`});
 S.push({k:'Résultat',h:s.net>=0?'Résultat net positif':'Résultat net négatif',big:sm(s.net),tone:B.cls(s.net),sub:`${s.W} gagné${s.W>1?'s':''} · ${s.Lo} perdu${s.Lo>1?'s':''}${s.roi==null?'':` · ROI ${(s.roi>0?'+':'')+B.dec(s.roi,1)} %`}`});
 S.push({k:'Capital',h:'Évolution de ta bankroll',big:m(s.v1),sub:`Début : ${m(s.v0)} · variation ${sm(s.v1-s.v0)}`,spark:s.days});
 S.push({k:'Tes journées',h:'Meilleur et pire jour',list:[['Meilleur jour',s.best?`${B.fmtD(s.best[0])} · ${sm(s.best[1])}`:'–'],['Pire jour',s.worst&&s.worst[1]<0?`${B.fmtD(s.worst[0])} · ${sm(s.worst[1])}`:'aucun jour en perte'],['Baisse maximale',s.dd>0?`${m(s.dd)}${s.pk>0?` (${B.dec(s.dd/s.pk*100,1)} %)`:''}`:'aucune']]});
 S.push({k:'Sports favoris',h:'Ce que tu as le plus joué',list:s.sports.map(([n,c])=>[n,`${c} ticket${c>1?'s':''} · ${Math.round(c/s.n*100)} %`])});
 const dv=(a,b,f)=>b?`${f(a)} (${a>b?'en hausse':a<b?'en baisse':'stable'} par rapport à ${f(b)})`:f(a);
 S.push({k:'Habitudes',h:`Comparé à ${perLabel(prevP(p))}`,list:[['Tickets',q.n?`${s.n} contre ${q.n}`:`${s.n} (pas de données avant)`],['Mise moyenne',dv(s.avgS,q.avgS,m)],['Cote moyenne',dv(s.avgO,q.avgO,x=>x?B.dec(x):'–')]]});
 const bu=budget(s);S.push({k:'Budget',h:bu.length?'Tes limites':'Aucune limite définie',list:bu,sub:bu.length?'':'Tu peux fixer des limites de pertes et de mises dans Budget.'});
 S.push({k:'À retenir',h:s.net>=0?'Une période gagnante ne garantit pas la suivante.':'Les pertes font partie du jeu : garde le contrôle.',sub:'Parie uniquement ce que tu peux te permettre de perdre. Besoin d’aide : Joueurs Info Service, 09 74 75 13 13 (appel non surtaxé).'});
 return S;
}
const sparkPath=(v,w,h)=>{if(!v||v.length<2)return'';const mn=Math.min(...v),mx=Math.max(...v),r=mx-mn||1;return v.map((x,i)=>`${i?'L':'M'}${(i/(v.length-1)*w).toFixed(1)},${(h-(x-mn)/r*h).toFixed(1)}`).join('')};
function slideH(s){return`<div class="wk">${esc(s.k)}</div><h3 class="wh">${esc(s.h)}</h3>${s.big?`<div class="wb tnum ${s.tone||''}">${esc(s.big)}${s.u?`<small>${esc(s.u)}</small>`:''}</div>`:''}${s.spark?`<svg class="wsp" viewBox="0 0 300 90" preserveAspectRatio="none"><path d="${sparkPath(s.spark,300,86)}"/></svg>`:''}${s.list?.length?`<dl class="wl">${s.list.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`:''}${s.sub?`<p class="ws">${esc(s.sub)}</p>`:''}`}
function show(i){
 W.i=Math.max(0,Math.min(W.S.length-1,i));const c=$('wrC');
 c.innerHTML=`<div class="wsl" key="${W.i}">${slideH(W.S[W.i])}</div>`;
 $('wrBars').innerHTML=W.S.map((_,j)=>`<i class="${j<W.i?'d':j===W.i?'a':''}"><b></b></i>`).join('');
 $('wrN').textContent=`${W.i+1} / ${W.S.length}`;
 clearTimeout(W.t);if(!B.reduce()&&!W.paused&&W.i<W.S.length-1)W.t=setTimeout(()=>show(W.i+1),6500);
 $('wrBars').classList.toggle('run',!B.reduce()&&!W.paused);
}
function load(){W.S=slides(W.per,W.mask);show(0)}
function open(){
 const P=periods(),d=M.sheet('wrDlg','Bankroll Wrapped',{cls:'wrS'});
 if(!W.per||!P.includes(W.per))W.per=P.find(p=>p.length===7)||B.today().slice(0,7);
 d.body.innerHTML=`<div class="wrT"><select id="wrP" aria-label="Période">${(P.length?P:[W.per]).map(p=>`<option value="${p}" ${p===W.per?'selected':''}>${p.length===4?'Année '+p:MOL[+p.slice(5)-1].replace(/^./,c=>c.toUpperCase())+' '+p.slice(0,4)}</option>`).join('')}</select><span id="wrN" class="label"></span></div>
 <div class="wrStory" id="wrStory"><div class="wrBars" id="wrBars"></div><div id="wrC" class="wrC" aria-live="polite"></div><button type="button" class="wrZ l" aria-label="Précédent"></button><button type="button" class="wrZ r" aria-label="Suivant"></button></div>
 <div class="wrA"><label class="wrM"><button class="sw" type="button" role="switch" id="wrMask" aria-checked="${W.mask}" aria-label="Masquer les montants"></button>Masquer les montants</label><button type="button" class="btn pri sm" id="wrX">${M.ic('img')}Exporter l’image</button></div>`;
 M.open(d);load();
 $('wrP').onchange=e=>{W.per=e.target.value;load()};
 $('wrMask').onclick=e=>{W.mask=!W.mask;e.currentTarget.setAttribute('aria-checked',W.mask);const i=W.i;W.S=slides(W.per,W.mask);show(i)};
 d.querySelector('.wrZ.l').onclick=()=>show(W.i-1);d.querySelector('.wrZ.r').onclick=()=>show(W.i+1);
 const st=$('wrStory');let hold;st.addEventListener('pointerdown',()=>{hold=setTimeout(()=>{W.paused=true;clearTimeout(W.t);$('wrBars').classList.remove('run')},250)});
 st.addEventListener('pointerup',()=>{clearTimeout(hold);if(W.paused){W.paused=false;setTimeout(()=>show(W.i),0)}});
 d.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(W.i+1);if(e.key==='ArrowLeft')show(W.i-1)});
 d.addEventListener('close',()=>clearTimeout(W.t),{once:true});
 $('wrX').onclick=exportImg;
}
/* export en image 1080×1920 dessinée au canevas */
function wrap(ctx,t,x,y,w,lh,max=9){const words=String(t).split(' ');let line='',n=0;for(const wd of words){const tt=line?line+' '+wd:wd;if(ctx.measureText(tt).width>w&&line){ctx.fillText(line,x,y);y+=lh;line=wd;if(++n>=max)return y}else line=tt}if(line){ctx.fillText(line,x,y);y+=lh}return y}
async function exportImg(){
 const s=W.S[W.i],c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d'),cs=getComputedStyle(document.documentElement),col=v=>cs.getPropertyValue(v).trim()||'#fff';
 const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#141a3c');g.addColorStop(1,'#07080d');x.fillStyle=g;x.fillRect(0,0,1080,1920);
 x.fillStyle='rgba(255,255,255,.06)';x.beginPath();x.roundRect(60,160,960,1560,56);x.fill();x.strokeStyle='rgba(255,255,255,.14)';x.lineWidth=2;x.stroke();
 const F='-apple-system,"SF Pro Display",Inter,system-ui,sans-serif';
 x.fillStyle='#a6afff';x.font=`600 38px ${F}`;x.fillText(s.k.toUpperCase(),120,300);
 x.fillStyle='#f4f6f8';x.font=`700 68px ${F}`;let y=wrap(x,s.h,120,400,840,82,3)+40;
 if(s.big){x.fillStyle=s.tone==='pos'?'#00d68f':s.tone==='neg'?'#ff5263':'#f4f6f8';x.font=`700 150px ${F}`;x.fillText(s.big,120,y+130);y+=190;if(s.u){x.font=`500 48px ${F}`;x.fillStyle='#8b94a3';x.fillText(s.u,120,y+20);y+=80}}
 if(s.spark){const p=new Path2D(sparkPath(s.spark,840,260));x.save();x.translate(120,y+20);x.strokeStyle='#a6afff';x.lineWidth=6;x.lineJoin='round';x.stroke(p);x.restore();y+=330}
 if(s.list)for(const [a,b] of s.list){x.fillStyle='#8b94a3';x.font=`500 38px ${F}`;x.fillText(a,120,y+40);x.fillStyle='#f4f6f8';x.font=`600 46px ${F}`;y=wrap(x,b,120,y+100,840,56,3)+30}
 if(s.sub){x.fillStyle='#c3c9d4';x.font=`500 40px ${F}`;wrap(x,s.sub,120,Math.max(y+40,1300),840,54,6)}
 x.fillStyle='#8b94a3';x.font=`600 34px ${F}`;x.fillText('Bankroll · '+perLabel(W.per),120,1800);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)return B.toast('Export impossible');
 const f=new File([blob],`bankroll-wrapped-${W.per}-${W.i+1}.png`,{type:'image/png'});
 try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:'Bankroll Wrapped'});return}}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4e3);B.toast('Image enregistrée');
}
M._wrapped=open;M._wrappedSlides=slides;
})();
