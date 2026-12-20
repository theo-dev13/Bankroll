// Conversion des tickets lus par l'IA (BRT.fromAI) et recollage entre captures (BRT.joinAI)
const B=require('../js/ticket.js');let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('ÉCHEC',m)}};
const leg=(o)=>({event:'',competition:'',sport:'Football',market:'',pick:'',odds:0,status:'pending',kickoff:'',...o});
// combiné gagné (capture Betclic du 20/12)
let T=B.fromAI({book:'Betclic',kind:'share',type:'Combiné',status:'won',stake:7.8,total_odds:2.83,gain:22.07,freebet:false,boost:false,complete:true,placed_at:'2026-12-20T14:47',ref:'',legs:[
 leg({event:'Sunderland - Crystal Palace',market:'Les 2 équipes marquent (t. rég)',pick:'Oui',odds:1.78,status:'won',kickoff:'2026-12-20T15:00'}),
 leg({event:'Nottingham Forest – Everton',market:'Nombre total de buts',pick:'+ de 1,5',odds:1.27,status:'won'}),
 leg({event:'Brighton – Ipswich',market:"L'équipe possède 2 buts d'avance ou gagne",pick:'Brighton',odds:1.25,status:'won'})]});
ok(T.book==='Betclic'&&T.type==='Combiné'&&T.status==='won'&&T.stake===7.8&&T.total===2.83,'combiné : champs');
ok(T.legs[0].event==='Sunderland – Crystal Palace'&&T.legs[0].market==='btts'&&T.legs[0].mx==='Oui','combiné : marché btts');
ok(T.legs[0].mkText==='Les 2 équipes marquent','combiné : (t. rég) retiré');
ok(!T.boost&&T.cf.total==='ok','combiné : gain cohérent, pas de boost');
ok(T.placed==='2026-12-20T14:47'&&T.kind==='share','combiné : date et carte partagée');
// simple boosté en cours
T=B.fromAI({book:'Betclic',kind:'placed',type:'Simple',status:'pending',stake:10,total_odds:2.2,gain:22,boost:true,complete:true,legs:[leg({event:'Deportivo – Real Madrid',market:'Le Real Madrid inscrit 3 buts ou +',pick:'Le Real Madrid inscrit 3 buts ou +',odds:2.2})]});
ok(T.type==='Simple'&&T.boost&&T.status===''&&T.legs[0].odds===2.2&&T.legs[0].st==='wait','simple boosté en cours');
// gain > mise × cote : boost détecté
T=B.fromAI({type:'Simple',status:'pending',stake:10,total_odds:2,gain:25,complete:true,legs:[leg({event:'A – B',market:'Résultat',pick:'A',odds:2})]});
ok(T.boost&&T.boostOdds===2.5,'boost déduit du gain');
// bet builder
T=B.fromAI({book:'Betclic',type:'Bet Builder',status:'won',stake:10,total_odds:2.03,gain:20.3,complete:true,legs:[leg({event:'Fiorentina – Bologne',market:'Double chance',pick:'Nul ou Bologne',status:'won'}),leg({event:'Fiorentina – Bologne',market:'Nombre total de buts',pick:'+ de 1,5',status:'won'})]});
ok(T.type==='Bet Builder'&&T.total===2.03&&T.legs.every(l=>!l.odds)&&T.legs[0].market==='dc'&&T.legs[0].mx==='N2','bet builder');
// recollage : bas de capture 1 (sans mise) + haut de capture 2
const a=B.fromAI({type:'Combiné',status:'won',stake:0,total_odds:0,gain:0,complete:false,legs:[leg({event:'Milan AC – Côme',market:'Les 2 équipes marquent',pick:'Oui',odds:1.5,status:'won'})]});
const b=B.fromAI({type:'Combiné',status:'won',stake:8.18,total_odds:3.32,gain:27.16,complete:false,legs:[leg({event:'Osasuna – Villarreal',market:'Nombre total de buts',pick:'+ de 2,5',odds:1.59,status:'won'}),leg({event:'Liverpool – Tottenham',market:'Nombre total de buts',pick:'+ de 2,5',odds:1.39,status:'won'})]});
let J=B.joinAI([{T:a,cap:0,pos:0,n:2,thumbs:['t0'],origs:['o0']},{T:b,cap:1,pos:0,n:1,thumbs:['t1'],origs:['o1']}]);
ok(J.length===2,'pas de recollage si le morceau n’est pas le dernier de sa capture');
J=B.joinAI([{T:a,cap:0,pos:0,n:1,thumbs:['t0'],origs:['o0']},{T:b,cap:1,pos:0,n:1,thumbs:['t1'],origs:['o1']}]);
ok(J.length===1&&J[0].T.legs.length===3&&J[0].T.stake===8.18&&!J[0].T.cut&&J[0].thumbs.length===2,'recollage de deux morceaux');
// doublon (même réf) et morceau contenu dans un ticket complet
const c=B.fromAI({type:'Simple',status:'lost',stake:5,total_odds:22,gain:0,complete:true,ref:'X1',legs:[leg({event:'Fiorentina – Bologne',market:'Les deux équipes marquent un but de la tête',pick:'Oui',odds:22,status:'lost'})]});
const d=B.fromAI({type:'Simple',status:'lost',stake:5,total_odds:22,gain:0,complete:true,ref:'X1',legs:[leg({event:'Fiorentina – Bologne',market:'Les deux équipes marquent un but de la tête',pick:'Oui',odds:22,status:'lost'})]});
const e=B.fromAI({type:'Simple',status:'',stake:0,total_odds:22,gain:0,complete:false,legs:[leg({event:'Fiorentina – Bologne',market:'Les deux équipes marquent un but de la tête',pick:'Oui',odds:22})]});
J=B.joinAI([{T:e,cap:0,pos:0,n:2},{T:c,cap:0,pos:1,n:2},{T:d,cap:1,pos:0,n:1}]);
ok(J.length===1&&J[0].T===c,'doublon et morceau retirés');
console.log(fail?`${fail} échec(s)`:'fromAI/joinAI : tous les tests passent');process.exit(fail?1:0);
