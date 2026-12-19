/* Comparaison d'un ticket analysé avec les valeurs attendues (partagé par les tests). */
const T=require('../js/ticket.js');
const near=(a,b)=>Math.abs((+a||0)-(+b||0))<0.006,norm=s=>T.fold(s);
function score(r,x){const o={fields:0,ok:0,bad:[],moneyErr:0,oddsErr:0,invent:0,legsOk:0,sel:0,selOk:0};
 const chk=(k,got,exp,num)=>{if(exp===undefined)return;o.fields++;const ok=num?near(got,exp):(typeof exp==='boolean'?!!got===exp:norm(got)===norm(exp));if(ok){o.ok++;return}
  o.bad.push(`${k}: ${JSON.stringify(got)} ≠ ${JSON.stringify(exp)}`);if(num){if(['stake','gain','cash'].includes(k))o.moneyErr++;if(k==='total')o.oddsErr++;if(!(+exp)&&+got)o.invent++}};
 chk('book',r.book,x.book);chk('type',r.type,x.type);chk('status',r.status,x.status);
 for(const k of['stake','total','gain','cash'])chk(k,r[k],x[k],1);chk('free',r.free,x.free);chk('boost',r.boost,x.boost);
 if(r.legs.length===x.legs.length)o.legsOk=1;else o.bad.push(`sélections: ${r.legs.length} ≠ ${x.legs.length}`);
 x.legs.forEach((el,i)=>{o.sel++;const l=r.legs[i]||{};let good=1;
  for(const k of['event','pick','market','comp','sport']){if(el[k]===undefined)continue;o.fields++;if(norm(l[k])===norm(el[k]))o.ok++;else{good=0;o.bad.push(`sél.${i+1} ${k}: ${JSON.stringify(l[k])} ≠ ${JSON.stringify(el[k])}`)}}
  if(el.odds!==undefined){o.fields++;if(near(l.odds,el.odds))o.ok++;else{good=0;o.oddsErr++;if(!el.odds&&l.odds)o.invent++;o.bad.push(`sél.${i+1} cote: ${l.odds} ≠ ${el.odds}`)}}
  if(el.players){o.fields++;if(norm((l.players||[]).join('|'))===norm(el.players.join('|')))o.ok++;else{good=0;o.bad.push(`sél.${i+1} joueurs: ${JSON.stringify(l.players)} ≠ ${JSON.stringify(el.players)}`)}}
  if(good)o.selOk++});
 return o}
/* taux de reconnaissance du texte : similarité moyenne ligne à ligne (1 = identique) */
function lev(a,b){const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function textRate(truth,got){const G=got.split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean),L=truth.split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean);
 let s=0;for(const l of L){let best=0;for(const g of G){const d=lev(l,g);best=Math.max(best,1-d/Math.max(l.length,g.length))}s+=best}return L.length?s/L.length:1}
module.exports={score,textRate,near};
