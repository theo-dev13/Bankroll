/* Mizlio : interprétation du texte d'un ticket (sans DOM, testable dans Node). Ne devine jamais une valeur absente. */
(function(root){'use strict';
const pNum=v=>{const s=String(v??'').replace(/\s/g,'').replace(/[^\d,.-]/g,'');if(!s)return 0;const t=/,\d{1,2}$/.test(s)?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');const n=parseFloat(t);return isFinite(n)?n:0};
const MK_RULES=[[/buteur et (?:son )?passeur/i,'duo'],[/joueur d[ée]cisif|buteur ou passeur/i,'decisive'],[/(2|deux) [ée]quipes? marquent/i,'btts'],[/double chance/i,'dc'],[/r[ée]sultat|vainqueur du match|\b1\s*n\s*2\b/i,'1n2'],[/buteur/i,'scorer'],[/passeur/i,'assist'],[/corner/i,'corners'],[/carton/i,'cards'],[/handicap/i,'hcp'],[/score exact/i,'cs'],[/mi-?\s?temps\s*\/\s*fin|mi-temps.*fin de match/i,'htft'],[/p[ée]nalty/i,'pen'],[/de la t[êe]te/i,'head'],[/tirs/i,'shots'],[/(plus|moins).*(buts?)|nombre de buts|total de buts|nombre total/i,'ou']];
const SPLIT_EV=ev=>{const p=String(ev||'').split(/\s+(?:[–—-]|vs\.?|contre)\s+/i);return p.length>=2?[p[0].trim(),p.slice(1).join(' - ').trim()]:['',''];};
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function mapMarket(txt,pick,ev){
 const t=String(txt||'').trim(),pk=String(pick||'').trim(),all=t+' '+pk,o={market:'',mx:'',my:'',mz:'',mo:''};
 let k='';for(const[re,key]of MK_RULES)if(re.test(t)){k=key;break}
 if(!k)for(const[re,key]of MK_RULES)if(re.test(pk)&&key!=='1n2'){k=key;break}
 if(!k)return t?{...o,market:'other',mo:t}:o;
 // « les deux équipes marquent… de la tête, en 1re mi-temps » : pas le pari simple « les deux équipes marquent »
 if(k==='btts'&&/t[êe]te|mi-?\s?temps|p[ée]nalt|chaque|\bet\b|2 fois|buts? ou/i.test(t))return{...o,market:'other',mo:t};
 // duo buteur + passeur : une seule sélection, deux joueurs ; « 2 fois ou plus » : pas un simple buteur (pas de règlement automatique)
 if(k==='duo'){const pl=pk.split(/\s+et\s+|\s*&\s*/).map(x=>x.replace(/\s*\((?:b|p)\)\s*$/i,'').trim()).filter(Boolean);return{...o,market:'other',mo:t,my:pk,pls:pl}}
 if(k==='scorer'&&/\b(?:[2-9]|deux|trois) (?:fois|buts?)|\b[2-9]\s*\+|doubl[ée]|tripl[ée]|hat.?trick/i.test(t))return{...o,market:'other',mo:t,my:pk,pls:pk?[pk]:[]};
 o.market=k;const[h,a]=SPLIT_EV(ev),P=fold(pk.replace(/^.*:\s*/,''));
 if(/rempla[cç]ant/i.test(t))o.mz='rempl';
 if(k==='btts'){const m=all.match(/\b(oui|non)\b/i);if(m)o.mx=m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()}
 if(k==='1n2'){if(/^(match )?nul$/.test(P))o.mx='N';else if(h&&P===fold(h))o.mx='1';else if(a&&P===fold(a))o.mx='2'}
 if(k==='dc'){const s=P.split(/\s+ou\s+/);if(s.length===2){const w=x=>x==='nul'||x==='match nul'?'N':h&&x===fold(h)?'1':a&&x===fold(a)?'2':'';const z=[w(s[0]),w(s[1])].sort((x,y)=>'1N2'.indexOf(x)-'1N2'.indexOf(y)).join('');if(['1N','12','N2'].includes(z))o.mx=z}}
 if(['scorer','assist','head','decisive'].includes(k))o.my=pk;
 if(k==='shots')o.my=pk.replace(/\s*\d+\+?.*$/,'');
 if(k==='ou'||k==='corners'||k==='cards'){const m=all.match(/(plus|moins|\+(?=\s*de\b)|-(?=\s*de\b))\s*(?:de\s*)?[^0-9]*?(\d+[,.]\d)/i);if(m){o.mx=/^(plus|\+)/i.test(m[1])?'Plus':'Moins';o.my=m[2].replace('.',',')}}
 if(k==='cs'){const m=all.match(/(\d+)\s*[-:]\s*(\d+)/);if(m)o.my=m[1]+'-'+m[2]}
 if(k==='pen'){const m=all.match(/\b(oui|non)\b/i);if(m)o.mx=m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()}
 return o;
}
const LEG_WORD=[[/^(gagn[ée]e?|valid[ée]e?|won)$/i,'won'],[/^(perdue?|lost)$/i,'lost'],[/^rembours[ée]e?s?$/i,'void'],[/^annul[ée]e?s?$/i,'cancel'],[/^(en cours|en direct|live)$/i,'live'],[/^(en attente|à venir|a venir|non commenc[ée])$/i,'wait']];
const TK_WORD=[[/gagn[ée]/i,'won'],[/perdu/i,'lost'],[/rembours/i,'void'],[/cash ?out/i,'cashout'],[/en cours|en attente/i,'pending']];
const MOIS={janv:1,jan:1,fevr:2,fev:2,feb:2,mars:3,mar:3,avr:4,apr:4,mai:5,may:5,juin:6,jun:6,juil:7,jul:7,aout:8,aug:8,sept:9,sep:9,oct:10,nov:11,dec:12};
const lev1=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++e>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return e+(a.length-i)+(b.length-j)<=1};
const fuzzyMonth=w=>{if(/^(sam|dim|lun|mar|mer|jeu|ven)$/.test(w))return 0;for(const k of['janv','fevr','mars','avr','mai','juin','juil','aout','sept','oct','nov','dec'])if(k.length>=3&&lev1(w.slice(0,k.length),k))return MOIS[k];return 0};
function parseWhen(l,needTime=true){
 const t=l.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const hm=t.match(/(\d{1,2})\s*[h:]\s*(\d{2})(?!\s*[,.]\d)/);if(needTime&&!hm)return null;
 const now=new Date();let y=now.getFullYear(),mo=0,d=0,m;
 if((m=t.match(/(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?/))&&+m[2]<=12&&+m[1]<=31){d=+m[1];mo=+m[2];if(m[3])y=+(m[3].length===2?'20'+m[3]:m[3])}
 else if((m=t.match(/(\d{1,2})\s*(janv|jan|fevr|fev|feb|mars|mar|avr|apr|mai|may|juin|jun|juil|jul|aout|aug|sept|sep|oct|nov|dec)[a-z]*\.?(?:\s+(\d{4}))?/))){d=+m[1];mo=MOIS[m[2]];if(m[3])y=+m[3]}
 else if((m=t.match(/(\d{1,2})\s+([a-z]{3,5})\.?(?:\s+(\d{4}))?/))&&fuzzyMonth(m[2])){d=+m[1];mo=fuzzyMonth(m[2]);if(m[3])y=+m[3]}
 else if(/aujourd|ce soir/.test(t)){d=now.getDate();mo=now.getMonth()+1}
 else if(/demain/.test(t)){const x=new Date(now);x.setDate(x.getDate()+1);d=x.getDate();mo=x.getMonth()+1;y=x.getFullYear()}
 else if(/hier/.test(t)){const x=new Date(now);x.setDate(x.getDate()-1);d=x.getDate();mo=x.getMonth()+1;y=x.getFullYear()}
 else return null;
 if(!m||!m[3]){if(mo&&mo<now.getMonth()+1-6)y++;if(mo>now.getMonth()+1+6)y--}
 if(!d||!mo||d>31)return null;const okT=hm&&+hm[1]<24&&+hm[2]<60;
 return`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`+(okT?`T${hm[1].padStart(2,'0')}:${hm[2]}`:'');
}
const COMPS=[['Ligue 1','Football'],['Ligue 2','Football'],['Premier League','Football'],['Championship','Football'],['LaLiga','Football'],['Liga','Football'],['Serie A','Football'],['Serie B','Football'],['Bundesliga','Football'],['2. Bundesliga','Football'],['Ligue des Champions','Football'],['Champions League','Football'],['Ligue Europa','Football'],['Europa League','Football'],['Conference League','Football'],['Coupe de France','Football'],['FA Cup','Football'],['Coupe du Roi','Football'],['Coupe d\'Italie','Football'],['Eredivisie','Football'],['Liga Portugal','Football'],['Super Lig','Football'],['Süper Lig','Football'],['Jupiler Pro League','Football'],['MLS','Football'],['Coupe du Monde','Football'],['Euro','Football'],['Ligue des Nations','Football'],['Saudi Pro League','Football'],['NBA','Basket'],['Euroleague','Basket'],['Betclic Élite','Basket'],['Pro A','Basket'],['ATP','Tennis'],['WTA','Tennis'],['Roland-Garros','Tennis'],['Wimbledon','Tennis'],['Open d\'Australie','Tennis'],['US Open','Tennis'],['Top 14','Rugby'],['Pro D2','Rugby'],['Six Nations','Rugby'],['NHL','Hockey'],['NFL','Football américain'],['UFC','MMA'],['Formule 1','Formule 1']];
const SPORT_WORDS=[[/\b(football|foot)\b/i,'Football'],[/\btennis\b/i,'Tennis'],[/\b(basket|basketball)\b/i,'Basket'],[/\brugby\b/i,'Rugby'],[/\bhockey\b/i,'Hockey']];
const FOOT=/\bbuts?\b|[ée]quipes? marquent|double chance|buteur|passeur|corner|carton|p[ée]nalty|t\.\s*r[ée]g|qualification/i;
function compOf(t,extra=[]){const f=fold(t.replace(/^(football|foot|tennis|basket|rugby|hockey)\s*[·•\-–|,:]\s*/i,''));if(!f||f.length>40)return null;
 for(const c of extra)if(fold(c)===f)return{comp:c,sport:''};
 for(const[c,s]of COMPS){const fc=fold(c);if(f===fc||f.startsWith(fc+' ')&&f.length<fc.length+14)return{comp:t.replace(/^(football|foot|tennis|basket|rugby|hockey)\s*[·•\-–|,:]\s*/i,'').trim(),sport:s}}
 return null}
function fillMissing(T,need){const L=T.legs;if(T.type!=='Combiné'||!(T.total>1))return;if(need&&T.declN!==L.length)return;const miss=L.filter(l=>!(l.odds>1));if(miss.length!==1||L.length<2)return;const p=L.filter(l=>l.odds>1).reduce((a,l)=>a*l.odds,1),v=+(T.total/p).toFixed(2);if(v>1.005&&v<100){miss[0].odds=v;miss[0].inf=1;miss[0].q.odds='warn';T.notes.push(`Cote illisible pour « ${miss[0].event||'une sélection'} » : ${String(v).replace('.',',')} déduite de la cote totale, à vérifier.`)}}
/* bookmakers : détection par mots propres à chaque appli, puis profil d'analyse dédié */
const BOOK_DEF=[['Betclic',/betclic/i,/multiboost|t\.\s*r[ée]g\b|super ?cote boost/i],['Winamax',/winamax/i,null],['Unibet',/unibet/i,null],['Parions Sport',/parions ?sport|\bfdj\b/i,null],['ZEbet',/zebet/i,null],['PMU',/\bpmu\b/i,null],['Bwin',/\bbwin\b/i,null],['PokerStars',/pokerstars/i,null],['Vbet',/\bvbet\b/i,null],['NetBet',/netbet/i,null],['Feelingbet',/feelingbet/i,null],['Genybet',/genybet/i,null]];
function detectBook(all,hint){let best=null,bs=0,sure=false;
 for(const[id,strong,weak]of BOOK_DEF){const n=(all.match(new RegExp(strong.source,'gi'))||[]).length,w=weak?(all.match(new RegExp(weak.source,'gi'))||[]).length:0,s=n*3+w;if(s>bs){bs=s;best=id;sure=n>0}}
 if(!best&&hint&&BOOK_DEF.some(b=>b[0]===hint))return{id:hint,sure:false};
 return best?{id:best,sure}:null}
const FREE=/free ?bet|pari gratuit|paris? offerts?|mise offerte|\bbonus\b/i,BOOST=/cote boost[ée]e|super ?cote|super ?boost|profit ?boost|\bboost[ée]?\b|cote am[ée]lior[ée]e/i;
const PROFILES={
 generic:{id:'générique',free:FREE,boost:BOOST,layout:''},
 // Betclic : « choix  cote » puis « marché (T.Rég) » puis le match ; Multiboost sur les gains
 Betclic:{id:'Betclic',free:/free ?bet|pari gratuit|\bbonus\b/i,boost:/cote boost[ée]e|super ?cote|\bboost[ée]?\b/i,layout:'B'},
 // Winamax : compétition, match, date, marché, choix, puis « Cote x,xx » sur sa propre ligne
 Winamax:{id:'Winamax',free:/free ?bet|pari gratuit|paris? offerts?/i,boost:/cote boost[ée]e|\bboost[ée]?\b|super ?cote/i,layout:'A'},
 // Unibet : « Marché : choix » sur une ligne, cote précédée de @, « Mise totale »
 Unibet:{id:'Unibet',free:/free ?bet|pari gratuit|\bbonus\b/i,boost:/super ?boost|profit ?boost|cote boost[ée]e|\bboost[ée]?\b/i,layout:'A'}};
/* lignes de montants : étiquettes (mise, gains, cote totale) et valeurs, sur la même ligne ou la suivante */
const MONEY_LBL=[['stake',/\b(?:mise(?:\s+totale|\s+freebet)?|montant\s+mis[ée]?|enjeu)\b/gi],['total',/\bcotes?\s+(?:totale|finale|combin[ée]e|globale)\b/gi],['gain',/\b(?:gains?\s+(?:potentiels?|possibles?|estim[ée]s?|max(?:imum)?)|gagn[ée]s?\s+possibles?|paiement\s+potentiel|retour\s+potentiel|gains?|paiement|retour)\b/gi]];
const AMT=/(\d{1,6}(?:[\s\u202f]\d{3})*[,.]\d{1,2})\s*(?:€|eur\b|e\b)?|(\d{1,6})\s*(?:€|eur\b)/i,ODDV=/(\d{1,4}[,.]\d{2})(?:\s*(?:→|->|➜|>)?\s*(\d{1,4}[,.]\d{2}))?/;
const amtList=l=>[...l.matchAll(/(\d{1,6}(?:[\s\u202f]\d{3})*[,.]\d{2})|(\d{1,6})\s*€/g)].map(x=>pNum(x[1]||x[2]));
function moneyLine(l){
 const L=[];for(const[k,re]of MONEY_LBL)for(const m of l.matchAll(re))L.push({k,i:m.index,e:m.index+m[0].length});
 if(!L.length)return null;L.sort((a,b)=>a.i-b.i);const U=L.filter((x,i)=>!L.some((y,j)=>j!==i&&y.i<=x.i&&y.e>=x.e&&(y.e-y.i)>(x.e-x.i)));
 if(U[0].i>2||/^\p{L}[^]*\s[-–]\s\p{L}/u.test(l)&&!/€/.test(l))return null;
 const set=[];U.forEach((x,i)=>{const seg=l.slice(x.e,U[i+1]?.i??l.length);if(x.k==='total'){const m=seg.match(ODDV);if(m)set.push([m[2]?'total2':'total',m[2]?[pNum(m[1]),pNum(m[2])]:pNum(m[1]),seg])}else{const m=seg.match(AMT);if(m)set.push([x.k,pNum(m[1]||m[2]),seg])}});
 if(!set.length){const rest=U.reduce((a,x,i)=>a+l.slice(x.e,U[i+1]?.i??l.length),'').replace(/[\s:.·•|-]/g,'');return rest.length<4?{pend:U.map(x=>x.k)}:null}
 return{set,free:/free ?bet|gratuit/i.test(l)};
}
function setMoney(T,k,v,cf,seg){const q=cf>=80?'ok':'warn';
 if(k==='stake'){if(v>0&&!T.stake){T.stake=v;T.cf.stake=q}}
 else if(k==='gain'){if(v>0)T.gains.push({v,cf,boost:/boost/i.test(seg)})}
 else if(k==='total'){if(v>1&&!T.total){T.total=v;T.cf.total=q}}
 else if(k==='total2'){T.totalOld=v[0];T.total=v[1];T.boost=true;T.cf.total=q}}
/* nom d'équipe coupé sur deux lignes à côté du score ou de l'heure (« Arsenal 3-2 » entre « Manchester » et « United ») : recollé d'après la position */
function joinTeams(R){const ok=r=>r&&/^[\p{L}][\p{L}.'’ -]{1,24}$/u.test(r.t),near=(a,b)=>Math.abs(a.y-b.y)<2.2*Math.max(a.h,b.h);
 for(let i=1;i<R.length-1;i++){const r=R[i],a=R[i-1],b=R[i+1];if(!(r.x1>0)||!ok(a)||!ok(b)||!near(a,r)||!near(b,r))continue;
  const mid='(\\d{1,2}\\s*[-–]\\s*\\d{1,2}|\\d{1,2}:\\d{2})';let m;
  if((m=r.t.match(new RegExp('^(.*\\p{L})\\s+'+mid+'$','u')))&&a.x0>=r.x1&&b.x0>=r.x1)R.splice(i-1,3,{...r,t:`${m[1]} ${m[2]} ${a.t} ${b.t}`});
  else if((m=r.t.match(new RegExp('^'+mid+'\\s+(\\p{L}.*)$','u')))&&a.x1<=r.x0&&b.x1<=r.x0)R.splice(i-1,3,{...r,t:`${a.t} ${b.t} ${m[1]} ${m[2]}`})}
 return R}
function parseTicket(src,opt={}){
 const rows=joinTeams((typeof src==='string'?src.split(/\r?\n/).map(t=>({t,cf:100})):src).map(r=>({cf:r.cf??100,y:r.y,h:r.h,x0:r.x0,x1:r.x1,t:String(r.t||'').replace(/[|«»“”"]/g,' ').replace(/(\d)\s*,\s+(\d{2})\b/g,'$1,$2').replace(/\s[_;~]+(?=\s)/g,'').replace(/^[^\p{L}\d(+]{1,3}\s+/u,'').replace(/(\d)\/(\d{2})(?=\s*€)/g,'$1,$2').replace(/^([+-])\s*de\s*(\d)/i,'$1 de $2').replace(/^[@®©Œ°*•·]\s*/,'').replace(/\s+[x×✕X]$/,'').replace(/\(\s*t(?:ps|emps)?\.?\s*r[ée]g\w*\.?\s*\)/gi,'(t. rég)').replace(/\s+(?:(?!\((?:[BP]|\d{1,2})\))[([{]\S{0,2}[\])}]|[@©®])$/u,'').replace(/\blat[êe]te\b/i,'la tête').replace(/\bfois\s?ou\s?\+/i,'fois ou +').replace(/\s+/g,' ').trim()})).filter(r=>r.t));
 const all=rows.map(r=>r.t).join('\n');
 const T={book:'',type:'',declN:0,status:'',stake:0,total:0,gains:[],free:false,boost:false,placed:'',legs:[],notes:[],cf:{}};
 const PAR=all.match(/\bparier\s+(\d{1,5}(?:[,.]\d{2})?)\s*€/i);
 const draftSig=[/^coupon\b/im,/\bsolde\b/i,/^parier\b/im,/^(?:\+?\s?\d+\s?€\s*){2,}$/m].filter(re=>re.test(all)).length+((all.match(/^\d(?:\s+\d){2}$/gm)||[]).length>=2?1:0)+(/^parier\b/im.test(all)?1:0)+(PAR?2:0);
 T.kind=/pr[êe]t\s*[àa]\s*vibrer/i.test(all)?'share':draftSig>=2&&!/plac[ée]\s+le\b/i.test(all)?'draft':'';
 const bk=detectBook(all,opt.book);const P=PROFILES[bk?.id]||PROFILES.generic;T.parser=P.id;
 if(bk){T.book=bk.id;T.cf.book=bk.sure?'ok':'warn'}
 if(/bet ?builder|cr[ée]ateur de paris|pari sur mesure|mybet|same ?game|combi ?match/i.test(all))T.type='Bet Builder';
 if(P.free.test(all))T.free=true;
 // brouillon : une offre de boost affichée n'est pas une cote boostée (seuls l'indication explicite ou l'ancienne cote barrée comptent)
 if(P.boost.test(all)&&T.kind!=='draft')T.boost=true;
 const ODD=/(?:^|\s|@|x|×)(\d{1,4}[,.]\d{2})(?!\s*€)(?:\s*[^\p{L}\d\s€]{1,3})?\s*$/u, ODD2=/(?:^|\s)(\d{1,3}[,.]\d{2})(?:\s*(?:→|->|➜|⟶|>)\s*|\s+)(\d{1,3}[,.]\d{2})(?:\s*[^\p{L}\d\s€]{1,3})?\s*$/u;
 const EV=/^[^\p{L}\d]{0,3}\s*(\p{L}[^]*?\S)\s+(?:[-–—]|vs\.?|contre)\s+(\p{L}[^]*?)$/u;
 const NOISE=/gouvernement|joueurs-info|parieur|quitter le jeu|appel non|^simple\s+combin[ée]|syst[èe]me$|assurance|^parier$|^valider|^cash ?out$|^ticket\b|n°\s*\d|^mes paris|^historique|^en cours\s+termin|^termin[ée]s?$|^partager|^voir (le|les|plus)|^rejouer|^r[ée]utiliser|^\d+ s[ée]lections?$|^d[ée]tails?$|^\d{1,2}:\d{2}\b.{0,14}$|^\d{1,3}\s*%$|^r[ée]f[ée]rence|^id\b|^(betclic|winamax|unibet|parions ?sport|zebet|pmu|bwin|pokerstars|vbet|netbet)(\s*(sport|paris|\.fr|fr))?$|^(paris sportifs|mon compte|accueil|live|promos?)$|pr[êe]t\s*[àa]\s*vibrer|^coupon\b|\bsolde\b|^parier\b|^annuler ce pari|^((en ?cours|gagn[ée]s|perdus|termin[ée]s|tous|rembours[ée]s|[àa] venir)\s*){2,}$|boostez|profitez|^offre\b|supersub|plafond|limit[ée]e? [àa] \d|mise max|^gains? encaiss|^en cours\s*\(\d+\)|^cote(?:\s+\S{1,2})?$|compl[ée]ter mon pari|annuler ce pari/i,LIVE_SC=/^\p{Lu}\.\s?\p{Lu}[\p{L}'’ -]*\s\d{1,3}(?:\+\d+)?\s*(?:['’"°+!*]|$|\p{Lu}\.|\(P\))/u;
 const junk=l=>{const letters=(l.match(/\p{L}/gu)||[]).length;return(letters<2||letters/l.length<.4||/^[A-Z\s]{1,4}$/.test(l))&&!ODD.test(l)&&!/^\(?t\.?\s*r/i.test(l)&&!/^[+-] de \d/i.test(l)};
 const isMk=t=>/\(\s*t\.?\s*r|\bt\.\s*r[ée]g/i.test(t)||!/:\s*\S|\d[,.]\d/.test(t)&&/^(r[ée]sultat|vainqueur|qualification|march[ée]|nombre|total|double chance|les? (2|deux) [ée]quipes? marquent|buteur|passeur|joueur (?:d[ée]cisif|passeur|buteur|\+)|handicap|score exact|mi-temps|corners?|cartons?|tirs|p[ée]nalty|but de la t[êe]te|l['’][ée]quipe)/i.test(t);
 const tok=[];let pend=null,live=0,placedRef=0;const amt=l=>{const m=[...l.matchAll(/(\d[\d\s]*[,.]\d{2})\s*€|€\s*(\d[\d\s]*[,.]\d{2})|(\d+)\s*€/g)];return m.map(x=>pNum(x[1]||x[2]||x[3]))};
 for(const r of rows){const l=r.t,cf=r.cf;let m;
  const ref=/^r[ée]f\b/i.test(l),lr=ref?l.replace(/^.*?(?=\d{1,2}\/\d{1,2}\/\d{4})/,''):l;
  if(m=lr.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})\s*(?:[àa]\s*)?(\d{1,2})\s*[:h]\s*(\d{2})$/)){if(!T.placed&&+m[2]<=12&&+m[1]<=31&&+m[4]<24){T.placed=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}T${m[4].padStart(2,'0')}:${m[5]}`;T.cf.placed=cf>=80?'ok':'warn';placedRef=ref}continue}
  // pied de carte à moitié caché : le jour est sûr, l'heure non ; on garde le jour
  if(!T.placed&&(T.stake||T.gains.length)&&(m=l.match(/(?:^|\s)(\d{2})\/(\d{2})\/(20\d{2})[^\p{L}]{0,10}$/u))&&+m[2]<=12&&+m[1]<=31){T.placed=`${m[3]}-${m[2]}-${m[1]}`;T.cf.placed='warn';continue}
  if(PAR&&T.kind==='draft'&&l.replace(/[^\d,.]/g,'')===PAR[1]&&!/\p{L}{2}/u.test(l))continue;
  if(T.kind!=='draft'&&tok.some(k=>k.t==='O')&&(T.stake||T.gains.length)&&/^(?:pari\s+)?(simple|combin[ée])(?=[\s(]|$)/i.test(l)){T.notes.push('Le début d’un autre ticket apparaît en bas de la capture : il est ignoré.');break}
  if(pend){const v=amtList(l);if(v.length&&l.replace(/[\d\s\u202f,.€]|eur|\be\b/gi,'').length<4){for(const x of v){const k=pend.shift();if(k)setMoney(T,k,x,cf,l)}if(!pend.length)pend=null;continue}}
  // « avec MULTIBOOST 86,27 € » sous les gains barrés : c'est le gain réel
  if(T.gains.length&&(m=l.match(/^avec\b[^\d€]{0,24}(\d[\d\s]*[,.]\d{2})\s*€?\s*$/i))&&pNum(m[1])>=Math.max(...T.gains.map(g=>g.v))){T.gains.push({v:pNum(m[1]),cf,boost:true});continue}
  // rangée de petites horloges sous « Combiné (7) », lue comme une suite de O
  if(!tok.length&&T.declN&&/^[O0QDCGe©®@()\s\d.]{3,}$/.test(l)&&/[O0QDC]{3}/.test(l)&&!/\d[,.]\d{2}/.test(l))continue;
  const lab=moneyLine(l);if(lab){if(lab.pend){pend=(pend||[]).concat(lab.pend);continue}pend=null;lab.set.forEach(([k,v,ln])=>setMoney(T,k,v,cf,ln));if(lab.free)T.free=true;continue}
  if(m=l.match(/plac[ée]\s+le\s+(.*)$/i)){const w=parseWhen(m[1],false);if(w){T.placed=w;T.cf.placed=cf>=80?'ok':'warn'}continue}
  if(m=l.match(/^(?:pari\s+)?(simple|combin[ée]|bet ?builder|cr[ée]ateur de paris)(?=[\s(]|$)\s*(?:\(?\s*(\d+)\s*\)?)?(.*)$/i)){if(!/\s(combin|syst)/i.test(l.replace(/^pari\s+/i,''))&&m[3].length<30){const k=m[1].toLowerCase();
    // en-tête du ticket : ce qui précède (menus, décor, fin du ticket du dessus) n'en fait pas partie
    if(!tok.some(x=>x.t==='O'||x.t==='E'||x.t==='C'||x.t==='D')){tok.length=0;if(placedRef){T.placed='';T.cf.placed='';placedRef=0}}
    T.type=T.type||(/simple/.test(k)?'Simple':/combin/.test(k)?'Combiné':'Bet Builder');if(m[2])T.declN=+m[2];const s=TK_WORD.find(([re])=>re.test(m[3]));if(s)T.status=s[1];if(/free ?bet/i.test(m[3]))T.free=true;if(/boost/i.test(m[3]))T.boost=true;continue}}
  if(/^combin[ée]\s*\(\d+\)/i.test(l)&&/simple|syst/i.test(l)){T.declN=+l.match(/combin[ée]\s*\((\d+)\)/i)[1];continue}
  if(m=l.match(/^cotes?\s+(totale|finale|combin[ée]e|globale|du (?:ticket|combin[ée]|pari))\b[^\d]*(\d{1,4}[,.]\d{2})(?:\s*(?:→|->|➜|>)?\s*(\d{1,4}[,.]\d{2}))?\s*$/i)){if(m[3]){T.total=pNum(m[3]);T.totalOld=pNum(m[2]);T.boost=true}else T.total=pNum(m[2]);T.cf.total=cf>=80?'ok':'warn';continue}
  if(m=l.match(/^cotes?(?:\s+boost[ée]e)?\s*:?\s*(\d{1,4}[,.]\d{2})(?:\s*(?:→|->|➜|>)?\s*(\d{1,4}[,.]\d{2}))?\s*$/i)){if(m[2]){tok.push({t:'O',v:pNum(m[2]),old:pNum(m[1]),rest:'',cf});T.boost=true}else if((T.type==='Bet Builder'||P.layout==='B')&&!T.total){T.total=pNum(m[1]);T.cf.total=cf>=80?'ok':'warn'}else tok.push({t:'O',v:pNum(m[1]),rest:'',cf,bare:1});continue}
  if(/^(cote boost[ée]e|super ?boost|super ?cote(?: boost[ée]e)?|profit ?boost|free ?bet|pari gratuit|paris? offerts?|bonus|boost)$/i.test(l)){if(FREE.test(l))T.free=true;else T.boost=true;continue}
  if((m=l.match(/^(gagn[ée]e?|perdue?|rembours[ée]e?|cash\s*-?\s*out\s+(?:effectu[ée]|r[ée]alis[ée])|encaiss[ée])(?![\p{L}])[^\d]*(\d[\d\s]*[,.]\d{2})?\s*(?:€|eur)?\s*$/iu))&&tok.length===0||(m=l.match(/^(cash\s*-?\s*out\s+(?:effectu[ée]|r[ée]alis[ée])|encaiss[ée])(?![\p{L}])[^\d]*(\d[\d\s]*[,.]\d{2})?/iu))){const w=fold(m[1]);T.status=/gagn/.test(w)?'won':/perdu/.test(w)?'lost':/rembours/.test(w)?'void':'cashout';T.cf.status=cf>=80?'ok':'warn';if(m[2]){const v=pNum(m[2]);if(T.status==='cashout'){T.cash=v;T.cf.cash=T.cf.status}else if(T.status==='won')T.gains.push({v,cf,won:1})}continue}
  if(m=l.match(/^cash\s*-?\s*out\b[^\d]*(\d[\d\s]*[,.]\d{2})\s*(?:€|eur)?\s*$/i)){T.cashOffer=pNum(m[1]);continue}
  if(/^[\W_]*t\.?\s*r[ée]?\w{0,2}[\W_]*$/i.test(l)){const p=tok.at(-1);if(p&&(p.t==='X'||p.t==='O'&&p.rest))p.mk=1;continue}
  const st=LEG_WORD.find(([re])=>re.test(l));if(st){tok.push({t:'S',v:st[1],cf});continue}
  const cp=compOf(l,opt.comps||[]);if(cp){tok.push({t:'C',v:cp.comp,sport:cp.sport,cf});continue}
  let rest=l,stTail='';const se=rest.match(/\s+(gagn[ée]e?|perdue?|rembours[ée]e?|annul[ée]e?)$/i);if(se&&!ODD.test(rest)){stTail=LEG_WORD.find(([re])=>re.test(se[1]))?.[1]||'';rest=rest.slice(0,se.index)}
  const w=parseWhen(rest);
  if(w){const o2=rest.match(ODD2),o=rest.match(ODD),dpart=o2?rest.slice(0,o2.index):o?rest.slice(0,o.index):rest;
   if(dpart.replace(/[\d\s:h\/.,-]/gi,'').length<16||/^(lun|mar|mer|jeu|ven|sam|dim|auj|dem|hier|ce soir|\d)/i.test(dpart)){const cx=compOf(dpart.replace(/\b\d{1,2}[\/.]\d{1,2}(?:[\/.]\d{2,4})?|\b\d{1,2}\s*[h:]\s*\d{2}\b|\b(?:lun|mar|mer|jeu|ven|sam|dim)\w*\.?|\b\d{1,2}\s+\p{L}{3,9}\.?(?:\s+\d{4})?|aujourd'?hui|demain|hier|ce soir|\bà\b/giu,' ').replace(/[·•|,–-]/g,' ').replace(/\s+/g,' ').trim(),opt.comps||[]);if(cx)tok.push({t:'C',v:cx.comp,sport:cx.sport,cf});tok.push({t:'D',v:w,cf});if(o2){tok.push({t:'O',v:pNum(o2[2]),old:pNum(o2[1]),rest:'',cf});T.boost=true}else if(o)tok.push({t:'O',v:pNum(o[1]),rest:'',cf});if(stTail)tok.push({t:'S',v:stTail,cf});continue}}
  if(/^\W*\d{1,3}\s*['’!°"]?\s*[-.·•]?\s*MT\s*\d\b/i.test(rest)){live=1;continue}
  if(live){live=0;if((m=rest.match(/^\W{0,2}(\p{Lu}[\p{L}.'’ -]*?\p{L})\s+\S{1,4}\s+(\p{Lu}[\p{L}.'’ -]*\p{L})\W{0,3}$/u))&&!ODD.test(rest)){tok.push({t:'E',v:`${m[1].trim()} – ${m[2].trim()}`,cf});continue}}
  // virgule perdue (« 750 ») : gardée à part, retenue seulement si la cote totale la confirme
  if((m=l.match(/^(?:\S\s+)?(\d{3,4})$/))&&tok.length){tok.push({t:'N',v:+m[1]/100,cf});continue}
  if(NOISE.test(rest)||LIVE_SC.test(rest)||junk(rest)||/^[a-z]{1,2}\.?$/.test(rest))continue;
  if((m=rest.match(/^[^\p{L}\d]{0,3}\s*(\p{L}.*?)\s+(\d{1,2}|[O0]{1,2})\s*[-–—:]\s*(\d{1,2}|[O0]{1,2})\s+(\p{L}.*?)$/u))&&!ODD.test(rest)){const n=v=>parseInt(v.replace(/O/g,'0'),10);tok.push({t:'E',v:`${m[1].trim()} – ${m[4].trim()}`,sc:n(m[2])+'-'+n(m[3]),cf});continue}
  if((m=rest.match(EV))&&!ODD.test(rest)&&!FOOT.test(rest)){tok.push({t:'E',v:`${m[1].trim()} – ${m[2].trim()}`,cf});continue}
  // libellé de marché écrit sur deux lignes
  if(/^\p{Ll}/u.test(rest)&&!ODD.test(rest)&&tok.at(-1)?.t==='O'&&!tok.at(-1).rest&&tok.at(-2)?.t==='X'){tok.at(-2).v+=' '+rest;continue}
  {const p=tok.at(-1),k=p&&(p.t==='X'?'v':p.t==='O'&&p.rest?'rest':'');if(k&&/^\p{Ll}/u.test(rest)&&!ODD.test(rest)&&isMk(p[k])&&!/\(t\. rég\)$/i.test(p[k])){p[k]+=' '+rest;continue}}
  const o2=rest.match(ODD2);if(o2){tok.push({t:'O',v:pNum(o2[2]),old:pNum(o2[1]),rest:rest.slice(0,o2.index).trim(),cf});T.boost=true;if(stTail)tok.push({t:'S',v:stTail,cf});continue}
  const o=rest.match(ODD);if(o){let rs=rest.slice(0,o.index).replace(/\b(cote|@)\s*:?\s*$/i,'').trim();const pv=tok.at(-1);if((rs.match(/\p{L}/gu)||[]).length<2||rs.length<=2&&pv?.t==='X'&&!isMk(pv.v))rs='';tok.push({t:'O',v:pNum(o[1]),rest:rs,cf});if(stTail)tok.push({t:'S',v:stTail,cf});continue}
  tok.push({t:'X',v:rest,cf});if(stTail)tok.push({t:'S',v:stTail,cf});
 }
 const build=after=>{
  const legs=[];let cur=null,pc=null;
  const blank=()=>({event:'',ecf:0,comp:'',sport:'',tx:[],odds:0,old:0,ocf:0,dt:'',st:'wait',score:''});
  const push=()=>{if(cur&&(cur.odds||cur.event||cur.tx.length))legs.push(cur);cur=null};
  for(const k of tok){
   if(k.t==='C'){if(after&&cur&&!cur.comp){cur.comp=k.v;cur.sport=k.sport}else if(!after&&cur&&cur.event&&!cur.comp&&!cur.odds){cur.comp=k.v;cur.sport=k.sport}else pc=k;continue}
   if(k.t==='S'){const x=cur||legs.at(-1);if(x)x.st=k.v;else if(!T.status)T.status={won:'won',lost:'lost',void:'void',cancel:'void',live:'pending',wait:'pending'}[k.v];continue}
   if(k.t==='D'){const x=after?(cur&&!cur.event?cur:legs.at(-1)||cur):cur;if(x&&!x.dt)x.dt=k.v;else if(!x){cur=blank();cur.dt=k.v}continue}
   if(k.t==='E'){
    if(after){if(cur&&!cur.event&&(cur.odds||cur.tx.length)){cur.event=k.v;cur.ecf=k.cf;cur.score=k.sc||'';push()}else{const p=legs.at(-1);if(!cur&&p&&!p.event){p.event=k.v;p.ecf=k.cf}else{push();cur=blank();cur.event=k.v;cur.ecf=k.cf}}}
    else{push();cur=blank();cur.event=k.v;cur.ecf=k.cf;cur.score=k.sc||'';if(pc){cur.comp=pc.v;cur.sport=pc.sport;pc=null}}
    continue}
   if(k.t==='N'){if(cur&&!cur.odds)cur.raw=k.v;continue}
   if(!cur){cur=blank();if(pc&&!after){cur.comp=pc.v;cur.sport=pc.sport;pc=null}}
   if(k.t==='O'){if(cur.odds){push();cur=blank()}cur.odds=k.v;cur.old=k.old||0;cur.ocf=k.cf;if(k.rest)cur.tx.push({v:k.rest,cf:k.cf,pk:1,mk:k.mk});continue}
   cur.tx.push({v:k.v,cf:k.cf,mk:k.mk});
  }
  push();return legs;
 };
 const A=build(false),B=build(true),sc=L=>L.filter(x=>x.odds>1&&x.event).length;
 const ts=tok.map(k=>k.t),iE=ts.lastIndexOf('E'),iO=ts.lastIndexOf('O'),fE=ts.indexOf('E'),fO=ts.indexOf('O');
 T.layout=T.kind==='share'?'B':T.kind==='draft'?'A':sc(B)>sc(A)?'B':sc(A)>sc(B)?'A':P.layout&&(sc(A)>0||fO<0)?P.layout:(iE>iO&&fO>=0&&fO<fE)?'B':'A';
 let L=(T.layout==='B'?B:A);
 // une cote seule sans texte = cote totale
 L=L.filter(x=>{if(!x.event&&!x.tx.length){if(x.odds>1&&!T.total){T.total=x.odds;T.cf.total='warn'}return false}return true});
 if(opt.zones)applyZones(T,opt.zones);
 {const r=L.filter(x=>!x.odds&&x.raw>1),p=L.reduce((a,x)=>a*(x.odds||x.raw||0),1);if(r.length&&T.total>1&&Math.abs(p-T.total)<=.006+T.total*.002)r.forEach(x=>{x.odds=x.raw;x.ocf=90})}
 if(!T.stake&&PAR&&T.kind==='draft'){T.stake=pNum(PAR[1]);T.cf.stake='ok'}
 const out=[];
 for(const x of L){
  const tx=x.tx.filter(t=>t.v&&!/^[\W_]*t\.?\s*r[ée]?\w{0,2}[\W_]*$/i.test(t.v)).flatMap(t=>{const m=t.v.match(/^(.{3,45}?)\s*:\s*(\S.*)$/);return m&&(MK_RULES.some(([re])=>re.test(m[1]))||isMk(m[1]))?[{v:m[2],cf:t.cf},{v:m[1],cf:t.cf,mk:1}]:[t]});
  // plusieurs couples « choix / marché » sans cote : sélections d'un Bet Builder
  const pairs=[];let p=null;
  for(const t of tx){if(t.mk||isMk(t.v)){if(p&&!p.mk){p.mk=t}else{pairs.push({pk:null,mk:t});p=null;continue}pairs.push(p);p=null}else{if(p)pairs.push(p);p={pk:t,mk:null}}}
  if(p)pairs.push(p);
  const plain=tx.filter(t=>!t.mk&&!isMk(t.v));
  const pkT=tx.find(t=>t.pk&&!t.mk&&!isMk(t.v)&&!/^(cotes?|@)\b|\d[,.]\d{2}/i.test(t.v)),oth=tx.filter(t=>t!==pkT);
  const grp=(T.type==='Bet Builder'||!x.odds)&&pairs.filter(q=>q.mk).length>1?pairs
   :pkT?[{pk:pkT,mk:oth.find(t=>t.mk||isMk(t.v))||oth[0]||null}]
   :[{pk:plain[0]||null,mk:pairs.find(q=>q.mk)?.mk||(plain.length>1?plain[1]:null)}];
  grp.forEach((g,i)=>{
   let pick=(g.pk?.v||'').replace(/\s*\(\s*t\.?\s*r[ée]?\w{0,2}\.?\s*\)\s*$/i,'').trim();let mkText=(g.mk?.v||'').replace(/\s*\(\s*t\.?\s*r[ée]?\w{0,2}\.?\s*\)/gi,'').replace(/\s+/g,' ').trim();
   // libellé fixe chez Betclic, écrit sur deux lignes que la lecture mélange
   if(/^but marque sur penalt/.test(fold(pick))&&/2 equipes? marque/.test(fold(mkText)))[pick,mkText]=[mkText,pick];
   if(/penalt/i.test(fold(mkText))&&/\b2\s*equipes?\s+marque/i.test(fold(pick)))pick='Une des 2 équipes marque un pénalty';
   const mk=mapMarket(mkText,pick,x.event);
   let sport=x.sport,scf='ok';if(!sport){const sw=SPORT_WORDS.find(([re])=>re.test(all));if(sw)sport=sw[1];else if(FOOT.test(mkText+' '+pick+' '+all)){sport='Football';scf='warn'}else if(/jeux|sets?\b|tie-?break/i.test(mkText)){sport='Tennis';scf='warn'}else if(/points|quart[- ]temps/i.test(mkText)){sport='Basket';scf='warn'}else scf='miss'}
   const q=c=>c>=80?'ok':'warn';
   const tm=SPLIT_EV(x.event).filter(Boolean),pl=mk.pls?mk.pls:['scorer','assist','head','decisive','shots'].includes(mk.market)&&mk.my?[mk.my]:/tennis/i.test(sport)?tm:[];delete mk.pls;
   out.push({event:x.event,teams:/tennis/i.test(sport)?[]:tm,players:pl,comp:x.comp,sport,pick,mkText,...mk,odds:i===0||grp.length===1?x.odds:0,old:x.old,dt:x.dt,st:x.st,score:T.kind==='share'?'':x.score,
    q:{event:x.event?q(x.ecf):'miss',pick:pick?q(g.pk.cf):mkText&&/oui|non|plus|moins/i.test(mkText)?'warn':'miss',odds:x.odds>1?(x.odds>1000?'warn':q(x.ocf)):T.type==='Bet Builder'?'':'miss',sport:scf,comp:x.comp?'ok':'',dt:x.dt?'ok':'',market:mk.market&&mk.market!=='other'?'ok':mkText?'warn':''}});
  });
 }
 T.legs=out.filter(l=>l.odds<1000);
 if(T.legs.length===1&&!(T.legs[0].odds>1)&&T.total>1&&T.type!=='Bet Builder'&&T.type!=='Combiné'){T.legs[0].odds=T.total;T.legs[0].q.odds=T.cf.total||'warn'}
 // aucune cote et pas de Bet Builder : ce n'est pas un ticket lisible, on ne garde rien d'inventé
 if(T.type!=='Bet Builder'&&!T.legs.some(l=>l.odds>1)&&!(T.total>1&&(T.stake||T.gains.length)&&T.legs.some(l=>l.pick||l.event))){T.notTicket=T.legs.length>0||!T.stake&&!(T.total>1);T.legs=[]}
 if(T.type==='Bet Builder'&&!(T.total>1)){const wo=T.legs.filter(l=>l.odds>1);if(wo.length===1&&wo[0]===T.legs.at(-1)){T.total=wo[0].odds;T.cf.total=wo[0].q.odds||'warn';wo[0].odds=0;wo[0].q.odds=''}}
 if(T.type==='Bet Builder'){const f=T.legs[0]||{};T.legs.forEach((l,i)=>{if(!i)return;if(!l.event&&f.event){l.event=f.event;l.q.event='warn'}if(fold(l.event)===fold(f.event)){if(!l.comp&&f.comp){l.comp=f.comp;l.q.comp='ok'}if(f.sport&&l.q.sport!=='ok'){l.sport=f.sport;l.q.sport=f.q.sport}if(!l.dt&&f.dt){l.dt=f.dt;l.q.dt='ok'}}if(l.odds===f.odds&&f.odds)l.odds=0})}
 if(!T.type)T.type=T.legs.length>1?'Combiné':'Simple';
 if(T.type==='Combiné'&&T.legs.length>1&&T.legs[0].event&&T.legs.every(l=>fold(l.event)===fold(T.legs[0].event))){T.type='Bet Builder';T.notes.push('Toutes les sélections portent sur le même match : ticket classé en Bet Builder (la cote globale ne se calcule pas en multipliant).')}
 if(T.type==='Simple'&&T.legs.length>1)T.type='Combiné';
 const fixCents=(k)=>{const v=T[k],o=k==='stake'?T.gain:T.stake;if(!(v>=100&&Number.isInteger(v)&&o>0&&T.total>1))return;const ex=k==='stake'?o/T.total:o*T.total,ok=x=>Math.abs(x-ex)/ex<.012;
  if(ok(v/100)&&!ok(v)){T[k]=v/100;T.cf[k]='warn';T.notes.push(`${k==='stake'?'Mise':'Gain'} lu « ${v} € » sans virgule : ${String((v/100).toFixed(2)).replace('.',',')} € retenu car cohérent avec la cote, à vérifier.`)}};
 // gains : le plus élevé (multiboost compris), le plus bas si plusieurs pour le gain standard
 const gs=T.gains.map(g=>g.v).filter(v=>v>0);T.gain=gs.length?Math.max(...gs):0;if(T.gain)T.cf.gain=T.gains.find(g=>g.v===T.gain).cf>=80?'ok':'warn';
 fixCents('stake');fixCents('gain');
 const base=gs.length>1?Math.min(...gs):0;if(T.gains.some(g=>g.boost&&g.v>0)&&base&&T.gain>base*1.005)T.boost=true;
 fillMissing(T,1);const prod=T.legs.reduce((a,l)=>a*(l.odds>1?l.odds:1),1);T.prod=prod;
 if(!T.total&&T.legs.length===1&&T.legs[0].odds>1){T.total=T.legs[0].odds;T.cf.total=T.legs[0].q.odds}
 if(T.total>1&&T.type==='Combiné'&&T.legs.length>1&&T.legs.every(l=>l.odds>1)&&Math.abs(T.total-prod)/prod>.015){T.cf.total='warn';T.notes.push(`La cote totale lue (${String(T.total).replace('.',',')}) ne correspond pas au produit des cotes (${prod.toFixed(2).replace('.',',')}) : vérifie les cotes ou une cote boostée.`)}
 if(T.stake>0&&T.total>1&&T.gain>0){const exp=T.free?T.stake*(T.total-1):T.stake*T.total;const r=T.gain/exp;
  const prodOk=T.type==='Combiné'&&T.legs.length>1&&T.legs.every(l=>l.odds>1)&&Math.abs(T.stake*prod-T.gain)/T.gain<.012;
  if(r>1.015&&prodOk){T.cf.total='warn';T.notes.push('Le gain correspond au produit des cotes des sélections : la cote totale lue est peut-être erronée, vérifie-la sur la capture.')}
  else if(r>1.015){T.boost=true;T.cf.gain=T.cf.gain||'ok';T.boostOdds=+(T.free?T.gain/T.stake+1:T.gain/T.stake).toFixed(3);T.notes.push(`Gain affiché supérieur à mise × cote : cote boostée (cote effective ${String(T.boostOdds).replace('.',',')}).`)}
  else if(r<.985&&!T.free&&Math.abs(T.gain-T.stake*(T.total-1))/T.gain<.015){T.free=true;T.notes.push('Le gain ne comprend pas la mise : ticket en freebet.')}
  else if(r<.985){T.cf.gain='warn';T.notes.push('Le gain affiché ne correspond pas à mise × cote : vérifie la mise, la cote et le gain.')}}
 if(T.declN&&T.declN>T.legs.length&&T.type!=='Simple')T.notes.push(`${T.declN} sélections annoncées, ${T.legs.length} lue${T.legs.length>1?'s':''} : ajoute une autre capture ou complète à la main.`);
 if(!T.status){const ls=T.legs.map(l=>l.st);T.status=T.legs.length===1&&['won','lost','void'].includes(ls[0])?ls[0]:''}
 T.cf.book=T.book?T.cf.book:'miss';T.cf.stake=T.stake?T.cf.stake:'miss';T.cf.total=T.total>1?T.cf.total||'ok':'miss';T.cf.gain=T.gain?T.cf.gain||'ok':'miss';T.cf.placed=T.placed?T.cf.placed:'';T.cf.status=T.status?T.cf.status||'ok':'';
 // cote lue seulement dans la pastille : confirmée si mise × cote = gain affiché, ou si elle égale le produit des cotes d'un combiné
 if(T.zoneOnly&&(T.stake>0&&T.gain>0&&!T.free&&Math.abs(T.stake*T.total-T.gain)<=.011||T.type==='Combiné'&&T.legs.length>1&&T.legs.every(l=>l.odds>1)&&Math.abs(prod-T.total)<=.006)){T.cf.total='ok';T.notes=T.notes.filter(n=>n!==T.zoneOnly)}
 cohere(T);
 T.state=T.kind||T.status||'pending';
 if(T.kind==='draft')T.notes.unshift('Coupon non validé (écran avant « Parier ») : ce ticket n’est peut-être pas placé. Enregistre-le seulement s’il l’a été.');
 if(T.kind==='share')T.notes.unshift('Carte partagée : enregistre-la seulement si ce ticket est le tien. Les gains indiqués sont potentiels.');
 if(T.cashOffer&&T.status!=='cashout')T.notes.push(`Cash out proposé : ${String(T.cashOffer.toFixed(2)).replace('.',',')} € (le ticket reste en cours).`);
 return T;
}
/* cohérence mathématique : deux lectures indépendantes qui se recoupent (produit des cotes = cote totale, mise × cote = gain)
   confirment les valeurs lues. Rien n'est modifié, seul le degré de certitude change ; une cote déduite ou boostée n'est jamais confirmée ainsi. */
function cohere(T){const L=T.legs,s=T.stake,t=T.total,g=T.gain;if(!(t>1)||T.zoneAlt||T.boost)return T;
 const money=s>0&&g>0&&Math.abs((T.free?s*(t-1):s*t)-g)<=.011+g*.001;
 const prod=L.reduce((a,l)=>a*(l.odds>1?l.odds:1),1);
 const legsOk=L.length&&L.every(l=>l.odds>1&&!l.inf)&&(T.type==='Combiné'&&L.length>1&&Math.abs(prod-t)<=.006+t*.002||L.length===1&&Math.abs(L[0].odds-t)<.006);
 if(legsOk){L.forEach(l=>{if(l.q.odds==='warn')l.q.odds='ok'});if(T.cf.total==='warn')T.cf.total='ok'}
 if(money){for(const k of['stake','total','gain'])if(T.cf[k]==='warn')T.cf[k]='ok'}
 T.coherent=legsOk&&money?2:legsOk||money?1:0;return T}
/* cote lue dans la pastille jaune (zone) : confirme, complète ou signale ; ne remplace jamais une cote lue sans le dire */
const d2=v=>String(v.toFixed(2)).replace('.',',');
function applyZones(T,zones){
 // pastille sans décimales (« 18 ») : retenue seulement si mise × cote = gain affiché
 if(!(T.total>1)&&T.stake>0){const g=T.gain||Math.max(0,...(T.gains||[]).map(x=>x.v));for(const z of zones||[])if(z&&!z.cote&&z.entier>1&&g>0&&Math.abs(T.stake*z.entier-g)<=.011)z.cote=z.entier}
 const Z=(zones||[]).filter(z=>z&&z.cote>1);if(!Z.length)return T;
 const vals=[...new Set(Z.map(z=>z.cote.toFixed(2)))].map(Number);T.zone=vals.length===1?vals[0]:0;
 if(vals.length>1){T.cf.total='warn';T.notes.push(`Plusieurs cotes en pastille (${vals.map(d2).join(', ')}) : plusieurs tickets ou valeurs contradictoires, vérifie chaque carte.`);return T}
 const v=vals[0];
 if(T.total>1&&Math.abs(T.total-v)<.006)T.cf.total='ok';
 else if(!(T.total>1)){T.total=v;T.cf.total='warn';T.zoneOnly=`Cote ${d2(v)} lue dans la pastille jaune : vérifie-la.`;T.notes.push(T.zoneOnly)}
 else{T.zoneAlt=v;T.cf.total='warn';T.notes.push(`Cote ${d2(v)} dans la pastille, ${d2(T.total)} dans le texte : vérifie laquelle est la bonne.`)}
 return T}
/* même sélection lue sur deux captures : même match et même choix (ou même cote, la lecture du choix pouvant varier) */
const lev=(a,b)=>{if(a===b)return 0;const m=a.length,n=b.length;if(Math.abs(m-n)>3)return 9;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]};
const sameOdds=(x,l)=>!(x.odds>1&&l.odds>1)||Math.abs(x.odds-l.odds)<.006;
const sameLeg=(x,l)=>{if(!x.event||!l.event)return!!x.pick&&!!x.mkText&&fold(x.pick)===fold(l.pick)&&fold(x.mkText)===fold(l.mkText)&&sameOdds(x,l);return !!l.event&&fold(x.event)===fold(l.event)&&(!x.mkText||!l.mkText||fold(x.mkText)===fold(l.mkText))&&(fold(x.pick)===fold(l.pick)?(!(x.odds>1&&l.odds>1)||Math.abs(x.odds-l.odds)<.006):x.odds>1&&Math.abs(x.odds-l.odds)<.006&&lev(fold(x.pick),fold(l.pick))<=2)};
function sameTicket(list){if(list.length<2)return false;
 const overlap=list.some((t,i)=>i&&t.legs.some(l=>list[i-1].legs.some(x=>sameLeg(x,l))));
 const partial=list.some(t=>t.declN&&t.declN>t.legs.length),money=list.filter(t=>t.stake||t.total>1&&t.legs.length>1).length;
 return overlap||partial&&money<=1||money<=1&&list.some(t=>!t.stake&&!(t.total>1))}
/* captures d'un import regroupées en tickets, dans l'ordre : une capture rejoint le ticket précédent seulement si rien ne les oppose
   (mise, cote totale, bookmaker ou date différents) et qu'un indice les relie (sélection commune, ticket incomplet, capture sans montant).
   Même match ou même cote ne suffisent pas : deux tickets sur le même choix avec des mises différentes restent séparés. */
const near=(a,b,e=.006)=>Math.abs(a-b)<e;
function conflict(a,b){return a.stake>0&&b.stake>0&&!near(a.stake,b.stake,.005)||a.total>1&&b.total>1&&!near(a.total,b.total)||a.book&&b.book&&fold(a.book)!==fold(b.book)||a.placed&&b.placed&&a.placed.slice(0,16)!==b.placed.slice(0,16)||a.free!==b.free&&a.stake>0&&b.stake>0}
const hasMoney=t=>t.stake>0||t.total>1&&t.legs.length>1;
function linked(G,t){if(conflict(G,t))return 0;
 const common=t.legs.filter(l=>G.legs.some(x=>sameLeg(x,l))).length;
 if(common){// sélection commune : même ticket seulement si les montants concordent ou si l'un des deux n'en a pas
  const both=G.stake>0&&t.stake>0;if(both||!hasMoney(G)||!hasMoney(t))return common===t.legs.length&&both?2:1;
  return G.total>1&&t.total>1?1:0}
 if(G.declN>G.legs.length&&(!hasMoney(G)||!hasMoney(t)))return 1;
 if(!hasMoney(t)&&t.legs.length&&!t.stake&&!(t.total>1))return 1;
 if(!hasMoney(G)&&G.legs.length&&!G.stake&&!(G.total>1)&&hasMoney(t))return 1;
 return 0}
function groupTickets(list){const out=[];let G=null,cur=null;
 list.forEach((t,i)=>{const k=G?linked(G,t):0;
  if(k){cur.idx.push(i);if(k===2)cur.dup.push(i);G=mergeTickets([G,t])}else{cur={idx:[i],dup:[]};out.push(cur);G=t}});
 return out}
/* fusion de plusieurs captures d'un même ticket : sélections communes retirées */
function mergeTickets(list){
 const T=JSON.parse(JSON.stringify(list[0]));T.notes=[];const key=l=>fold(l.event)+'|'+fold(l.pick)+'|'+l.odds;
 for(const t of list.slice(1)){for(const l of t.legs){if(!T.legs.some(x=>sameLeg(x,l)))T.legs.push(l)}
  if(T.stake&&t.stake&&Math.abs(T.stake-t.stake)>.004)T.notes.push(`Deux mises différentes lues (${String(T.stake).replace('.',',')} € et ${String(t.stake).replace('.',',')} €) : la mise n’est comptée qu’une fois, vérifie-la.`),T.cf.stake='warn';
  for(const f of['book','stake','total','placed','status','declN','cash','kind','zoneAlt'])if(!T[f]&&t[f]){T[f]=t[f];T.cf[f]=t.cf[f]}
  if(t.gain>T.gain){T.gain=t.gain;T.cf.gain=t.cf.gain}T.free=T.free||t.free;T.boost=T.boost||t.boost;if(t.boostOdds)T.boostOdds=t.boostOdds;if(t.type==='Bet Builder')T.type='Bet Builder';T.notes.push(...t.notes.filter(n=>!/annoncées/.test(n)))}
 if(T.legs.length>1&&T.type==='Simple')T.type='Combiné';
 if(T.type==='Bet Builder'){const f=T.legs.find(l=>l.event);if(f)T.legs.forEach(l=>{if(!l.event){l.event=f.event;l.q.event='warn'}})}
 T.notes=T.notes.filter(n=>!/illisible/.test(n));T.legs.forEach(l=>{if(l.inf){l.odds=0;l.inf=0;l.q.odds='miss'}});if(!T.declN||T.declN===T.legs.length)fillMissing(T);
 const prod=T.legs.reduce((a,l)=>a*(l.odds>1?l.odds:1),1);T.prod=prod;
 if(T.total>1&&T.type==='Combiné'&&T.legs.every(l=>l.odds>1)){if(Math.abs(T.total-prod)/prod>.015){T.cf.total='warn';T.notes.push(`La cote totale lue ne correspond pas au produit des cotes (${prod.toFixed(2).replace('.',',')}).`)}else T.cf.total='ok'}
 if(T.declN&&T.declN>T.legs.length)T.notes.push(`${T.declN} sélections annoncées, ${T.legs.length} lues : il manque peut-être une capture.`);
 if(!/ne correspond pas/.test(T.notes.join(' ')))cohere(T);
 return T;
}
/* ticket lu par l'IA (fonction bankroll-scan) → même format que parseTicket ; les contrôles de cohérence restent faits ici */
const SPORTS=['Football','Tennis','Basket','Rugby','Hockey','Handball','Volley','Baseball','Football américain','MMA','Boxe','Golf','Formule 1','Cyclisme','Fléchettes','Snooker','eSport'];
function fromAI(a,opt={}){
 const n=v=>{const x=typeof v==='number'?v:pNum(v);return isFinite(x)&&x>0?+x:0},s=v=>String(v??'').replace(/\s+/g,' ').trim();
 const dt=v=>{const m=s(v).match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);return m?m[1]+(m[2]?'T'+m[2]:''):''};
 const T={book:'',type:'',declN:0,status:'',stake:0,total:0,gains:[],gain:0,free:!!a?.freebet,boost:!!a?.boost,placed:'',legs:[],notes:[],cf:{},parser:'ia',ai:1,ref:s(a?.ref),cut:a?.complete===false};
 const bk=detectBook(s(a?.book),opt.book);if(bk){T.book=bk.id;T.cf.book=bk.sure?'ok':'warn'}else if(s(a?.book)){T.book=s(a.book);T.cf.book='warn'}
 T.kind=a?.kind==='share'||a?.kind==='draft'?a.kind:'';
 T.type=['Simple','Combiné','Bet Builder','Système'].includes(a?.type)?a.type:'';
 T.stake=n(a?.stake);T.total=n(a?.total_odds);T.gain=n(a?.gain);if(T.gain)T.gains=[{v:T.gain,cf:90}];
 const st=a?.status;T.status=['won','lost','void','cashout'].includes(st)?st:'';if(st==='cashout'&&n(a?.cashout))T.cash=n(a.cashout);
 T.placed=dt(a?.placed_at);if(T.placed)T.cf.placed='ok';
 for(const L of Array.isArray(a?.legs)?a.legs:[]){
  const event=s(L.event).replace(/\s+[-—]\s+/,' – '),pick=s(L.pick),mkText=s(L.market).replace(/\s*\(t\.?\s*r[ée]g\.?\)\s*$/i,'');
  let comp=s(L.competition),sport=SPORTS.find(x=>fold(x)===fold(L.sport))||s(L.sport);
  const cp=comp?compOf(comp,opt.comps||[]):null;if(cp){comp=cp.comp;if(!sport&&cp.sport)sport=cp.sport}
  const m=mapMarket(mkText,pick,event),odds=n(L.odds);
  const lst=L.status==='won'||L.status==='lost'||L.status==='void'?L.status:'wait';
  T.legs.push({event,pick:pick||mkText,odds:odds>1&&odds<1000?odds:0,st:lst,sport,comp,dt:dt(L.kickoff),market:m.market,mx:m.mx,my:m.my,mz:m.mz,mo:m.mo,pls:m.pls,mkText,
   q:{event:event?'ok':'miss',pick:pick?'ok':'warn',odds:odds>1?'ok':T.type==='Bet Builder'?'':'miss',sport:sport?'ok':'warn',comp:comp?'ok':'',dt:L.kickoff?'ok':''}});
 }
 if(!T.type)T.type=T.legs.length>1?'Combiné':'Simple';
 if(T.type==='Simple'&&T.legs.length>1)T.type='Combiné';
 if(T.type==='Simple'&&T.legs.length===1){const l=T.legs[0];if(!(l.odds>1)&&T.total>1){l.odds=T.total;l.q.odds='ok'}if(!(T.total>1)&&l.odds>1)T.total=l.odds}
 if(T.type==='Bet Builder')T.legs.forEach(l=>{if(l.odds===T.total)l.odds=0});
 fillMissing(T);const prod=T.legs.reduce((x,l)=>x*(l.odds>1?l.odds:1),1);T.prod=prod;
 if(!(T.total>1)&&T.type==='Combiné'&&T.legs.length>1&&T.legs.every(l=>l.odds>1)){T.total=+prod.toFixed(2);T.cf.total='warn'}
 if(T.total>1&&T.type==='Combiné'&&T.legs.length>1&&T.legs.every(l=>l.odds>1)&&Math.abs(T.total-prod)/prod>.015){T.cf.total='warn';T.notes.push(`La cote totale (${String(T.total).replace('.',',')}) ne correspond pas au produit des cotes (${prod.toFixed(2).replace('.',',')}) : vérifie les cotes ou une cote boostée.`)}
 // gain affiché : confirme la mise et la cote, ou signale un boost / un freebet ; un gain à 0 (pari perdu) ne dit rien
 if(T.stake>0&&T.total>1&&T.gain>0){const exp=T.free?T.stake*(T.total-1):T.stake*T.total,r=T.gain/exp;
  if(r>1.015){T.boost=true;T.boostOdds=+(T.free?T.gain/T.stake+1:T.gain/T.stake).toFixed(3);T.notes.push(`Gain affiché supérieur à mise × cote : cote boostée (cote effective ${String(T.boostOdds).replace('.',',')}).`)}
  else if(r<.985&&!T.free&&Math.abs(T.gain-T.stake*(T.total-1))/T.gain<.015){T.free=true;T.notes.push('Le gain ne comprend pas la mise : ticket en freebet.')}
  else if(r<.985){T.cf.gain='warn';T.notes.push('Le gain affiché ne correspond pas à mise × cote : vérifie la mise, la cote et le gain.')}
  else{T.cf.stake='ok';T.cf.total='ok';T.cf.gain='ok'}}
 if(!T.status){const ls=T.legs.map(l=>l.st);if(T.legs.length===1&&['won','lost','void'].includes(ls[0]))T.status=ls[0]}
 T.cf.book=T.book?T.cf.book||'ok':'miss';T.cf.stake=T.stake?T.cf.stake||'ok':'miss';T.cf.total=T.total>1?T.cf.total||'ok':T.type==='Bet Builder'?'miss':'miss';T.cf.gain=T.gain?T.cf.gain||'ok':'miss';T.cf.placed=T.placed?'ok':'';T.cf.status=T.status?'ok':'';
 T.state=T.kind||T.status||'pending';
 if(T.kind==='draft')T.notes.unshift('Coupon non validé (écran avant « Parier ») : ce ticket n’est peut-être pas placé. Enregistre-le seulement s’il l’a été.');
 if(T.kind==='share')T.notes.unshift('Carte partagée : enregistre-la seulement si ce ticket est le tien.');
 return T;
}
/* même ticket vu sur deux captures (référence identique, ou mêmes sélections et même mise) */
function sameAI(x,y){if(x.ref&&y.ref)return x.ref===y.ref;if(Math.abs((x.stake||0)-(y.stake||0))>.004||x.legs.length!==y.legs.length)return false;return x.legs.every((l,i)=>fold(l.event)===fold(y.legs[i].event)&&fold(l.pick)===fold(y.legs[i].pick)&&Math.abs((l.odds||0)-(y.legs[i].odds||0))<.006)}
/* tickets lus par l'IA sur plusieurs captures : un ticket coupé en bas d'une capture et repris en haut de la suivante est recollé ;
   doublons (même ticket sur deux captures) et morceaux déjà contenus dans un ticket complet sont retirés.
   items : [{T, cap: n° de capture, pos: rang dans la capture, n: nombre de tickets de la capture, ...}] */
function joinAI(items){
 const out=[];
 for(const it of items){const p=out.at(-1);
  if(p&&p.T.cut&&it.T.cut&&it.cap===p.lastCap+1&&p.lastPos===p.lastN-1&&it.pos===0&&!(p.T.ref&&it.T.ref&&p.T.ref!==it.T.ref)){
   const M=mergeTickets([p.T,it.T]);M.ai=1;M.ref=p.T.ref||it.T.ref;M.cut=!(M.stake>0&&M.legs.length);M.kind=p.T.kind||it.T.kind;
   p.T=M;p.thumbs=[...p.thumbs,...it.thumbs];p.origs=[...p.origs,...it.origs];p.lastCap=it.cap;p.lastPos=it.pos;p.lastN=it.n;continue}
  out.push({...it,thumbs:[...(it.thumbs||[])],origs:[...(it.origs||[])],lastCap:it.cap,lastPos:it.pos,lastN:it.n})}
 const inside=(a,b)=>a.legs.length>0&&a.legs.every(l=>b.legs.some(x=>sameLeg(x,l)));
 return out.filter((it,i)=>!out.some((o,j)=>j!==i&&(j<i&&sameAI(o.T,it.T)||it.T.cut&&!o.T.cut&&inside(it.T,o.T)||it.T.cut&&o.T.cut&&j<i&&inside(it.T,o.T))));
}
root.BRT={pNum,fold,mapMarket,parseWhen,compOf,COMPS,parseTicket,sameTicket,groupTickets,mergeTickets,applyZones,SPLIT_EV,fromAI,sameAI,joinAI,detectBook};
if(typeof module!=='undefined')module.exports=root.BRT;
})(typeof window!=='undefined'?window:globalThis);
