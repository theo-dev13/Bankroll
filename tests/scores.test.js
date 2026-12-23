// Validation automatique NHL / NBA / tennis sur de vrais résultats (décembre et novembre 2026)
const E=require('../js/scores.js'),FX=require('./fixtures/scores.json');E.setTz('Europe/Paris');
let fail=0,n=0;const eq=(a,b,m)=>{n++;if(a!==b){fail++;console.log('ÉCHEC',m,'→',a,'au lieu de',b)}};
const SP={nhl:'Hockey',nba:'Basket',tennis:'Tennis'},TD='2026-12-23';
function run(k,date,event,o){
 const b={id:'t',date,ts:0,type:'Simple',status:'pending',sport:SP[k],event,stake:10,odds:2,market:'',pick:'',...o};
 const it=E.trackable(E.openItems([b],b.date))[0];if(!it)return'pas suivi';
 const m=E.findMatch(it,FX.games,E.daysFor(it,TD));if(!m)return'introuvable';
 const s=E.readMatch(m);if(E.sheetFor(it,s))s.sum=FX.sums.find(x=>x.id===s.g.id)||null;
 return E.verdict(it,s);
}
const T=(k,d,ev,o,want)=>eq(run(k,d,ev,typeof o==='string'?{pick:o}:o),want,`${k} ${ev} : ${typeof o==='string'?o:JSON.stringify(o)}`);
// --- le combiné buteurs du 20/12
T('nhl','2026-12-20','Oilers – Ducks',{market:'scorer',mo:'Buteur',pick:'Connor McDavid buteur'},'won');
T('nhl','2026-12-20','Sabres – Kings',{market:'scorer',mo:'Buteur',pick:'Alex Laferrière buteur'},'lost');
T('nhl','2026-12-20','Devils – Predators',{market:'scorer',mo:'Buteur',pick:'Nico Hischier buteur'},'lost');
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators','Timo Meier marque 2+ buts','won');
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators','Timo Meier triplé','lost');
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators',{market:'assist',pick:'Roman Josi passeur'},'won');
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators',{market:'decisive',my:'Jack Hughes',pick:'Jack Hughes décisif'},'won');
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators','Roman Josi plus de 1,5 points','won');
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators',{market:'scorer',pick:'Timo Meier premier buteur'},null);
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators',{market:'scorer',pick:'Joueur Inconnu buteur'},null);
T('nhl','2026-12-20','New Jersey Devils – Nashville Predators',{market:'scorer',mz:'rempl',pick:'Nico Hischier buteur'},null);
T('nhl','2026-12-20','Oilers – Ducks',{market:'shots',mx:'Tirs cadrés',my:'Connor McDavid',mz:'4',pick:'x'},'won');
T('nhl','2026-12-20','Oilers – Ducks',{market:'shots',mx:'Tirs cadrés',my:'Connor McDavid',mz:'5',pick:'x'},'lost');
for(const[pick,mo,w]of[['Timo Meier 2 buts ou +','Le joueur inscrit 2 buts ou +','won'],['Jack Hughes 2 buts ou +','Le joueur inscrit 2 buts ou +','lost'],['Timo Meier 3 buts ou +','Le joueur inscrit 3 buts ou +','lost'],
 ['Meier + Josi','1 point ou + chacun','won'],['J. Hughes + Meier + R. Josi','1 point ou + chacun','won'],['Meier + Josi','2 points ou + chacun','won'],['Meier + Josi','3 points ou + chacun','lost'],['Meier + Hischier','1 but ou + chacun','lost'],['Meier + Inconnu','1 point ou + chacun',null],['Meier','1 point ou + chacun',null],
 ['Timo Meier 1 point ou +','','won'],['Meier + Josi','',null]])T('nhl','2026-12-20','New Jersey Devils – Nashville Predators',{market:'other',mo,pick},w);
// --- hockey : équipes
T('nhl','2026-12-20','Oilers – Ducks','Victoire Oilers','won');
T('nhl','2026-12-20','Edmonton Oilers – Anaheim Ducks',{market:'1n2',mx:'2',pick:'Victoire Ducks'},'lost');
T('nhl','2026-12-20','Ducks – Oilers',{market:'1n2',mx:'2',pick:'Victoire Oilers'},'won');
T('nhl','2026-12-20','Oilers – Ducks','Plus de 4,5 buts','won');
T('nhl','2026-12-20','Oilers – Ducks',{market:'ou',mx:'Moins',my:'5,5',pick:'Moins de 5,5 buts'},'won');
T('nhl','2026-12-20','Oilers – Ducks','Plus de 5 buts',null);
T('nhl','2026-12-20','Oilers – Ducks','Oilers + de 2,5 buts','won');
T('nhl','2026-12-20','Oilers – Ducks','Oilers -1,5','lost');
T('nhl','2026-12-20','Oilers – Ducks',{market:'hcp',my:'Ducks',mz:'+1,5',pick:'Ducks (+1,5)'},'won');
T('nhl','2026-12-20','Oilers – Ducks',{market:'btts',mx:'Oui',pick:'Oui'},'won');
T('nhl','2026-12-20','Oilers – Ducks',{market:'cs',my:'3-2',pick:'3-2'},'won');
T('nhl','2026-12-20','Oilers – Ducks','Plus de 1,5 buts au 1er tiers',null);
T('nhl','2026-12-20','Oilers – Ducks','Victoire Oilers et plus de 4,5 buts',null);
// --- prolongation : Islanders 4–3 Rangers après 3–3
T('nhl','2026-12-20','Islanders – Rangers','Victoire Islanders',null);
T('nhl','2026-12-20','Islanders – Rangers','Victoire Islanders (prolongations incluses)','won');
T('nhl','2026-12-20','Islanders – Rangers','Vainqueur du match (2 issues) Islanders','won');
T('nhl','2026-12-20','Islanders – Rangers','Victoire Islanders (temps réglementaire)','lost');
T('nhl','2026-12-20','Islanders – Rangers','Victoire Rangers','lost');
T('nhl','2026-12-20','Islanders – Rangers',{market:'1n2',mx:'N',pick:'Match nul'},'won');
T('nhl','2026-12-20','Islanders – Rangers','Plus de 6,5 buts',null);
T('nhl','2026-12-20','Islanders – Rangers','Plus de 5,5 buts','won');
T('nhl','2026-12-20','Islanders – Rangers',{market:'dc',mx:'1N',pick:'Islanders ou nul'},'won');
T('nhl','2026-12-20','Islanders – Rangers','Rangers ou nul','won');
T('nhl','2026-12-20','NY Islanders – NY Rangers',{market:'scorer',pick:'Alexis Lafrenière buteur'},'won');
// --- tirs au but
T('nhl','2026-12-15','Saint-Louis Blues – Winnipeg Jets','Moins de 2,5 buts',null);
T('nhl','2026-12-15','Saint-Louis Blues – Winnipeg Jets','Moins de 3,5 buts','won');
// --- reconnaissance des équipes
T('nhl','2026-12-20','New York – Edmonton','Victoire Edmonton','introuvable');
T('nhl','2026-12-20','Liverpool – Tottenham','Liverpool','introuvable');
T('nhl','2026-12-20','Canadiens de Montréal – Sabres','Sabres','introuvable');
T('nhl','2026-12-18','Sabres – Canadiens de Montréal','Sabres (prolongations incluses)','won');
T('nhl','2026-12-20','Frölunda – Luleå',{comp:'SHL',pick:'Luleå'},'pas suivi');
// --- NBA
T('nba','2026-12-21','Hornets – 76ers','Victoire Hornets','won');
T('nba','2026-12-22','Hornets – Sixers','Victoire Philadelphia 76ers','lost');
T('nba','2026-12-21','Hornets – 76ers','Plus de 202,5 points','won');
T('nba','2026-12-21','Hornets – 76ers','Moins de 203 points',null);
T('nba','2026-12-21','Hornets – 76ers','Hornets -10,5','won');
T('nba','2026-12-21','Hornets – 76ers','Handicap 76ers (+10,5)','lost');
T('nba','2026-12-21','Hornets – 76ers','LeBron James plus de 20,5 points','won');
T('nba','2026-12-21','Hornets – 76ers','LeBron James + de 25,5 points','lost');
T('nba','2026-12-21','Hornets – 76ers','LeBron James + de 34,5 points + rebonds + passes','won');
T('nba','2026-12-21','Hornets – 76ers','Naz Reid au moins 15 rebonds','won');
T('nba','2026-12-21','Hornets – 76ers','LeBron James + de 4,5 paniers à 3 points','won');
T('nba','2026-12-21','Hornets – 76ers','LeBron James 20+ points','won');
T('nba','2026-12-21','Hornets – 76ers',"Royce O'Neale moins de 5,5 points",null);
T('nba','2026-12-21','Hornets – 76ers','LeBron James double-double',null);
T('nba','2026-12-21','Hornets – 76ers','Hornets + de 55,5 points 1re mi-temps',null);
T('nba','2026-12-21','Hornets – 76ers','Hornets + de 104,5 points','won');
T('nba','2026-12-19','Hornets – Blazers','Victoire Portland',null);
T('nba','2026-12-19','Hornets – Blazers','Victoire Portland (prolongations incluses)','won');
T('nba','2026-12-20','Real Madrid – Barcelone',{comp:'Euroleague',pick:'Real Madrid'},'pas suivi');
// --- tennis
T('tennis','2026-11-15','Carlos Alcaraz – Frances Tiafoe','Carlos Alcaraz','won');
T('tennis','2026-11-16','C. Alcaraz – F. Tiafoe','Victoire F. Tiafoe','lost');
T('tennis','2026-11-15','Fils – Shelton','Victoire Fils','lost');
T('tennis','2026-11-15','Shelton – Fils',{market:'1n2',mx:'1',pick:'Victoire Shelton'},'won');
T('tennis','2026-11-15','Shelton – Fils','Plus de 2,5 sets','won');
T('tennis','2026-11-15','Shelton – Fils','Plus de 26,5 jeux','lost');
T('tennis','2026-11-15','Shelton – Fils','Plus de 25,5 jeux','won');
T('tennis','2026-11-15','Shelton – Fils','Arthur Fils remporte au moins un set','won');
T('tennis','2026-11-15','Shelton – Fils','Score exact en sets 2-1 Shelton','won');
T('tennis','2026-11-15','Shelton – Fils',{market:'cs',my:'2-0',pick:'2-0'},'lost');
T('tennis','2026-11-15','Shelton – Fils','Ben Shelton -1,5 sets','lost');
T('tennis','2026-11-15','Shelton – Fils','Arthur Fils +5,5 jeux','won');
T('tennis','2026-11-15','Shelton – Fils','Shelton gagne le 1er set',null);
T('tennis','2026-11-15','Shelton – Fils','Plus de 2,5',null);
T('tennis','2026-11-15','Shelton – Fils','Moins de 10,5 aces',null);
T('tennis','2026-11-16','A. Alcaraz – F. Tiafoe','A. Alcaraz','introuvable');
// abandon : jamais validé
const g=JSON.parse(JSON.stringify(FX.games.find(x=>x.h.n==='Carlos Alcaraz')));g.sn='STATUS_RETIRED';
eq(E.readMatch({g,swap:false}).final,false,'abandon');
// --- foot : comportement inchangé, seuil entier jamais tranché à égalité
const foot={id:'1',date:'2026-12-20T14:00Z',st:'post',done:true,sn:'STATUS_FULL_TIME',clk:"90'",per:2,h:{id:'1',n:'Arsenal',s:'Arsenal',ab:'ARS',sc:2},a:{id:'2',n:'Chelsea',s:'Chelsea',ab:'CHE',sc:0},d:[{g:true,m:"12'",tm:'1',pl:['Bukayo Saka'],t:'Goal'},{g:true,m:"70'",tm:'1',pl:['Bukayo Saka'],t:'Goal'}]};
const F=(o)=>{const it=E.trackable(E.openItems([{id:'f',date:'2026-12-20',type:'Simple',status:'pending',sport:'Football',event:'Arsenal – Chelsea',...o}],'2026-12-20'))[0],m=E.findMatch(it,[...FX.games,foot],E.daysFor(it,'2026-12-20'));return E.verdict(it,E.readMatch(m))};
eq(F({market:'1n2',mx:'1'}),'won','foot 1N2');eq(F({market:'ou',mx:'Plus',my:'2,5'}),'lost','foot +2,5');eq(F({market:'ou',mx:'Moins',my:'2'}),null,'foot -2 à égalité');eq(F({market:'scorer',pick:'Saka buteur'}),'won','foot buteur');eq(F({market:'btts',mx:'Non'}),'won','foot btts');
// formulations réelles des tickets Betclic, et conditions que l'appli ne doit pas ignorer
const SH={done:true,players:[{n:'Bukayo Saka',ln:'Saka',on:true,g:2,a:0,sh:4,sot:3},{n:'Kai Havertz',ln:'Havertz',on:true,g:0,a:1,sh:1,sot:0},{n:'Cole Palmer',ln:'Palmer',on:true,g:0,a:0,sh:2,sot:1},{n:'Reece James',ln:'James',on:false,g:0,a:0,sh:0,sot:0}],teams:{}};
const G2=(pick,o={})=>{const b={id:'f',date:'2026-12-20',type:'Simple',status:'pending',sport:'Football',event:'Arsenal – Chelsea',market:'other',pick,...o},it=E.trackable(E.openItems([b],'2026-12-20'))[0],s=E.readMatch(E.findMatch(it,[foot],E.daysFor(it,'2026-12-20')));if(E.sheetFor(it,s)){s.sum=SH;s.sumDone=true}return E.verdict(it,s)};
for(const[p,o,w]of[['Arsenal + de 1,5 but (t. rég)',{},'won'],['Chelsea + de 0,5 but (t. rég)',{},'lost'],['+ de 2,5 buts dans le match (t. rég)',{},'lost'],['Arsenal gagne de 2 buts ou +',{},'won'],['Chelsea inscrit 3 buts ou +',{},'lost'],['Arsenal plus de 1,5 buts',{market:'ou'},'won'],
 ['Cole Palmer buteur',{market:'scorer'},'lost'],['Palmer buteur (ou son remplaçant)',{market:'scorer'},null],['Bukayo Saka buteur (ou son remplaçant)',{},'won'],['Reece James buteur',{market:'scorer'},null],['Pallmer buteur',{market:'scorer'},null],['Bukayo Saka joueur décisif 2 fois ou + (buteur ou passeur, t. rég)',{},'won'],['Kai Havertz passeur décisif',{},'won'],
 ['Saka buteur + Havertz passeur',{market:'decisive'},null],['Saka 2 buts ou +',{market:'scorer'},null],['Victoire Arsenal et + de 2,5 buts',{market:'1n2'},null],['Arsenal + de 0,5 but en 1re mi-temps',{},null],['Les 2 équipes marquent un penalty',{},null],['Une des 2 équipes marque un penalty',{},'lost'],['Les deux équipes marquent un but de la tête',{},null],['Arsenal ou nul + de 1,5 buts',{market:'dc'},null]])eq(G2(p,o),w,'foot : '+p);
// --- application au combiné : statut, historique, non-répétition
const b={id:'c',date:'2026-12-20',type:'Combiné',status:'pending',stake:7.9,odds:18.6,oddsManual:18.6,legs:[['a','Sabres – Kings','Alex Laferrière buteur',3.3],['b','Oilers – Ducks','Connor McDavid buteur',2.05]].map(([id,event,pick,odds])=>({id,event,pick,odds,sport:'Hockey',comp:'NHL',market:'scorer',st:'wait',dt:''}))};
const its=E.trackable(E.openItems([b],'2026-12-21')),ds=its.map(it=>{const s=E.readMatch(E.findMatch(it,FX.games,E.daysFor(it,'2026-12-21')));s.sum=FX.sums.find(x=>x.id===s.g.id);return{it,s,res:E.verdict(it,s)}});
const R=E.settleBet(b,ds);
eq(R.nb.status,'lost','combiné perdu');eq(R.nb.legs.map(l=>l.st).join(),'lost,won','sélections');eq(b.status,'pending','original intact');
const back=JSON.parse(JSON.stringify(R.nb));back.legs[0].st='wait';back.status='pending';eq(E.reverted(back,back.legs[0]),true,'remis en cours à la main : respecté');eq(E.reverted(b,b.legs[0]),false,'jamais validé');
eq(JSON.stringify(E.sourceDays(its,'2026-12-21').nhl),'["20261219","20261220","20261221","20261222"]','jours demandés (NHL à la date américaine)');
// --- paris oubliés
eq(E.overdue({b:{date:'2026-12-20'},dt:''},null,Date.now(),'2026-12-23'),'Score introuvable','oublié sans score');
eq(E.overdue({b:{date:'2026-12-22'},dt:''},null,Date.now(),'2026-12-23'),'','pari de la veille : on attend');
console.log(fail?`${fail} échec(s) sur ${n}`:`scores : ${n} vérifications OK`);process.exit(fail?1:0);
