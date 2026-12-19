/* Corpus de tickets SYNTHÉTIQUES : textes reconstitués d'après la mise en page connue des applis,
   pas des captures réelles. Ils servent à vérifier l'interprétation (parseTicket), pas à mesurer
   un taux de réussite sur de vraies captures. `x` = valeurs attendues ; 0 / '' = absent (ne doit pas être inventé). */
module.exports=[
{id:'betclic-simple',tags:['simple'],book:'Betclic',text:`Mes paris
En cours   Terminés
Simple
Paris SG   1,85
Résultat (T.Rég)
Paris SG - Marseille
dim. 22 déc. • 20:45
Mise 10,00 €
Gains potentiels 18,50 €`,x:{book:'Betclic',type:'Simple',stake:10,total:1.85,gain:18.5,free:false,boost:false,status:'',legs:[{event:'Paris SG – Marseille',pick:'Paris SG',odds:1.85,market:'1n2'}]}},

{id:'betclic-combine-3',tags:['combine'],book:'Betclic',text:`Combiné (3)
En cours
Lens   1,62
Résultat (T.Rég)
Lens - Nantes
sam. 21 déc. • 17:00
Plus de 2,5 buts   1,75
Nombre total de buts (T.Rég)
Liverpool - Chelsea
sam. 21 déc. • 18:30
Inter Milan   1,80
Résultat (T.Rég)
Inter Milan - Genoa
dim. 22 déc. • 15:00
Cote totale 5,10
Mise 5,00 €
Gains potentiels 25,50 €`,x:{book:'Betclic',type:'Combiné',stake:5,total:5.1,gain:25.5,legs:[{event:'Lens – Nantes',pick:'Lens',odds:1.62},{event:'Liverpool – Chelsea',pick:'Plus de 2,5 buts',odds:1.75,market:'ou'},{event:'Inter Milan – Genoa',pick:'Inter Milan',odds:1.8}]}},

{id:'betclic-boost',tags:['simple','boost'],book:'Betclic',text:`Simple
Cote boostée
Real Madrid   1,85 2,20
Résultat (T.Rég)
Real Madrid - Séville
dim. 22 déc. • 21:00
Mise 10,00 €
Gains potentiels 22,00 €`,x:{book:'Betclic',type:'Simple',stake:10,total:2.2,gain:22,boost:true,legs:[{event:'Real Madrid – Séville',pick:'Real Madrid',odds:2.2}]}},

{id:'betclic-freebet',tags:['simple','freebet'],book:'Betclic',text:`Simple   Freebet
Monaco   1,85
Résultat (T.Rég)
Monaco - Lille
ven. 20 déc. • 21:00
Mise 5,00 €
Gains potentiels 4,25 €`,x:{book:'Betclic',type:'Simple',stake:5,total:1.85,gain:4.25,free:true,legs:[{event:'Monaco – Lille',pick:'Monaco',odds:1.85}]}},

{id:'betclic-multiboost',tags:['combine','boost'],book:'Betclic',text:`Combiné (2)
Arsenal   1,50
Résultat (T.Rég)
Arsenal - Everton
sam. 21 déc. • 16:00
Barcelone   1,40
Résultat (T.Rég)
Barcelone - Getafe
sam. 21 déc. • 18:30
Cote totale 2,10
Mise 20,00 €
Gains potentiels 42,00 €
Gains avec Multiboost 44,10 €`,x:{book:'Betclic',type:'Combiné',stake:20,total:2.1,gain:44.1,boost:true,legs:[{event:'Arsenal – Everton',pick:'Arsenal',odds:1.5},{event:'Barcelone – Getafe',pick:'Barcelone',odds:1.4}]}},

{id:'betclic-gagne',tags:['simple','statut'],book:'Betclic',text:`Simple
Gagné 18,50 €
Paris SG   1,85
Résultat (T.Rég)
Paris SG - Lyon
dim. 15 déc. • 20:45
Mise 10,00 €`,x:{book:'Betclic',type:'Simple',stake:10,total:1.85,gain:18.5,status:'won',legs:[{event:'Paris SG – Lyon',pick:'Paris SG',odds:1.85}]}},

{id:'betclic-cashout-effectue',tags:['simple','cashout'],book:'Betclic',text:`Simple
Cash out effectué 8,20 €
Marseille   2,30
Résultat (T.Rég)
Marseille - Rennes
dim. 15 déc. • 17:00
Mise 10,00 €
Gains potentiels 23,00 €`,x:{book:'Betclic',type:'Simple',stake:10,total:2.3,gain:23,status:'cashout',cash:8.2,legs:[{event:'Marseille – Rennes',pick:'Marseille',odds:2.3}]}},

{id:'betclic-betbuilder',tags:['betbuilder'],book:'Betclic',text:`Bet Builder
Paris SG - Marseille
dim. 22 déc. • 20:45
Paris SG
Résultat (T.Rég)
Plus de 2,5
Nombre total de buts (T.Rég)
Oui
Les 2 équipes marquent (T.Rég)
Cote 4,50
Mise 10,00 €
Gains potentiels 45,00 €`,x:{book:'Betclic',type:'Bet Builder',stake:10,total:4.5,gain:45,legs:[{event:'Paris SG – Marseille',pick:'Paris SG'},{event:'Paris SG – Marseille',pick:'Plus de 2,5'},{event:'Paris SG – Marseille',pick:'Oui',market:'btts'}]}},

{id:'winamax-simple',tags:['simple'],book:'Winamax',text:`WINAMAX
Pari simple
Football - Ligue 1
Lyon - Lens
Samedi 21 décembre - 17:00
Résultat
Lens
Cote 2,40
Mise
Gains potentiels
10,00 €
24,00 €`,x:{book:'Winamax',type:'Simple',stake:10,total:2.4,gain:24,legs:[{event:'Lyon – Lens',pick:'Lens',odds:2.4,market:'1n2',comp:'Ligue 1'}]}},

{id:'winamax-combine',tags:['combine'],book:'Winamax',text:`Winamax
Pari combiné
Ligue 1
Nice - Toulouse
Samedi 21 décembre - 19:00
Résultat
Nice
Cote 1,70
Premier League
Tottenham - Newcastle
Dimanche 22 décembre - 15:00
Les deux équipes marquent
Oui
Cote 1,65
Cote totale 2,81
Mise 10,00 €
Gains potentiels 28,10 €`,x:{book:'Winamax',type:'Combiné',stake:10,total:2.81,gain:28.1,legs:[{event:'Nice – Toulouse',pick:'Nice',odds:1.7,comp:'Ligue 1'},{event:'Tottenham – Newcastle',pick:'Oui',odds:1.65,market:'btts',comp:'Premier League'}]}},

{id:'winamax-boost',tags:['simple','boost'],book:'Winamax',text:`Winamax
Pari simple
Cote boostée
Ligue 1
Paris SG - Brest
Samedi 21 décembre - 21:00
Résultat
Paris SG
Cote 1,30 → 1,60
Mise 10,00 €
Gains potentiels 16,00 €`,x:{book:'Winamax',type:'Simple',stake:10,total:1.6,gain:16,boost:true,legs:[{event:'Paris SG – Brest',pick:'Paris SG',odds:1.6}]}},

{id:'winamax-freebet',tags:['simple','freebet'],book:'Winamax',text:`Winamax
Pari simple · Freebet
Serie A
Juventus - Lazio
Dimanche 22 décembre - 20:45
Résultat
Juventus
Cote 2,00
Mise 10,00 €
Gains potentiels 10,00 €`,x:{book:'Winamax',type:'Simple',stake:10,total:2,gain:10,free:true,legs:[{event:'Juventus – Lazio',pick:'Juventus',odds:2}]}},

{id:'winamax-cashout-propose',tags:['simple','cashout'],book:'Winamax',text:`Winamax
Pari simple
En cours
Bundesliga
Bayern Munich - Leipzig
Samedi 21 décembre - 18:30
Résultat
Bayern Munich
Cote 1,55
Mise 20,00 €
Gains potentiels 31,00 €
Cash Out 22,40 €`,x:{book:'Winamax',type:'Simple',stake:20,total:1.55,gain:31,status:'pending',cash:0,legs:[{event:'Bayern Munich – Leipzig',pick:'Bayern Munich',odds:1.55}]}},

{id:'winamax-tennis',tags:['simple','joueurs'],book:'Winamax',text:`Winamax
Pari simple
Tennis - ATP
Alcaraz - Sinner
Dimanche 22 décembre - 14:00
Vainqueur du match
Alcaraz
Cote 2,10
Mise 5,00 €
Gains potentiels 10,50 €`,x:{book:'Winamax',type:'Simple',stake:5,total:2.1,gain:10.5,legs:[{event:'Alcaraz – Sinner',pick:'Alcaraz',odds:2.1,sport:'Tennis',players:['Alcaraz','Sinner']}]}},

{id:'unibet-simple',tags:['simple'],book:'Unibet',text:`Unibet
Simple
Real Madrid - FC Barcelone
LaLiga · 21/12/2026 21:00
Résultat du match : Real Madrid
@ 2,05
Mise totale 20,00 €
Gains potentiels 41,00 €`,x:{book:'Unibet',type:'Simple',stake:20,total:2.05,gain:41,legs:[{event:'Real Madrid – FC Barcelone',pick:'Real Madrid',odds:2.05,market:'1n2',comp:'LaLiga'}]}},

{id:'unibet-combine',tags:['combine'],book:'Unibet',text:`Unibet
Combiné
Lille - Lyon
Ligue 1 · 21/12/2026 21:00
Double chance : Lille ou Match nul
@ 1,45
Milan AC - Naples
Serie A · 22/12/2026 20:45
Total de buts : Plus de 2,5
@ 1,90
Cote totale 2,76
Mise totale 10,00 €
Gains potentiels 27,60 €`,x:{book:'Unibet',type:'Combiné',stake:10,total:2.76,gain:27.6,legs:[{event:'Lille – Lyon',pick:'Lille ou Match nul',odds:1.45,market:'dc'},{event:'Milan AC – Naples',pick:'Plus de 2,5',odds:1.9,market:'ou'}]}},

{id:'unibet-superboost',tags:['simple','boost'],book:'Unibet',text:`Unibet
Simple · Super Boost
Manchester City - Liverpool
Premier League · 21/12/2026 18:30
Buteur : Erling Haaland
@ 2,50
Mise totale 10,00 €
Gains potentiels 25,00 €`,x:{book:'Unibet',type:'Simple',stake:10,total:2.5,gain:25,boost:true,legs:[{event:'Manchester City – Liverpool',pick:'Erling Haaland',odds:2.5,market:'scorer',players:['Erling Haaland']}]}},

{id:'unibet-pari-gratuit',tags:['simple','freebet'],book:'Unibet',text:`Unibet
Simple
Pari gratuit
Toulouse - Montpellier
Top 14 · 21/12/2026 16:30
Vainqueur du match : Toulouse
@ 1,40
Mise totale 5,00 €
Gains potentiels 2,00 €`,x:{book:'Unibet',type:'Simple',stake:5,total:1.4,gain:2,free:true,legs:[{event:'Toulouse – Montpellier',pick:'Toulouse',odds:1.4,sport:'Rugby'}]}},

{id:'generique-parions',tags:['simple','generique'],book:'Parions Sport',text:`Parions Sport
Simple
Rennes - Nantes
Ligue 1 21/12 21:00
Rennes
2,05
Mise 10,00 €
Gains potentiels 20,50 €`,x:{book:'Parions Sport',type:'Simple',stake:10,total:2.05,gain:20.5,legs:[{event:'Rennes – Nantes',pick:'Rennes',odds:2.05}]}},

{id:'incomplet-sans-mise',tags:['incomplet'],book:'Betclic',text:`Simple
Paris SG   1,85
Résultat (T.Rég)
Paris SG - Marseille
dim. 22 déc. • 20:45`,x:{book:'Betclic',type:'Simple',stake:0,total:1.85,gain:0,legs:[{event:'Paris SG – Marseille',pick:'Paris SG',odds:1.85}]}},

{id:'incomplet-sans-cote',tags:['incomplet'],book:'',text:`Simple
Lyon - Lens
Résultat
Lens
Mise 10,00 €`,x:{book:'',type:'Simple',stake:10,total:0,gain:0,legs:[]}},

{id:'bruit-ocr-sombre',tags:['simple','bruit'],book:'Betclic',text:`© Simple
Paris SG    1.85 >
| Résultat (T.Rég)
Paris SG - Marseille _
dim. 22 déc. • 20:45
Mise 10,00€
Gains potentiels 18,50 €`,x:{book:'Betclic',type:'Simple',stake:10,total:1.85,gain:18.5,legs:[{event:'Paris SG – Marseille',pick:'Paris SG',odds:1.85}]}},

{id:'colonnes-une-ligne',tags:['simple'],book:'Winamax',text:`Winamax
Pari simple
Ligue 1
Lille - Monaco
Samedi 21 décembre - 21:00
Résultat
Monaco
Cote 2,60
Mise 10,00 €   Gains potentiels 26,00 €`,x:{book:'Winamax',type:'Simple',stake:10,total:2.6,gain:26,legs:[{event:'Lille – Monaco',pick:'Monaco',odds:2.6}]}},
];

/* tickets sur plusieurs captures : `parts` sont les captures dans l'ordre */
module.exports.multi=[
{id:'betclic-combine-4-en-2-captures',parts:[`Combiné (4)
En cours
Lens   1,62
Résultat (T.Rég)
Lens - Nantes
sam. 21 déc. • 17:00
Plus de 2,5 buts   1,75
Nombre total de buts (T.Rég)
Liverpool - Chelsea
sam. 21 déc. • 18:30`,`Plus de 2,5 buts   1,75
Nombre total de buts (T.Rég)
Liverpool - Chelsea
sam. 21 déc. • 18:30
Inter Milan   1,80
Résultat (T.Rég)
Inter Milan - Genoa
dim. 22 déc. • 15:00
Bayern Munich   1,40
Résultat (T.Rég)
Bayern Munich - Mayence
dim. 22 déc. • 17:30
Cote totale 7,14
Mise 5,00 €
Gains potentiels 35,70 €`],x:{same:true,type:'Combiné',stake:5,total:7.14,gain:35.7,legs:4}},
{id:'deux-tickets-differents',parts:[`Simple
Paris SG   1,85
Résultat (T.Rég)
Paris SG - Marseille
dim. 22 déc. • 20:45
Mise 10,00 €
Gains potentiels 18,50 €`,`Simple
Lens   2,10
Résultat (T.Rég)
Lens - Lille
sam. 21 déc. • 17:00
Mise 5,00 €
Gains potentiels 10,50 €`],x:{same:false}},
{id:'betbuilder-2-captures',parts:[`Bet Builder
Paris SG - Marseille
dim. 22 déc. • 20:45
Paris SG
Résultat (T.Rég)
Plus de 2,5
Nombre total de buts (T.Rég)`,`Plus de 2,5
Nombre total de buts (T.Rég)
Kylian Mbappé
Buteur (T.Rég)
Cote 6,20
Mise 5,00 €
Gains potentiels 31,00 €`],x:{same:true,type:'Bet Builder',stake:5,total:6.2,gain:31,legs:3}},
];
