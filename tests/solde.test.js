/* Argent, doublons et confirmation avant enregistrement, dans la vraie appli (mode démo, données fictives) : node tests/solde.test.js */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f))});
let bad=0,n=0;const ok=(c,m,x)=>{n++;if(!c){bad++;console.log('ÉCHEC',m,x??'')}};
(async()=>{
 await new Promise(r=>srv.listen(0,r));const U=`http://localhost:${srv.address().port}/`,b=await chromium.launch(),c=await b.newContext({serviceWorkers:'block',locale:'fr-FR',timezoneId:'Europe/Paris',reducedMotion:'reduce',viewport:{width:390,height:844}}),g=await c.newPage(),errs=[];
 g.on('pageerror',e=>errs.push(e.message));await g.goto(U);await g.evaluate(()=>{sessionStorage.setItem('bankroll.demo','1');localStorage.setItem('bankroll.demo.v1',JSON.stringify({bets:[],moves:[],cfg:{start:0,goal:0}}))});await g.reload();await g.waitForFunction(()=>window.BR?.store&&window.BRM?.fixBalance);
 const E=(f,a)=>g.evaluate(f,a),w=t=>g.waitForTimeout(t||120);
 const set=(bets,cfg={},moves=[])=>E(([b,c,m])=>BR.replaceAll({bets:b.map((x,i)=>({id:'t'+i,ts:i+1,date:BR.today(),book:'Betclic',sport:'Football',event:'Match '+i+' – Test',pick:'x',type:'Simple',cash:0,note:'',status:'pending',...x})),moves:m.map((x,i)=>({id:'m'+i,ts:i,date:BR.today(),note:'',...x})),cfg:{start:0,goal:0,lim:{},pause:0,...c}}),[bets,cfg,moves]);
 const T=()=>E(()=>{const t=BR.totals();return{bank:t.bank,avail:t.avail,pr:t.pr,real:t.realPr,fb:t.fbPr,roi:t.roi,pend:t.pend}});

 // scénario complet calculé à la main : 100 + 20 − 15 + 12 = 117, dont 10 en jeu
 await set([{stake:10,odds:2,status:'pending'},{stake:10,odds:2,status:'won'},{stake:5,odds:3,status:'lost'},{stake:8,odds:2,status:'void'},{stake:10,odds:2,status:'won',freebet:true},{stake:10,odds:2,status:'lost',freebet:true},{stake:10,odds:3,status:'cashout',cash:7}],{start:100},[{type:'dep',amt:20},{type:'wd',amt:15}]);
 let t=await T();ok(t.bank===117&&t.avail===107&&t.pr===12&&t.real===2&&t.fb===10&&Math.abs(t.roi-8)<1e-9,'scénario complet',t);
 // centimes : retours arrondis comme chez le bookmaker
 await set([{stake:8.05,odds:3.5,status:'won'}]);t=await T();ok(t.pr===20.13,'8,05 × 3,50 = 28,18',t.pr);
 await set([{stake:8.18,odds:3.32,status:'won'}]);t=await T();ok(t.pr===18.98,'8,18 × 3,32 = 27,16',t.pr);
 await set(Array.from({length:300},()=>({stake:.1,odds:1.1,status:'won'})));t=await T();ok(t.avail===3,'300 petits gains : aucun centime perdu',t.avail);
 await set([{stake:.1,odds:2,status:'lost'},{stake:.2,odds:2,status:'lost'}],{start:.3});t=await T();ok(t.avail===0&&await E(()=>BR.$('hBank').textContent)==='0,00 €','0,30 − 0,10 − 0,20 = 0');
 // combiné partiellement annulé
 const C=[[[['won',2],['void',1.5],['won',3]],0,50,'une annulée : cote 6'],[[['won',2],['cancel',1.5],['won',3]],9.9,56,'annulée avec cote du bookmaker : 9,90 / 1,50'],[[['void',2],['void',3]],0,0,'tout annulé : remboursé'],[[['won',2],['lost',3],['void',2]],0,-10,'une perdue']];
 for(const [L,man,exp,m] of C){
  const p=await E(([L,man])=>{const b=BR.normalize({id:'c',type:'Combiné',stake:10,odds:1,oddsManual:man,legs:L.map(([st,o],i)=>({id:'l'+i,event:'A'+i+' – B',pick:'x',odds:o,st,sport:'Football'}))});return BR.profit(b)},[L,man]);ok(p===exp,'combiné · '+m,p)}

 // import : une capture sans preuve de placement demande une confirmation, et rien n'est écrit avant
 const TK=(st,extra='')=>`Betclic\nSimple\n${st}\nMarseille   2,15\nRésultat (T.Rég)\nMarseille - Lyon\ndim. 20 déc. • 20:45\nMise 10,00 €\nGains potentiels 21,50 €\n${extra}`;
 const imp=(txt,o={})=>E(([txt,o])=>{BR.openAdd();const A=BR.ADD;A.res=txt.map(x=>({T:Object.assign(BR.parseTicket(x),o),thumb:'',sharp:999,text:1,raw:x}));A.merge=false;BR.buildTickets();A.tk.forEach(E=>{if(!E.date)E.date=BR.today()});BR.addStep('review');BR.renderReview()},[txt,o]);
 const save=()=>g.click('#rvSave').then(()=>w());const N=()=>E(()=>BR.bets.length),dlg=()=>E(()=>document.querySelector('#dlg[open] h2')?.textContent||'');const shut=()=>E(()=>{BR.ADD.run++;document.querySelectorAll('dialog[open]').forEach(d=>d.close())});
 await set([],{start:100});await imp([TK('En cours')]);const s0=(await T()).avail,lbl=()=>E(()=>BR.$('rvSave').textContent);ok(await N()===0&&(await T()).avail===s0&&/bien placé/.test(await lbl()),'rien d’enregistré avant le bouton « Je l’ai bien placé »',await lbl());
 await g.click('#rvForm');await w(900);ok(await N()===0&&/bien placé/.test(await E(()=>BR.$('fSubmit').textContent)),'« Formulaire complet » demande aussi la confirmation');await shut();await imp([TK('En cours')]);
 await save();ok(await N()===1&&(await T()).avail===90,'confirmé : un pari, −10 €',await T());await shut();
 // même ticket importé une deuxième fois, avec une autre écriture du match
 await imp([TK('En cours').replace('Marseille - Lyon','MARSEILLE – LYON')]);await save();ok(/déjà enregistré/.test(await dlg()),'deuxième import : doublon signalé',await dlg());await E(()=>BR.$('dlgNo').click());await w(300);ok(await N()===1,'refus : aucun doublon');await shut();
 // deux fois le même ticket dans un seul import
 await set([]);await imp([TK('En cours'),TK('En cours')]);await save();ok(await N()===0&&!await dlg(),'plusieurs tickets : case à cocher exigée');await g.check('#rvSure');await save();ok(/déjà enregistré/.test(await dlg()),'doublon dans le même import');await E(()=>BR.$('dlgNo').click());await w(300);await shut();
 // capture du résultat d'un pari en cours : mise à jour, pas de nouveau pari
 await set([]);await imp([TK('En cours')]);await save();await shut();await imp([TK('Gagné')],{status:'won',kind:''});await save();await w();ok(await N()===1&&await E(()=>BR.bets[0].status)==='won'&&(await T()).pr===11.5,'résultat importé : pari mis à jour',await E(()=>BR.bets));await shut();
 // coupon non validé et carte partagée : confirmation propre au ticket
 for(const k of['draft','share']){await set([]);await imp([TK('')],{kind:k});ok(/bien placé/.test(await lbl()),k+' : le bouton demande la confirmation');await save();ok(await N()===1,k+' : enregistré après confirmation');await shut();
  await set([]);await imp([TK(''),TK('').replace('Marseille - Lyon','Lens - Nice')],{kind:k});await save();ok(await N()===0,k+' ×2 : confirmation exigée');await g.check('#rvAll');await save();ok(await N()===2,k+' ×2 : enregistrés après confirmation');await shut()}
 // double appui sur Enregistrer
 await set([]);await imp([TK('En cours')]);await E(()=>{BR.$('rvSave').click();BR.$('rvSave').click()});await w(300);ok(await N()===1,'double appui : un seul pari');await shut();

 // sauvegarde puis restauration : mêmes montants
 await set([{stake:8.05,odds:3.5,status:'won'},{stake:5,odds:2,status:'pending'}],{start:50,lim:{week:20}},[{type:'dep',amt:12.34}]);const A=await T();const d=await E(()=>({bets:BR.bets,moves:BR.moves,cfg:BR.cfg}));await set([]);await E(d=>BR.replaceAll(JSON.parse(JSON.stringify(d))),d);ok(JSON.stringify(await T())===JSON.stringify(A)&&await E(()=>BR.lim().week)===20,'sauvegarde restaurée à l’identique');
 // changement de jour : minuit passé à Paris, la date suit l'heure locale
 const c2=await b.newContext({serviceWorkers:'block',timezoneId:'Europe/Paris'}),h=await c2.newPage();await h.clock.setFixedTime(new Date('2027-01-01T23:30:00Z'));await h.goto(U);ok(await h.evaluate(()=>BR.today())==='2027-01-02','00 h 30 à Paris : le jour est le 2');
 ok(!errs.length,'aucune erreur dans la page',errs);
 console.log(`solde : ${n-bad}/${n} vérifications`+(bad?'':' OK'));await b.close();srv.close();process.exit(bad?1:0);
})();
