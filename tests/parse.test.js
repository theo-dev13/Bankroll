/* Interprétation du texte seule (sans OCR) : node tests/parse.test.js
   Mesure l'exactitude des champs, les sélections détectées, les erreurs de mise et de cote, le temps. */
const T=require('../js/ticket.js'),F=require('./fixtures/tickets.js'),{score,near}=require('./compare.js');
let fields=0,okF=0,legsOk=0,legsTot=0,selOk=0,selTot=0,moneyErr=0,oddsErr=0,invent=0;const fails=[];
const t0=process.hrtime.bigint();
for(const f of F){const o=score(T.parseTicket(f.text),f.x);fields+=o.fields;okF+=o.ok;legsTot++;legsOk+=o.legsOk;selOk+=o.selOk;selTot+=o.sel;moneyErr+=o.moneyErr;oddsErr+=o.oddsErr;invent+=o.invent;if(o.bad.length)fails.push({id:f.id,bad:o.bad})}
// plusieurs captures d'un même ticket
for(const m of F.multi){const L=m.parts.map(p=>T.parseTicket(p)),same=T.sameTicket(L),x=m.x,bad=[];
 fields++;if(same===x.same)okF++;else bad.push(`même ticket: ${same} ≠ ${x.same}`);
 if(x.same){const R=T.mergeTickets(L);
  for(const k of['stake','total','gain']){fields++;if(near(R[k],x[k]))okF++;else{bad.push(`${k}: ${R[k]} ≠ ${x[k]}`);k==='total'?oddsErr++:moneyErr++}}
  fields++;if(R.type===x.type)okF++;else bad.push(`type: ${R.type} ≠ ${x.type}`);
  legsTot++;if(R.legs.length===x.legs)legsOk++;else bad.push(`sélections: ${R.legs.length} ≠ ${x.legs}`)}
 if(bad.length)fails.push({id:m.id,bad})}
const ms=Number(process.hrtime.bigint()-t0)/1e6,n=F.length+F.multi.length;
console.log(`Interprétation · ${n} tickets synthétiques · ${ms.toFixed(1)} ms au total (${(ms/n).toFixed(2)} ms/ticket)`);
console.log(`Exactitude des champs : ${okF}/${fields} (${(okF/fields*100).toFixed(1)} %)`);
console.log(`Nombre de sélections correct : ${legsOk}/${legsTot} · sélections entièrement justes : ${selOk}/${selTot}`);
console.log(`Erreurs de mise/gain : ${moneyErr} · erreurs de cote : ${oddsErr} · valeurs inventées : ${invent}`);
for(const f of fails)console.log(`✗ ${f.id}\n   ${f.bad.join('\n   ')}`);
process.exitCode=fails.length?1:0;
