/* Mizlio : « Corriger mon solde » et limite de pertes de la semaine sur l'accueil. */
(()=>{
const M=window.BRM;if(!M)return;
const B=M.B,$=B.$;

/* écart à enregistrer pour que le solde affiché devienne exactement le vrai montant */
const gap=v=>+(v-B.totals().avail).toFixed(4);
const parse=s=>{const t=String(s).replace(/[\s€]/g,'').replace(',','.');return/^-?\d+(\.\d{1,2})?$/.test(t)?+t:null};

M.fixBalance=()=>{
 if(!B.store)return B.toast('Chargement en cours…');
 if(B.ui.hide)return B.toast('Affiche d’abord tes montants avec l’œil');
 const t=B.totals(),d=M.sheet('fixDlg','Corriger mon solde',{foot:true});
 d.body.innerHTML=`<div class="stack"><div class="fixD"><span>Solde affiché</span><b class="tnum">${B.money(t.avail)}</b></div>
 ${t.pn?`<p class="hint">${B.money(t.pend)} en jeu sur ${t.pn} ticket${t.pn>1?'s':''} en cours, déjà retirés de ce solde.</p>`:''}
 <label class="fld big-in"><span>Vrai montant (€)</span><input id="fixV" type="text" inputmode="decimal" placeholder="0,00" autocomplete="off"></label>
 <div class="fixD" id="fixG" hidden><span>Écart</span><b class="tnum"></b></div>
 <div class="fixR" id="fixR" role="radiogroup" aria-label="Raison de l’écart" hidden>
  <label><input type="radio" name="fixK" value="bet"><span><b>J’ai perdu des tickets</b><small>Compte dans ton bénéfice et tes statistiques.</small></span></label>
  <label><input type="radio" name="fixK" value="adj"><span><b>Simple ajustement</b><small>Change le solde, pas tes statistiques de tickets.</small></span></label></div>
 <p class="hint" id="fixUp" hidden>Ton solde augmente avec un simple ajustement. Si c’est un ticket gagné, ajoute plutôt le ticket pour qu’il compte dans tes statistiques.</p></div>`;
 d.foot.innerHTML='<button type="button" class="btn pri full" id="fixOk" disabled>Corriger</button>';
 const val=()=>parse($('fixV').value),kind=()=>d.body.querySelector('[name=fixK]:checked')?.value;
 const paint=()=>{const v=val(),g=v==null?0:gap(v),on=v!=null&&Math.abs(g)>=.005;
  $('fixG').hidden=!on;$('fixG').querySelector('b').textContent=B.smoney(g);$('fixG').querySelector('b').className='tnum '+B.cls(g);
  $('fixR').hidden=!(on&&g<0);$('fixUp').hidden=!(on&&g>0);
  $('fixOk').disabled=!on||(g<0&&!kind());$('fixOk').textContent=on&&!$('fixOk').disabled?`Passer mon solde à ${B.eur(v)}`:v!=null&&!on?'Ton solde est déjà juste':'Corriger'};
 d.body.oninput=d.body.onchange=paint;
 $('fixV').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!$('fixOk').disabled)$('fixOk').click();else $('fixV').blur()}};
 $('fixOk').onclick=()=>{const v=val();if(v==null)return;const g=gap(v);if(Math.abs(g)<.005)return;$('fixOk').disabled=true;
  const id=B.uid(),ts=Date.now(),date=B.today();let undo;
  if(g<0&&kind()==='bet'){B.store.saveBet({id,ts,date,adj:true,book:'',sport:'',event:'Paris perdus',pick:'Sans détail',type:'Simple',market:'other',odds:1,stake:-g,cash:0,status:'lost',hist:[],note:'Saisi avec « Corriger mon solde »'});undo=()=>B.store.delBet(id)}
  else{B.store.saveMove({id,ts,date,adj:true,type:g<0?'wd':'dep',amt:Math.abs(g),note:'Correction du solde'});undo=()=>B.store.delMove(id)}
  B.closeSheet(d);M.haptic();M.undo(`Solde corrigé : ${B.money(v)}`,undo,8000)};
 M.open(d);setTimeout(()=>$('fixV')?.focus(),80);
};

/* limite de pertes de la semaine */
function setLim(){
 const cur=+B.lim().week||0,d=M.sheet('limDlg','Limite de la semaine',{foot:true});
 d.body.innerHTML=`<div class="stack"><p class="hint">Combien acceptes-tu de perdre au maximum du lundi au dimanche ? L’accueil te montrera ce qu’il reste.</p>
 <label class="fld big-in"><span>Pertes maximum par semaine (€)</span><input id="lwV" type="text" inputmode="decimal" placeholder="Montant" autocomplete="off" value="${cur?B.dec(cur).replace(',00',''):''}"></label>
 <p class="hint">Mizlio te prévient, mais ne bloque pas ton bookmaker. Tu peux aussi fixer une limite de dépôt directement sur ton compte Betclic.</p></div>`;
 d.foot.innerHTML='<button type="button" class="btn pri full" id="lwOk">Enregistrer</button>';
 $('lwOk').onclick=()=>{const v=parse($('lwV').value);if(!(v>0)){$('lwV').focus();return B.toast('Indique un montant')}B.store.saveCfg({...B.cfg,lim:{...B.lim(),week:v}});B.closeSheet(d);B.toast('Limite enregistrée')};
 M.open(d);setTimeout(()=>$('lwV')?.focus(),80);
}
function renderLim(){
 const el=$('limCard');if(!el)return;
 const U=B.limUse().find(x=>x.k==='week'),P=B.paused(),bad=B.alerts().filter(a=>a.lvl==='danger'&&!/^Limite/.test(a.t)),ask=!U&&B.bets.length>0&&!B.ui.limLater;
 el.hidden=!U&&!P&&!bad.length&&!ask;if(el.hidden){el.innerHTML='';return}
 el.innerHTML=`${P?`<div class="pz"><b>Pause en cours</b><span class="tnum" data-left>${B.leftTxt(B.cfg.pause-Date.now())}</span></div>`:''}
 ${U?`<button type="button" class="limb" data-limset aria-label="Modifier ma limite">${B.limBars([U])}</button>`:''}
 ${bad.length?`<a class="al-mini r" href="#budget">${B.ic('target')}<span>${B.esc(bad[0].t)}${bad.length>1?` · ${bad.length-1} autre${bad.length>2?'s':''}`:''}</span></a>`:''}
 ${ask?`<h3>Fixe ta limite de pertes</h3><p class="hint" style="margin-top:4px">Choisis un maximum par semaine et vois ici ce qu’il te reste.</p><div class="lmr"><button type="button" class="btn pri sm" data-limset>Choisir ma limite</button><button type="button" class="lnk" data-limlater>Plus tard</button></div>`:''}`;
}
document.addEventListener('click',e=>{if(document.querySelector('.dash.edit'))return;if(e.target.closest('[data-limset]'))setLim();else if(e.target.closest('[data-limlater]')){B.ui.limLater=1;B.saveUi();B.render();B.toast('Tu peux la fixer dans Plus, puis Budget')}});
/* avant les autres modules : l'accueil masque les blocs vides juste après */
(B.HOOK.render||(B.HOOK.render=[])).unshift(t=>{renderLim();return t});
B.render();
})();
