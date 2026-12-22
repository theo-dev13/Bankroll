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
// regroupement d'un import (ordre des captures conservé)
const S=(pick,o,ev,st)=>`Simple\n${pick}   ${o}\nRésultat (T.Rég)\n${ev}\ndim. 22 déc. • 20:45\nMise ${st}\nGains potentiels ${(parseFloat(st)*parseFloat(o.replace(',','.'))).toFixed(2).replace('.',',')} €`;
const G=[...F.multi.map(m=>({id:m.id,parts:m.parts,x:m.x.same?[[0,1]]:m.parts.map((_,i)=>[i])})),
 {id:'meme-choix-mises-differentes',parts:[S('Paris SG','1,85','Paris SG - Marseille','10,00 €'),S('Paris SG','1,85','Paris SG - Marseille','5,00 €')],x:[[0],[1]]},
 {id:'meme-capture-deux-fois',parts:[S('Paris SG','1,85','Paris SG - Marseille','10,00 €'),S('Paris SG','1,85','Paris SG - Marseille','10,00 €')],x:[[0,1]],dup:1},
 {id:'meme-match-choix-different',parts:[S('Paris SG','1,85','Paris SG - Marseille','10,00 €'),S('Marseille','4,20','Paris SG - Marseille','10,00 €')],x:[[0],[1]]},
 {id:'combine-2-captures-puis-simple',parts:[...F.multi[0].parts,S('Lens','2,10','Lens - Lille','5,00 €')],x:[[0,1],[2]]}];
for(const g of G){const L=g.parts.map(p=>T.parseTicket(p)),R=T.groupTickets(L),got=JSON.stringify(R.map(r=>r.idx)),exp=JSON.stringify(g.x);
 fields++;if(got===exp&&(!g.dup||R[0].dup.length===g.dup))okF++;else fails.push({id:'groupe '+g.id,bad:[`${got} ≠ ${exp}${g.dup?` (doublons ${R[0].dup.length})`:''}`]})}
const ms=Number(process.hrtime.bigint()-t0)/1e6,n=F.length+F.multi.length;
console.log(`Interprétation · ${n} tickets synthétiques · ${ms.toFixed(1)} ms au total (${(ms/n).toFixed(2)} ms/ticket)`);
console.log(`Exactitude des champs : ${okF}/${fields} (${(okF/fields*100).toFixed(1)} %)`);
console.log(`Nombre de sélections correct : ${legsOk}/${legsTot} · sélections entièrement justes : ${selOk}/${selTot}`);
console.log(`Erreurs de mise/gain : ${moneyErr} · erreurs de cote : ${oddsErr} · valeurs inventées : ${invent}`);
for(const f of fails)console.log(`✗ ${f.id}\n   ${f.bad.join('\n   ')}`);
process.exitCode=fails.length?1:0;
