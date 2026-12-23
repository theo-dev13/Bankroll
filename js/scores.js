/* Bankroll : moteur de suivi des scores et de validation des paris.
   Partagé tel quel entre l'appli et la fonction Supabase bankroll-settle (npm run sync:engine recopie ce fichier). */
(function(root,make){const E=make();if(typeof module==='object'&&module.exports)module.exports=E;else root.BRS=E})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const eur=n=>(n<0?'−':'')+Math.abs(n).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const dec=(n,d=2)=>n.toFixed(d).replace('.',',');
const num=v=>{const n=parseFloat(String(v??'').replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:0};
const STL={pending:'En cours',won:'Gagné',lost:'Perdu',void:'Remboursé',cashout:'Cash out'};
const LEG_ST={wait:'En attente',live:'En cours',won:'Gagnée',lost:'Perdue',void:'Remboursée',cancel:'Annulée'};
const LEG_CLS={wait:'pending',live:'pending',won:'won',lost:'lost',void:'refund',cancel:'cancel'};
const legVoid=l=>l.st==='void'||l.st==='cancel';
const isCombo=b=>b.type==='Combiné'&&Array.isArray(b.legs)&&b.legs.length>0;
function comboCalc(b){
 const L=b.legs||[],o=l=>+l.odds>1?+l.odds:1;
 const raw=L.reduce((a,l)=>a*o(l),1),vp=L.filter(legVoid).reduce((a,l)=>a*o(l),1);
 const base=+b.oddsManual>1?+b.oddsManual:raw;
 const allVoid=L.length>0&&L.every(legVoid);
 const eff=allVoid?1:Math.max(1,b.bb&&+b.oddsManual>1?base:base/vp);
 let status='pending';
 if(L.some(l=>l.st==='lost'))status='lost';
 else if(allVoid)status='void';
 else if(L.length&&L.every(l=>l.st==='won'||legVoid(l)))status='won';
 return{raw,eff,status,n:L.length,won:L.filter(l=>l.st==='won').length,lost:L.filter(l=>l.st==='lost').length,voided:L.filter(legVoid).length,done:L.filter(l=>l.st==='won'||l.st==='lost'||legVoid(l)).length};
}
/* recalcule cote effective et statut (sauf correction manuelle) */
function normalize(b){
 if(!isCombo(b))return b;
 const c=comboCalc(b);b.odds=+c.eff.toFixed(4);
 if(!b.manual)b.status=c.status;
 const sp=[...new Set(b.legs.map(l=>l.sport).filter(Boolean))];
 b.sport=sp.length===1?sp[0]:'Multisports';
 b.event=[...new Set(b.legs.map(l=>l.event||'Sélection'))].join(' + ');
 b.pick=`${c.n} sélection${c.n>1?'s':''}`;
 return b;
}
/* historique des résultats (aucun doublon financier : seul le statut courant compte) */
function logChanges(old,nb){
 if(!old)return nb;
 const H=[...(old.hist||[])],t=Date.now();
 if(old.status!==nb.status)H.push({t,x:`Statut : ${STL[old.status]} → ${STL[nb.status]}`});
 if(nb.status==='cashout'&&(+old.cash||0)!==(+nb.cash||0))H.push({t,x:`Cash out : ${eur(+old.cash||0)} → ${eur(+nb.cash||0)}`});
 if(Math.abs((+old.odds||0)-(+nb.odds||0))>1e-6&&nb.status!=='pending')H.push({t,x:`Cote : ${dec(+old.odds)} → ${dec(+nb.odds)}`});
 (nb.legs||[]).forEach(l=>{const o=(old.legs||[]).find(x=>x.id===l.id);if(o&&o.st!==l.st)H.push({t,x:`${l.event||'Sélection'} : ${LEG_ST[o.st]} → ${LEG_ST[l.st]}`})});
 if(H.length!==(old.hist||[]).length)nb.hist=H.slice(-60);
 return nb;
}
const TALIAS={'bologne':'bologna','parme':'parma','come':'como','turin':'torino','genes':'genoa','florence':'fiorentina','venise':'venezia','cadix':'cadiz','gerone':'girona','majorque':'mallorca','valence':'valencia','grenade':'granada','leipzig':'rb leipzig','fribourg':'freiburg','hambourg':'hamburg','mgladbach':'borussia monchengladbach','monchengladbach':'borussia monchengladbach','psg':'paris saint germain','paris sg':'paris saint germain','om':'marseille','olympique de marseille':'marseille','ol':'lyon','olympique lyonnais':'lyon','inter':'internazionale','inter milan':'internazionale','inter milano':'internazionale','ac milan':'milan','bayern':'bayern munich','bayern munchen':'bayern munich','werder breme':'werder bremen','barca':'barcelona','barcelone':'barcelona','fc barcelone':'barcelona','real':'real madrid','atletico':'atletico madrid','atletico de madrid':'atletico madrid','man utd':'manchester united','man united':'manchester united','man city':'manchester city','juve':'juventus','rennes':'stade rennais','naples':'napoli','rome':'roma','as rome':'roma','seville':'sevilla','fc seville':'sevilla','betis':'real betis','tottenham':'tottenham hotspur','spurs':'tottenham hotspur','wolves':'wolverhampton wanderers','monaco':'as monaco','sporting portugal':'sporting cp','sporting lisbonne':'sporting cp','benfica lisbonne':'benfica','bvb':'borussia dortmund','dortmund':'borussia dortmund','leverkusen':'bayer leverkusen','francfort':'eintracht frankfurt','eintracht francfort':'eintracht frankfurt','cologne':'fc koln','mayence':'mainz','stade brestois':'brest','saint etienne':'st etienne','asse':'st etienne','losc':'lille','rc lens':'lens','stade de reims':'reims','rc strasbourg':'strasbourg','ogc nice':'nice','toulouse fc':'toulouse','fc nantes':'nantes','galatasaray sk':'galatasaray','besiktas jk':'besiktas','fenerbahce sk':'fenerbahce','etoile rouge belgrade':'crvena zvezda','ajax amsterdam':'ajax','psv eindhoven':'psv','celtic glasgow':'celtic','rangers glasgow':'rangers','athletic bilbao':'athletic club','la corogne':'deportivo','genes':'genoa','florence':'fiorentina','fiorentina':'fiorentina','turin':'torino','lazio rome':'lazio'};
const TSTOP=new Set(['fc','cf','ac','as','sc','ss','us','afc','rc','ogc','cd','ud','sd','club','de','calcio','sk','fk','bk','jk','the','sv','1','cp']);
const tnorm=s=>{let x=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();return TALIAS[x]||x};
const ttoks=s=>tnorm(s).split(' ').filter(t=>t.length>1&&!TSTOP.has(t));
function nameSim(a,b){
 const na=tnorm(a),nb=tnorm(b);if(!na||!nb)return 0;if(na===nb)return 1;
 const A=ttoks(a),B=ttoks(b);if(!A.length||!B.length)return 0;
 const hit=A.filter(t=>B.some(u=>u===t||(Math.min(t.length,u.length)>=4&&(u.startsWith(t)||t.startsWith(u))))).length;
 return hit?hit/Math.min(A.length,B.length)*.95:0;
}
const teamSim=(name,t)=>Math.max(nameSim(name,t.n),nameSim(name,t.s),t.ab&&tnorm(name)===tnorm(t.ab)?.9:0);
const splitTeams=ev=>{const p=String(ev||'').split(/\s*[–—]\s*|\s+-\s*|-\s+|\s+vs\.?\s+|\s+contre\s+/i);return p.length>=2?[p[0].trim(),p.slice(1).join(' ').trim()]:null};
/* dates locales : fuseau de l'appareil dans l'appli, Europe/Paris sur le serveur */
let TZ;const setTz=z=>{TZ=z};
const dayOf=d=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const localDay=x=>dayOf(new Date(x));
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
/* trouve le match de football d'une sélection */
function findGame(event,games,days){
 const tt=splitTeams(event);if(!tt)return null;
 let best=null;
 for(const g of games){
  if(g.k&&g.k!=='foot')continue;
  const gd=localDay(g.date);if(days&&!days.includes(gd))continue;
  const d1=Math.min(teamSim(tt[0],g.h),teamSim(tt[1],g.a)),d2=Math.min(teamSim(tt[0],g.a),teamSim(tt[1],g.h));
  const sc=Math.max(d1,d2);if(sc<.5)continue;
  const cand={g,swap:d2>d1,sc,di:days?days.indexOf(gd):0};
  if(!best||cand.sc>best.sc+.01||(Math.abs(cand.sc-best.sc)<=.01&&cand.di<best.di))best=cand;
 }
 return best;
}
const pMin=m=>{const x=String(m).match(/(\d+)'?(?:\s*\+\s*(\d+))?/);return x?{b:+x[1],a:+(x[2]||0)}:{b:0,a:0}};
/* lecture d'un match : buts dans l'ordre, score temps réglementaire, mi-temps */
function readGame(g,swap){
 const S1=swap?'a':'h',S2=swap?'h':'a',id1=g[S1].id;
 const gl=g.d.filter(x=>x.g).map(x=>{const m=pMin(x.m);return{s:x.tm===id1?1:2,m,pl:x.pl[0]||'',og:x.og,pen:x.p,t:x.t}});
 const fin1=g[S1].sc,fin2=g[S2].sc;
 const c1=gl.filter(x=>x.s===1).length,c2=gl.filter(x=>x.s===2).length;
 const seqOk=c1===fin1&&c2===fin2;
 const reg=gl.filter(x=>x.m.b<=90);
 const et=/AET|PEN|EXTRA|SHOOTOUT/i.test(g.sn)||gl.some(x=>x.m.b>90);
 let r1=fin1,r2=fin2,regOk=true;
 if(et){if(seqOk){r1=reg.filter(x=>x.s===1).length;r2=reg.filter(x=>x.s===2).length}else regOk=false}
 const half=gl.filter(x=>x.m.b<=45);
 const htKnown=seqOk&&(g.st==='post'||(g.st==='in'&&(g.per>=2||/HALFTIME|HALF_TIME|STATUS_HALF$/i.test(g.sn))));
 let lead=0,maxLead1=0,maxLead2=0;if(seqOk)for(const x of reg){lead+=x.s===1?1:-1;maxLead1=Math.max(maxLead1,lead);maxLead2=Math.max(maxLead2,-lead)}
 const cards=g.d.filter(x=>x.y||x.r).length,penG=g.d.some(x=>x.p&&x.g),pens=g.d.some(x=>x.p||/penalty/i.test(x.t));
 const bad=/POSTPON|CANCEL|ABANDON|SUSPEND|DELAY/i.test(g.sn);
 return{g,swap,et,live:g.st==='in',final:g.st==='post'&&g.done&&!bad,bad,pre:g.st==='pre',s1:fin1,s2:fin2,r1,r2,regOk,seqOk,gl:reg,ht1:half.filter(x=>x.s===1).length,ht2:half.filter(x=>x.s===2).length,htKnown,maxLead1,maxLead2,cards,pens,penG,n1:g[S1].s||g[S1].n,n2:g[S2].s||g[S2].n};
}
const plusDe=s=>String(s||'').replace(/(^|[^\d+])\+\s*(?:de\s*)?(?=\d)/g,'$1plus de ');
/* interprétation d'une sélection en règle de règlement */
function baseRule(o,event){
 const tt=splitTeams(event)||['',''];const pk=plusDe(o.pick).trim(),mo=plusDe(o.mo),all=(mo+' '+pk).trim();
 const side=name=>{const a=nameSim(name,tt[0]),b=nameSim(name,tt[1]);return a>=.5&&a>=b?1:b>=.5?2:0};
 const res1n2=t=>{if(/^(match )?nul$|^n$|^x$/i.test(t))return'N';const v=t.replace(/^victoire( de| du| d')?\s*/i,'').replace(/\s*\(.*\)$/,'');const s=side(v);return s?String(s):''};
 const dcOf=t=>{const m=t.toLowerCase().replace(/\s*\(.*\)$/,'').split(/\s+ou\s+/);if(m.length!==2)return'';const p=m.map(x=>/^(nul|match nul|n)$/.test(x.trim())?'N':String(side(x)||''));if(p.includes(''))return'';const k=p.sort((a,b)=>({1:0,N:1,2:2}[a]-{1:0,N:1,2:2}[b])).join('');return['1N','12','N2'].includes(k)?k:''};
 const ouOf=t=>{const m=String(t).match(/(plus|moins)\s*(?:de)?\s*(\d+(?:[.,]\d)?)/i);return m?{dir:m[1].toLowerCase()==='plus'?'over':'under',line:num(m[2])}:null};
 const yn=t=>/\boui\b/i.test(t)?'oui':/\bnon\b/i.test(t)?'non':'';
 switch(o.market){
  case '1n2':{const x=o.mx||res1n2(pk);return x?{k:'1n2',x}:null}
  case 'dc':{const x=o.mx||dcOf(pk);return x?{k:'dc',x}:null}
  case 'btts':{const x=(o.mx||yn(pk)).toLowerCase();return x?{k:'btts',x}:null}
  case 'ou':{const r=o.mx&&o.my?{dir:o.mx==='Plus'?'over':'under',line:num(o.my)}:ouOf(pk);return r?{k:'ou',...r}:null}
  case 'cs':{const m=String(o.my||pk).match(/(\d+)\s*[-–:]\s*(\d+)/);return m?{k:'cs',a:+m[1],b:+m[2]}:null}
  case 'htft':{const m=String(o.mx||pk).match(/([12N])\s*\/\s*([12N])/i);return m?{k:'htft',h:m[1].toUpperCase(),f:m[2].toUpperCase()}:null}
  case 'scorer':return(o.my||pk)?{k:'scorer',pl:o.my||pk.replace(/\s*buteur.*$/i,'')}:null;
  case 'head':return(o.my||pk)?{k:'head',pl:o.my||pk}:null;
  case 'assist':return(o.my||pk)?{k:'assist',pl:o.my||pk.replace(/\s*passeur.*$/i,'')}:null;
  case 'decisive':return(o.my||pk)?{k:'dec',pl:o.my||pk.replace(/\s*d[ée]cisif.*$/i,'')}:null;
  case 'shots':{const pl=o.my||'',n=num(o.mz);return pl&&n>0?{k:'shots',pl,kind:/cadr/i.test(o.mx||'')?'sot':'sh',min:n}:null}
  case 'corners':{const r=o.mx&&o.my?{dir:o.mx==='Plus'?'over':'under',line:num(o.my)}:ouOf(pk);return r?{k:'corners',...r}:null}
  case 'pen':{const x=(o.mx||yn(pk)).toLowerCase();return x?{k:'pen',x}:null}
  case 'cards':{const r=o.mx&&o.my?{dir:o.mx==='Plus'?'over':'under',line:num(o.my)}:ouOf(pk);return r&&r.dir==='over'?{k:'cardsOver',line:r.line}:null}
  case 'hcp':{const s=side(o.my||'');const l=num(String(o.mz||'').replace('+',''));return s&&o.mz&&Math.abs(l%1)===.5?{k:'hcp',s,l}:null}
 }
 // marchés libres ou non précisés : on reconnaît les libellés courants
 if(/2 buts d.avance ou(?: gagne|\s*$|\s)/i.test(all)){const s=side(pk);return s?{k:'lead2',s}:null}
 if(/qualif|vainqueur final|se qualifie/i.test(all))return null;
 if(/[ée]quipes? marquent/i.test(all)&&yn(all))return{k:'btts',x:yn(all)};
 if(/double chance/i.test(all)){const x=dcOf(pk);return x?{k:'dc',x}:null}
 if(/buts?/i.test(all)&&ouOf(all))return{k:'ou',...ouOf(all)};
 if(!o.market||/r[ée]sultat|1n2|vainqueur du match/i.test(all)){const x=dcOf(pk);if(x)return{k:'dc',x};const y=res1n2(pk);if(y&&(!mo||/r[ée]sultat|1n2|vainqueur/i.test(mo)))return{k:'1n2',x:y}}
 return null;
}
/* foot : on écarte toute condition écrite en plus que la règle ne sait pas vérifier
   (combinaisons, mi-temps, but de la tête…) et on reconnaît les formulations courantes des tickets */
const FWORDS=new Set('plus moins de d des du la le les l dans match but buts total totaux nombre corner corners t reg regl reglementaire temps ou un une sur au en inscrit inscrire marque marquer equipe'.split(' '));
const words=t=>t.replace(/\d+([.,]\d+)?/g,' ').replace(/[^a-z ]+/g,' ').split(/\s+/).filter(x=>x&&!FWORDS.has(x)).join(' ');
function legRule(o,event){
 let t=fold(plusDe(o.mo)+' '+plusDe(o.pick)).replace(/[()]|,(?!\d)/g,' ').replace(/\bt\.?\s*reg\w*\.?|temps reglementaire/g,' ').replace(/\s+/g,' ').trim();
 const tt=splitTeams(event)||['',''];for(const n of tt)if(/\d/.test(n))t=t.split(fold(n)).join(' ');
 const side=n=>{const a=nameSim(n,tt[0]),b=nameSim(n,tt[1]);return a>=.9&&b<.5?1:b>=.9&&a<.5?2:0};
 const mk=o.market||'',free=!mk||mk==='other'||mk==='custom',sub=o.mz==='rempl'||/rempla/.test(t);
 if(mk!=='htft'&&PART.test(t.replace(/(ou|et) (son )?rempla\w*/g,' ').replace(/ecart de buts/g,' ')))return null;
 t=t.replace(/(ou|et) (son )?rempla\w*/g,' ').trim();
 /* « Le Real Madrid inscrit 3 buts ou + », « Nice plus de 1,5 buts », « gagne de 2 buts ou + » */
 if(free||mk==='ou'){
  let m=t.match(/^(?:ecart de buts )?(.+?) gagne (?:de|par) (\d) buts? ou (?:plus|\+)$/);if(m){const w=side(m[1]);return w?{k:'mg',s:w,n:+m[2]}:null}
  m=t.match(/(\d) buts? ou (?:plus|\+)/);const at=m&&!/buteur|decisif|passeur/.test(t)?{dir:'over',line:+m[1]-.5}:null;
  const q=t.match(/(plus|moins) de (\d+(?:[.,]\d+)?)/),ln=at||(q&&(mk==='ou'||/\bbuts?\b/.test(t))?{dir:q[1]==='plus'?'over':'under',line:num(q[2])}:null);
  if(ln&&!/\+(?!$)|&|\bet\b|penalt|tete|passe|corner|carton|tir/.test(t.replace(/ou \+/,''))){const w=words(t);if(w){const i=side(w);return i?{k:'tou',s:i,...ln}:null}if(at||free)return{k:'ou',...ln}}
 }
 let r=baseRule(o,event);
 if(!r&&free){
  let m=t.match(/^(.+?) (?:joueur )?decisif (\d) fois ou (?:plus|\+)(?: buteur ou passeur)?$/);if(m)return{k:'dec',pl:m[1],n:+m[2]};
  if(/ou passeur/.test(t))return null;
  m=t.match(/^(.+?) buteur$|^buteur (.+)$/);if(m)r={k:'scorer',pl:m[1]||m[2]};
  else if(m=t.match(/^(.+?) passeur(?: decisif)?$|^passeur(?: decisif)? (.+)$/))r={k:'assist',pl:m[1]||m[2]};
  else if(m=t.match(/^(.+?) (?:joueur )?decisif$/))r={k:'dec',pl:m[1]};
 }
 if((mk==='pen'||free)&&/penalt/.test(t)&&(!r||r.k==='pen')){
  if(/(les|des)\s+(2|deux)\s+equipes?\s+marquent|chaque|\bet\b|\+|plus|moins|(2|3|deux|trois) penalt|rate|arret/.test(t))return null;
  const x=r?r.x:/^(une? des (2|deux) equipes? marque un penalt\w*|penalt\w* (marque\w*|dans le match)|une? des (2|deux) equipes? marque un penalt\w* penalt\w* marque\w*)$/.test(t)?'oui':'';
  return x?{k:'pen',x,scored:/marqu/.test(t)}:null;
 }
 if(!r)return null;
 const more=/\d|\+|&|\bet\b|double(?! chance)|triple|\btete\b|\bfois\b|penalt/;
 switch(r.k){
  case 'scorer':case 'assist':case 'dec':case 'head':{const u=r.k==='head'?t.replace(/\btete\b/g,' '):t;return more.test(u)||r.k!=='dec'&&/\bou\b/.test(u)?null:{...r,pl:String(r.pl).replace(/\(?\s*(ou|et)\s+(son\s+)?rempla.*$/i,''),sub}}
  case 'shots':return sub||/\bet\b|&/.test(t)?null:r;
  case '1n2':case 'dc':return more.test(t.replace(/1n2|1x2|3 issues|3 choix/g,' '))||/\bpas\b|sans|buts?\b/.test(t)?null:r;
  case 'btts':return/plus|moins|\+|&|\bet\b|tete|penalt|victoire|\bfois\b|chaque/.test(t)?null:r;
  case 'lead2':return/&\s*\w+\s+(plus|moins)|plus de|moins de|\bet\b/.test(t)?null:r;
  case 'ou':case 'corners':return words(t)?null:r;
 }
 return r;
}
const outcome=(a,b)=>a>b?'1':a<b?'2':'N';
const plMatch=(want,pl)=>{const w=ttoks(want),p=ttoks(pl);return w.length&&p.length&&(w.at(-1)===p.at(-1)||w.every(t=>p.includes(t)))};
const findPl=(s,name)=>{const P=s.sum?.players||[];return P.find(p=>plMatch(name,p.n))||P.find(p=>p.ln&&ttoks(p.ln).length&&ttoks(name).at(-1)===ttoks(p.ln).at(-1))||null};
const NEEDS_SUM=new Set(['assist','dec','shots','corners']);
/* décide si une sélection est gagnée / perdue, le plus tôt possible */
function judge(rule,s){
 if(!rule||(!s.live&&!s.final))return null;
 const F=s.final,t1=s.r1,t2=s.r2,tot=t1+t2;
 switch(rule.k){
  case '1n2':return F&&s.regOk?(outcome(t1,t2)===rule.x?'won':'lost'):null;
  case 'dc':return F&&s.regOk?(rule.x.includes(outcome(t1,t2))?'won':'lost'):null;
  case 'btts':{if(!s.regOk)return null;const both=t1>0&&t2>0;if(both)return rule.x==='oui'?'won':'lost';return F?(rule.x==='oui'?'lost':'won'):null}
  case 'ou':{if(!s.regOk)return null;if(tot>rule.line)return rule.dir==='over'?'won':'lost';if(tot===rule.line)return null;return F?(rule.dir==='over'?'lost':'won'):null}
  case 'cs':{if(!s.regOk)return null;if(t1>rule.a||t2>rule.b)return'lost';return F?(t1===rule.a&&t2===rule.b?'won':'lost'):null}
  case 'htft':{if(!s.htKnown||!s.regOk)return null;if(outcome(s.ht1,s.ht2)!==rule.h)return'lost';return F?(outcome(t1,t2)===rule.f?'won':'lost'):null}
  case 'hcp':{if(!F||!s.regOk)return null;const d=(rule.s===1?t1-t2:t2-t1)+rule.l;return d>0?'won':'lost'}
  /* perdu seulement si le joueur est bien sur la feuille de match et a joué (nom mal écrit, non aligné : à toi de voir) */
  case 'scorer':{if(!s.seqOk)return null;if(s.gl.some(x=>!x.og&&plMatch(rule.pl,x.pl)))return'won';if(!F||rule.sub)return null;const p=findPl(s,rule.pl);return p&&p.on&&s.sumDone&&!p.g?'lost':null}
  case 'tou':{if(!s.regOk)return null;const v=rule.s===1?t1:t2;if(v>rule.line)return rule.dir==='over'?'won':'lost';if(v===rule.line)return null;return F?(rule.dir==='over'?'lost':'won'):null}
  case 'mg':return F&&s.regOk?((rule.s===1?t1-t2:t2-t1)>=rule.n?'won':'lost'):null;
  case 'head':return s.seqOk&&s.gl.some(x=>!x.og&&/header|t[êe]te/i.test(x.t)&&plMatch(rule.pl,x.pl))?'won':null;
  case 'pen':{if(rule.scored&&s.pens&&!s.penG)return null;if(s.pens)return rule.x==='oui'?'won':'lost';return F?(rule.x==='oui'?'lost':'won'):null}
  case 'cardsOver':return s.cards>rule.line?'won':null;
  case 'assist':case 'dec':case 'shots':{
   const p=findPl(s,rule.pl);if(!p||s.et)return null; /* prolongation : la feuille de match la compte, pas le pari */
   const v=rule.k==='assist'?p.a:rule.k==='dec'?p.g+p.a:rule.kind==='sot'?p.sot:p.sh,need=rule.k==='shots'?rule.min:rule.n||1;
   if(v>=need)return'won';return F&&s.sumDone&&p.on&&!rule.sub?'lost':null}
  case 'corners':{const T=s.sum?.teams;if(!T||s.et)return null;const tot=Object.values(T).reduce((a,t)=>a+(t.wonCorners||0),0);if(tot>rule.line)return rule.dir==='over'?'won':'lost';return F&&s.sumDone?(rule.dir==='over'?'lost':'won'):null}
  case 'lead2':{const ml=rule.s===1?s.maxLead1:s.maxLead2,my=rule.s===1?t1:t2;if(s.seqOk&&ml>=2)return'won';if(!F)return null;if(outcome(t1,t2)===String(rule.s))return'won';if(s.seqOk||my<2)return'lost';return null}
 }
 return null;
}
/* ---------- autres sports : NHL, NBA, tennis ----------
   Règle de prudence : on ne valide qu'une fois le match terminé, et seulement si le résultat est le même
   avec et sans prolongation (sauf si le pari précise lequel compte). Dans le doute, null : l'utilisateur tranche. */
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function kindOf(o,b){
 const sp=fold(o.sport),cp=String(o.comp||(b&&b.comp)||'').trim();
 if(!sp||/foot|soccer/.test(sp))return/americain/.test(sp)?'':'foot';
 if(/hockey/.test(sp))return!cp||/\bnhl\b/i.test(cp)?'nhl':'';
 if(/basket/.test(sp))return!cp||/\bnba\b/i.test(cp)?'nba':'';
 if(/tennis/.test(sp)&&!/table/.test(sp))return'tennis';
 return'';
}
const CITY={floride:'florida',caroline:'carolina',philadelphie:'philadelphia',nouvelle:'new',saint:'st',ste:'st',sixers:'76ers',minnesotta:'minnesota',mavs:'mavericks',cavs:'cavaliers',wolves:'timberwolves',californie:'california',dallass:'dallas'};
const USTOP=new Set(['de','du','des','les','le','la','the','las','of','et']);
const ustok=s=>fold(s).replace(/\bl\.?a\.?(?=\s|$)/g,'los angeles').replace(/\bn\.?y\.?(?=\s|$)/g,'new york').replace(/['’.]/g,' ').replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean).map(t=>CITY[t]||t).filter(t=>!USTOP.has(t));
function usSim(name,t){
 const A=ustok(name);if(!A.length)return 0;
 if(t.ab&&A.length===1&&A[0]===fold(t.ab))return 1;
 const T=new Set([...ustok(t.n),...ustok(t.s)]);return A.every(x=>T.has(x))?1:0;
}
/* joueur : tous les mots du nom doivent correspondre, l'initiale aussi si elle est donnée */
const ptok=s=>fold(s).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean);
function personSim(name,full){
 const A=ptok(name),F=ptok(full);if(!A.length||!F.length)return 0;
 const long=A.filter(x=>x.length>1);if(!long.length)return 0;
 if(!long.every(x=>F.includes(x)))return 0;
 const rest=F.filter(x=>!long.includes(x));
 return A.filter(x=>x.length===1).every(i=>rest.some(r=>r[0]===i))?1:0;
}
const sideSim=(k,name,t)=>k==='tennis'?Math.max(personSim(name,t.n),personSim(name,t.s)):usSim(name,t);
/* le match d'une sélection : les deux équipes (ou joueurs) doivent être reconnues, sans ambiguïté */
function findOther(k,event,games,days,ts){
 const tt=splitTeams(event);if(!tt)return null;
 const C=[];
 for(const g of games){if(g.k!==k||(days&&!days.includes(localDay(g.date))))continue;
  const d=sideSim(k,tt[0],g.h)&&sideSim(k,tt[1],g.a),r=sideSim(k,tt[0],g.a)&&sideSim(k,tt[1],g.h);
  if(d&&r)return null;
  if(d||r)C.push({g,swap:!d,sc:1,di:0,k})}
 if(!C.length)return null;
 const ids=new Set(C.map(c=>[c.g.h.id,c.g.a.id].sort().join('|')));if(ids.size>1)return null;
 const st=c=>new Date(c.g.date).getTime(),late=c=>ts&&st(c)+4*36e5<ts?1:0;
 C.sort((a,b)=>late(a)-late(b)||st(a)-st(b));
 return C[0];
}
const REG={nhl:3,nba:4};
function readOther(g,swap){
 const S1=swap?'a':'h',S2=swap?'h':'a',A=g[S1],B=g[S2],bad=/POSTPON|CANCEL|ABANDON|SUSPEND|DELAY|RETIRED|WALKOVER|FORFEIT/i.test(g.sn);
 const s={g,k:g.k,swap,live:g.st==='in',final:g.st==='post'&&g.done&&!bad,bad,pre:g.st==='pre',t1:A,t2:B,n1:A.s||A.n,n2:B.s||B.n,s1:A.sc,s2:B.sc,r1:A.sc,r2:B.sc,regOk:true};
 const l1=A.ls||[],l2=B.ls||[];
 if(g.k==='tennis'){
  s.g1=l1.reduce((a,b)=>a+b,0);s.g2=l2.reduce((a,b)=>a+b,0);
  s.w=A.w&&!B.w?1:B.w&&!A.w?2:0;
  if(s.final&&(!s.w||!l1.length||l1.length!==l2.length||(s.w===1?A.sc<=B.sc:B.sc<=A.sc)))s.final=false;
 }else{
  const n=REG[g.k],sum=(l,m)=>l.slice(0,m).reduce((a,b)=>a+b,0);
  if(l1.length>=n&&l2.length>=n&&sum(l1,99)===A.sc&&sum(l2,99)===B.sc){s.r1=sum(l1,n);s.r2=sum(l2,n)}
  else s.regOk=false;
  s.ot=(g.per||0)>n;if(s.ot&&s.r1!==s.r2)s.regOk=false;
 }
 return s;
}
/* « + de 2,5 », « plus de 2,5 », « 25+ points », « au moins 3 » → { dir, line } et le texte restant */
function lineOf(t){
 let m=t.match(/(plus|moins|\+|-)\s*(?:de\s+|d['’]\s*)(\d+(?:[.,]\d+)?)|\b(over|under)\s*(\d+(?:[.,]\d+)?)/);
 if(m){const d=m[1]||m[3];return{dir:/plus|\+|over/.test(d)?'over':'under',line:num(m[2]||m[4]),rest:t.replace(m[0],' ')}}
 m=t.match(/au moins\s+(\d+|un|une|deux|trois)\b|\b(\d+)\s*\+(?!\s*de)|\b(\d+)\s+(?:(?:buts?|points?|passes?|rebonds?|tirs?|paniers?|jeux|sets?)\s+(?:cadres?\s+|decisives?\s+|a 3 points\s+)?)?ou\s+(?:plus|\+)/);
 if(m){const v=m[1]||m[2]||m[3],n={un:1,une:1,deux:2,trois:3}[v]||+v;const w=m[0].replace(/\d+|\bou\b|plus|\+|au moins\s+(une?|deux|trois)?/g,' ');return{dir:'over',line:n-.5,rest:t.split(m[0]).join(' '+w+' ')}}
 return null;
}
const FILL=new Set('victoire vainqueur victorieux gagnant gagne gagner remporte remporter resultat du de des d la le les l un une match rencontre partie duel face total totaux nombre buts but buteur marque marquer marqueur inscrit inscrire points point joueur joueurs dans avec a au en pour sur jeux jeu sets set passeur passe passes decisif decisive decisives decisives rebonds rebond tirs tir cadres cadre paniers panier trois equipe handicap prolongation prolongations incluse incluses inclus compris comprises hors tab temps reglementaire t reg regl issues 2 3 1n2 1x2 score exact double chance ou plus moins performance performances realise realisera'.split(' '));
/* de qui parle le pari ? 1 / 2 : une équipe ou un joueur de tennis ; {pl} : un joueur ; 0 : personne ; -1 : incompris */
function whoIs(text,s){
 const raw=fold(text).replace(/[()«»":,/]/g,' ').replace(/\b[dl]['’]/g,' ').split(/\s+/).filter(Boolean),L=raw.filter(w=>!FILL.has(w.replace(/[.]/g,'')));
 if(!L.length)return 0;
 const u=[...new Set(L)].join(' '),a=sideSim(s.k,u,s.t1),b=sideSim(s.k,u,s.t2);
 if(a&&b)return-1;if(a)return 1;if(b)return 2;
 return/\d/.test(u)||s.k==='tennis'?-1:{pl:u};
}
function findPlayer(s,name){
 const P=(s.sum&&s.sum.players)||[];let M=P.filter(p=>personSim(name,p.n));
 if(!M.length){const w=ptok(name),ln=w.at(-1);if(!ln||ln.length<4||w.length>3)return null;
  M=P.filter(p=>{const f=ptok(p.n);return f.at(-1)===ln&&w.length>1&&f[0][0]===w[0][0]})}
 /* « Connor » : le nom de famille passe avant le prénom */
 if(M.length>1){const ln=ptok(name).at(-1),k=M.filter(p=>ptok(p.n).at(-1)===ln);if(k.length)M=k}
 return M.length===1?M[0]:null;
}
const both=(s,mode,f)=>{if(mode==='all')return f(1);if(!s.regOk)return null;const a=f(0);if(mode==='reg'||!s.ot)return a;return a===f(1)?a:null};
const ouRes=(v,l)=>v===l.line?null:(v>l.line)===(l.dir==='over')?'won':'lost';
const PLAYER_MK=new Set(['scorer','assist','decisive','shots']);
const PART=/tiers|periode|mi-?temps|quart|1er|1ere|premier|dernier|\b\d\s*e(?:me)?\b|set [1-5]\b|jeu decisif|tie-?break|ecart|marge|pair\b|course|race|powerplay|power play|superiorite|inferiorite|methode|remplacant|double-double|triple-double|serie|qualif|tournoi|saison|champion/;
function judgeOther(o,s){
 if(!s||!s.final||o.mz==='rempl')return null;
 const mk=o.market||'',mo=mk&&mk!=='custom'&&mk!=='other'?'':String(o.mo||''),pick=String(o.pick||''),all=fold(mo+' '+pick).replace(/\u2212/g,'-').replace(/\s+/g,' ').trim();
 if(PART.test(all))return null;
 const mode=/hors prolong|temps r[e]g|t\.?\s?reg|60 min/.test(all)?'reg':/prolong|\bt\.?a\.?b\b/.test(all)?'all':'';
 const P1=i=>i?s.s1:s.r1,P2=i=>i?s.s2:s.r2;
 const clean=all.replace(/\([^)]*\)/g,' ').replace(/(\d)([.,])(\d)/g,'$1.$3');
 const L=o.mx&&o.my&&/^(plus|moins)$/i.test(o.mx)?{dir:/plus/i.test(o.mx)?'over':'under',line:num(o.my),rest:clean.replace(/(plus|moins)\s+(de\s+)?\d+(\.\d+)?/,' ')}:lineOf(clean);
 const combined=t=>/\bet\b|&|\bou\b(?!\s+(plus|moins|\+))/.test(t);
 /* --- tennis --- */
 if(s.k==='tennis'){
  if(combined(clean))return null;
  if(L){
   const unit=/jeu/.test(clean)?'g':/\bsets?\b/.test(clean)?'s':'';if(!unit)return null;
   const w=whoIs(L.rest,s);if(w===-1||typeof w==='object')return null;
   const a=unit==='g'?s.g1:s.s1,b=unit==='g'?s.g2:s.s2;return ouRes(w===1?a:w===2?b:a+b,L);
  }
  const h=hcpOf(o,clean);
  if(h){const unit=/jeu/.test(clean)?'g':/\bsets?\b/.test(clean)?'s':'';const w=whoIs(h.who,s);if(!unit||(w!==1&&w!==2))return null;
   const d=(unit==='g'?s.g1-s.g2:s.s1-s.s2)*(w===1?1:-1)+h.l;return d>0?'won':'lost'}
  const x=clean.match(/\b([0-3])\s*[-:–]\s*([0-3])\b/);
  if(x&&(mk==='cs'||/set|score/.test(clean))){let a=+x[1],b=+x[2];if(Math.max(a,b)<2||a===b)return null;
   const w=whoIs(clean.replace(x[0],' '),s);if(w===-1||typeof w==='object')return null;
   if(w){const hi=Math.max(a,b),lo=Math.min(a,b);if(w===2){a=lo;b=hi}else{a=hi;b=lo}}else if(mk!=='cs')return null;
   return s.s1===a&&s.s2===b?'won':'lost'}
  if(/\d/.test(clean.replace(/1n2|1x2|2 issues/g,'')))return null;
  if(/\bsets?\b|\bjeux?\b|\bpas\b|sans/.test(clean))return null;
  const w=o.mx==='1'?1:o.mx==='2'?2:whoIs(clean,s);return w===1||w===2?(w===s.w?'won':'lost'):null;
 }
 /* --- joueurs (NHL, NBA) --- */
 const pl=name=>findPlayer(s,name),bs=s.sum&&s.sum.done;
 /* « 1 point ou + chacun : J. Hughes + Meier » */
 if(/chacun/.test(all)){
  const re=/(\d+)\s*(point|but|passe|rebond)\w*(?:\s+decisives?)?\s+ou\s+(?:plus|\+)(?:\s+chacun)?/,m=all.match(re);if(!bs||!m)return null;
  const names=fold(pick).replace(/\([^)]*\)/g,' ').replace(new RegExp(re.source,'g'),' ').replace(/chacun|:/g,' ').split(/\s*(?:\+|,|&|\bet\b)\s*/).map(x=>x.trim()).filter(Boolean),P=names.map(pl);
  if(P.length<2||P.some(p=>!p||p.dnp)||new Set(P).size<P.length)return null;
  const u=m[2],val=(p,i)=>s.k==='nba'?(u==='point'?p.pts:u==='passe'?p.ast:u==='rebond'?p.reb:NaN):u==='point'?(i?p.g+p.a:p.gr+p.ar):u==='but'?(i?p.g:p.gr):u==='passe'?(i?p.a:p.ar):NaN;
  if(P.some(p=>Number.isNaN(val(p,1))))return null;
  return both({...s,regOk:s.regOk||!s.ot},s.k==='nba'?'all':mode,i=>P.every(p=>val(p,i)>=+m[1])?'won':'lost');
 }
 if(s.k==='nhl'&&(PLAYER_MK.has(mk)||/buteur|passeur|decisif|\bmarque|\binscri|\bdouble\b|\btriple\b/.test(clean)&&!/double chance/.test(clean)&&!/equipe|chaque|les deux|les 2/.test(clean))){
  if(!bs||combined(clean.replace(/but ou passe|buteur ou passeur/,'')))return null;
  if(mk==='shots'){const p=pl(o.my||''),n=num(o.mz);if(!p||!(n>0))return null;const hi=/cadr/i.test(o.mx||'')?p.s:p.s+p.sm;return p.s>=n?'won':hi<n?'lost':null}
  if(/\d/.test((L?L.rest:clean).replace(/76ers/g,'')))return null; /* un nombre qu'on n'a pas su lire : on ne devine pas */
  const M=/double|triple/.test(clean)?(/triple/.test(clean)?3:2):L?(L.dir==='over'?Math.ceil(L.line):0):1;if(!M)return null;
  const nm=(o.my&&!/^\d/.test(o.my)?o.my:(()=>{const w=whoIs((L?L.rest:clean).replace(/\b(double|triple)\b/g,' '),s);return typeof w==='object'?w.pl:''})());
  const p=nm&&pl(nm);if(!p)return null;
  const kd=mk==='assist'||(!mk||mk==='custom'||mk==='other')&&/passeur/.test(clean)&&!/buteur/.test(clean)?'a':mk==='decisive'||/decisif|buteur ou passeur|but ou passe/.test(clean)?'p':'g';
  if(mk==='scorer'||mk==='assist'||mk==='decisive'||kd==='a'||kd==='p'||/buteur|but|marque|inscri|double|triple/.test(clean)){
   const v=i=>kd==='a'?(i?p.a:p.ar):kd==='p'?(i?p.g+p.a:p.gr+p.ar):(i?p.g:p.gr);
   return both({...s,regOk:s.regOk||!s.ot},mode,i=>v(i)>=M?'won':'lost')}
  return null;
 }
 if(mk==='head'||mk==='corners'||mk==='cards'||mk==='pen'||mk==='htft')return null;
 /* --- plus / moins --- */
 if(L){
  const w=whoIs(L.rest.replace(/\+/g,' ').replace(/\bet\b/g,' '),s);if(w===-1)return null;
  if(typeof w==='object'){
   if(!bs)return null;const p=pl(w.pl);if(!p)return null;
   if(s.k==='nhl')return/point/.test(clean)&&!/tir|but|passe/.test(clean)?both({...s,regOk:s.regOk||!s.ot},mode,i=>ouRes(i?p.g+p.a:p.gr+p.ar,L)):/tirs? cadre/.test(clean)?ouRes(p.s,L):null;
   if(p.dnp||mode==='reg')return null;
   const has=re=>re.test(clean),pt=has(/point|\bpts\b/),rb=has(/rebond/),as=has(/passe/),tr=has(/3 ?points|3pts|trois points|a 3 pts/),ot=has(/contre|interception|perte|lancer|double/);
   if(ot)return null;
   if(tr)return rb||as?null:ouRes(p.t3,L);
   if(has(/performance/)&&!(pt||rb||as))return null;
   if(!(pt||rb||as))return null;
   return ouRes((pt?p.pts:0)+(rb?p.reb:0)+(as?p.ast:0),L);
  }
  if(combined(L.rest))return null;
  if(s.k==='nhl'){if(/tir|point|passe|penalit/.test(clean)||!(mk==='ou'||/but/.test(clean)))return null}
  else if(/rebond|passe|3 ?points|3pts|panier|faute/.test(clean)||!(mk==='ou'||/point|\bpts\b/.test(clean)))return null;
  return both(s,mode,i=>ouRes(w===1?P1(i):w===2?P2(i):P1(i)+P2(i),L));
 }
 if(mk==='btts'||/(deux|2) equipes? marquent/.test(clean)){if(s.k!=='nhl')return null;const x=fold(o.mx||(/\bnon\b/.test(clean)?'non':/\boui\b/.test(clean)?'oui':''));if(!x)return null;return both(s,mode,i=>(P1(i)>0&&P2(i)>0)===(x==='oui')?'won':'lost')}
 const h=hcpOf(o,clean);
 if(h){const w=whoIs(h.who,s);if(w!==1&&w!==2||/set|jeu/.test(clean))return null;return both(s,mode,i=>(w===1?P1(i)-P2(i):P2(i)-P1(i))+h.l>0?'won':'lost')}
 if(mk==='cs'){const m=String(o.my||pick).match(/(\d+)\s*[-–:]\s*(\d+)/);return m?both(s,mode,i=>P1(i)===+m[1]&&P2(i)===+m[2]?'won':'lost'):null}
 const res=i=>P1(i)>P2(i)?'1':P1(i)<P2(i)?'2':'N';
 if(mk==='dc'||/double chance/.test(clean)||/\bou (match )?nul\b|\bnul ou\b/.test(clean)){
  let x=o.mx;if(!x){const q=clean.replace(/double chance/,'').split(/\bou\b/);if(q.length!==2)return null;const c=q.map(t=>/nul/.test(t)?'N':String(whoIs(t,s)));if(c.some(t=>!/^[12N]$/.test(t)))return null;x=c.join('')}
  return s.regOk?(x.includes(res(0))?'won':'lost'):null}
 if(/^(match )?nul$/.test(clean.replace(/resultat|1n2/g,'').trim())||o.mx==='N')return s.regOk?(res(0)==='N'?'won':'lost'):null;
 if(combined(clean)||/\bpas\b|sans|\bnon\b/.test(clean)||/\d/.test(clean.replace(/1n2|1x2|[23] issues|76ers/g,'')))return null;
 if(mk&&!['1n2','custom','other'].includes(mk))return null;
 const w=mk==='1n2'&&/^[12]$/.test(o.mx||'')?+o.mx:whoIs(clean,s);if(w!==1&&w!==2)return null;
 const md=mode||(/\b2 issues\b/.test(all)?'all':/1n2|1x2|3 issues/.test(all)?'reg':'');
 return both(s,md,i=>res(i)===String(w)?'won':'lost');
}
/* handicap en demi-point uniquement (pas de remboursement possible) */
function hcpOf(o,clean){
 if(o.market==='hcp'&&o.my&&o.mz){const l=num(String(o.mz).replace('+',''));return Math.abs(l%1)===.5?{who:o.my,l}:null}
 const m=clean.match(/(^|\s)([+-])\s?(\d+\.5)(?!\d)/);return m?{who:clean.replace(m[0],' '),l:(m[2]==='-'?-1:1)*+m[3]}:null;
}
/* faut-il la feuille de match (statistiques des joueurs) ? */
const needsSheet=(o,k)=>k==='foot'?false:k!=='tennis'&&(PLAYER_MK.has(o.market)||!o.market||o.market==='custom'||o.market==='other');

/* ---------- façade commune : appli et serveur ---------- */
const findMatch=(it,games,days)=>it.k==='foot'?findGame(it.event,games,days):findOther(it.k,it.event,games,days,it.b.ts);
const readMatch=(m)=>m.g.k&&m.g.k!=='foot'?readOther(m.g,m.swap):readGame(m.g,m.swap);
const sheetFor=(it,s)=>{if(!(s.live||s.final))return false;const o=it.l||it.b;if(it.k==='foot'){const r=legRule(o,it.event);return!!r&&(NEEDS_SUM.has(r.k)||r.k==='scorer'&&s.final)}return s.final&&needsSheet(o,it.k)};
const verdict=(it,s)=>{const o=it.l||it.b;return it.k==='foot'?judge(legRule(o,it.event),s):judgeOther(o,s)};
/* l'utilisateur a remis ce pari « en cours » après une validation automatique : on ne le contredit pas */
const reverted=(b,l)=>(b.hist||[]).some(h=>h.auto&&(l?h.auto.includes(l.id):h.auto.includes('*')));
/* paris simples en cours et sélections en attente */
function openItems(bets,today){
 const out=[],lim=addDays(today,-10);
 for(const b of bets){
  if(!b.date||b.date<lim)continue;
  if(isCombo(b)){for(const l of b.legs)if(l.st==='wait'||l.st==='live')out.push({b,l,key:b.id+':'+l.id,event:l.event,dt:l.dt,k:kindOf(l,b)})}
  else if(b.status==='pending'&&b.type!=='Système')out.push({b,l:null,key:b.id,event:b.event,dt:'',k:kindOf(b,b)});
 }
 return out;
}
const trackable=its=>its.filter(x=>x.k&&splitTeams(x.event));
const daysFor=(x,today)=>{if(x.dt)return[x.dt.slice(0,10)];const d=[];for(let i=0;i<4;i++){const k=addDays(x.b.date,i);if(k<=addDays(today,1))d.push(k)}return d};
/* jours à demander à la source : la NHL et la NBA rangent les matchs de la nuit à la date américaine */
function sourceDays(its,today){
 const R={};
 for(const it of its)for(const d of daysFor(it,today)){(R[it.k]=R[it.k]||new Set()).add(d);if(it.k==='nhl'||it.k==='nba')R[it.k].add(addDays(d,-1))}
 for(const k in R)R[k]=[...R[k]].sort().slice(-12).map(d=>d.replace(/-/g,''));
 return R;
}
const scoreTxt=s=>`${s.n1} ${s.s1}–${s.s2} ${s.n2}`;
/* applique des verdicts [{it,res,s}] à un pari : renvoie { nb, notes } ou null */
function settleBet(b,ds){
 const nb=JSON.parse(JSON.stringify(b)),notes=[],ids=[];
 for(const d of ds){
  const at=`(${scoreTxt(d.s)}${d.s.final?'':', '+d.s.g.clk})`;
  if(d.it.l){const l=nb.legs.find(x=>x.id===d.it.l.id);if(!l||!(l.st==='wait'||l.st==='live'))continue;l.st=d.res;ids.push(l.id);notes.push(`${l.event} ${d.res==='won'?'gagnée':'perdue'} ${at}`)}
  else{if(nb.status!=='pending')continue;nb.status=d.res;ids.push('*');notes.push(`${d.res==='won'?'Gagné':'Perdu'} ${at}`)}
 }
 if(!notes.length)return null;
 normalize(nb);logChanges(b,nb);
 nb.hist=[...(nb.hist||[]),{t:Date.now(),x:'Suivi automatique : '+notes.join(' · '),auto:ids}].slice(-60);
 return{nb,notes};
}
/* ---------- textes des notifications ---------- */
const gain=b=>b.freebet?(b.status==='won'?b.stake*(b.odds-1):0):b.status==='won'?b.stake*(b.odds-1):b.status==='lost'?-b.stake:0;
const signed=n=>(n>0?'+':'')+eur(n);
const legName=l=>[l.pick,l.event].filter(Boolean).join(' · ');
/* pari qui vient d'être validé → { key, kind, title, body, amount } ou null */
function noticeFor(nb,ds){
 const combo=isCombo(nb),g=+gain(nb).toFixed(2),sc=ds.length?scoreTxt(ds[ds.length-1].s):'';
 if(nb.status==='won'||nb.status==='lost'){
  const w=nb.status==='won',base={key:nb.id+':'+nb.status,kind:nb.status,amount:g};
  if(!combo)return{...base,title:!w&&nb.freebet?'Freebet perdu':`${w?'Gagné':'Perdu'}, ${signed(g)}`,body:[nb.pick,sc].filter(Boolean).join(' · ')};
  const c=comboCalc(nb),title=!w&&nb.freebet?'Combiné freebet perdu':`Combiné ${w?'gagné':'perdu'}, ${signed(g)}`;
  if(w)return{...base,title,body:`${c.won} sélection${c.won>1?'s':''} sur ${c.n} gagnée${c.won>1?'s':''}`+(c.voided?`, ${c.voided} remboursée${c.voided>1?'s':''}`:'')};
  const L=nb.legs.filter(l=>l.st==='lost');return{...base,title,body:legName(L[0])+(L.length>1?` et ${L.length-1} autre${L.length>2?'s':''}`:'')};
 }
 if(combo&&nb.status==='pending'){
  const r=nb.legs.filter(l=>l.st==='wait'||l.st==='live');
  if(r.length===1&&nb.legs.length>1&&ds.some(d=>d.res==='won')){const win=nb.freebet?nb.stake*(nb.odds-1):nb.stake*nb.odds;return{key:nb.id+':last',kind:'last',amount:null,title:'Plus qu’une sélection',body:`${legName(r[0])} · ${eur(win)} à gagner`}}
 }
 return null;
}
const lateNotice=(b,L)=>({key:'late:'+b.id,kind:'late',amount:null,title:isCombo(b)?'Combiné à régler':'Pari à régler',body:`${legName(L[0].l||b)} · match terminé, confirme le résultat`+(L.length>1?` (${L.length} sélections)`:'')});
/* plusieurs notifications en attente : une seule, avec le bilan */
function digest(L,night){
 const n=k=>L.filter(x=>x.kind===k).length,w=n('won'),l=n('lost'),r=n('late'),z=n('last'),p=(c,a,b)=>c?`${c} ${c>1?b:a}`:'';
 const head=[p(w,'gagné','gagnés'),p(l,'perdu','perdus')].filter(Boolean).join(', ')||[p(r,'pari à régler','paris à régler')].filter(Boolean).join('')||'du nouveau sur tes combinés';
 const sum=L.reduce((a,x)=>a+(+x.amount||0),0),body=[w+l?`Bilan ${signed(+sum.toFixed(2))}`:'',w+l&&r?p(r,'pari à régler','paris à régler'):'',z?p(z,'combiné à une sélection près','combinés à une sélection près'):''].filter(Boolean).join(' · ');
 return{title:(night?'Cette nuit : ':'Tes paris : ')+head,body};
}
/* pari oublié : match terminé (ou date largement passée) et toujours en attente */
function overdue(it,s,now,today){
 if(s){if(s.live||s.pre)return'';if(s.bad)return'Match reporté ou arrêté';return s.final||(s.g.st==='post')?'Terminé · '+scoreTxt(s):''}
 if(it.dt&&it.dt.length>10)return now-new Date(it.dt).getTime()>4*36e5?'Score introuvable':'';
 const d=(it.dt||it.b.date||'').slice(0,10);return d&&addDays(d,1)<today?'Score introuvable':'';
}
return{STL,LEG_ST,LEG_CLS,legVoid,isCombo,comboCalc,normalize,logChanges,tnorm,ttoks,nameSim,splitTeams,localDay,addDays,findGame,readGame,legRule,judge,kindOf,findOther,readOther,judgeOther,findMatch,readMatch,sheetFor,verdict,reverted,openItems,trackable,daysFor,sourceDays,scoreTxt,settleBet,noticeFor,lateNotice,digest,overdue,setTz,dayOf};
});
