/* Espace amis privé (Supabase, chargé à la demande). Pas de classement, pas de copie de paris, montants masqués par défaut. */
(()=>{
const M=window.BRM,B=M.B,$=B.$,esc=B.esc;
const AV=['blue','green','violet','orange','pink','teal','slate','gold'];
const AVC={blue:'#4955dc',green:'#14895a',violet:'#7446d8',orange:'#c35a12',pink:'#cc3570',teal:'#0f7c86',slate:'#4b5565',gold:'#9a6b00'};
const RX=[['bravo','Bravo'],['top','Bien vu'],['dommage','Dommage'],['vu','Vu']];
const ERR={'invalid code':'Code d’invitation invalide.','profile required':'Crée d’abord ton profil.','group full':'Ce groupe est complet (50 membres).','too many groups':'Tu fais déjà partie de 20 groupes.','admin only':'Réservé aux administrateurs.','last admin':'Le groupe doit garder au moins un administrateur.'};
async function api(path,o={}){
 if(!navigator.onLine)throw new Error('Hors connexion : réessaie une fois connecté.');
 const t=await B.token();if(!t)throw new Error('Session expirée : reconnecte-toi dans Réglages.');
 const r=await fetch(B.SB+'/rest/v1/'+path,{method:o.method||'GET',headers:{apikey:B.SBK,Authorization:'Bearer '+t,'Content-Type':'application/json',Prefer:o.prefer||'return=representation'},body:o.body?JSON.stringify(o.body):undefined});
 if(!r.ok){let m='';try{const j=await r.json();m=j.message||j.hint||''}catch{}const k=Object.keys(ERR).find(k=>m.includes(k));throw new Error(k?ERR[k]:`Erreur serveur (${r.status})`)}
 return r.status===204?null:r.json().catch(()=>null);
}
const rpc=(f,body)=>api('rpc/'+f,{method:'POST',body});
const uid=()=>B.auth?.uid;
const S={me:null,groups:[],g:null,tab:'feed',profiles:{},blocks:[]};
const av=(p,sz='')=>{const n=p?.pseudo||'?';return`<span class="fav ${sz}" style="--c:${AVC[p?.avatar]||AVC.slate}" aria-hidden="true">${esc(n.slice(0,2).toUpperCase())}</span>`};
let D;
function sheet(title){D=M.sheet('frDlg',title,{back:true});D.querySelector('[data-back]').onclick=()=>S.g?(S.g=null,home()):B.closeSheet(D);return D}
const busy=html=>{D.body.innerHTML=`<div class="frB">${html||'Chargement…'}</div>`};
const fail=e=>{D.body.innerHTML=`<div class="frE"><p>${esc(e.message||e)}</p><button type="button" class="btn sm" id="frRetry">Réessayer</button></div>`;$('frRetry').onclick=()=>S.g?group(S.g):home()};
async function open(code){
 sheet('Espace amis');M.open(D);
 if(B.DEMO){D.body.innerHTML='<p class="hint">L’espace amis utilise ton compte en ligne : il n’est pas disponible en mode démo.</p>';return}
 if(!B.auth){D.body.innerHTML=`<div class="frE"><p>Pour rejoindre ou créer un groupe privé, connecte-toi d’abord (Réglages › Synchronisation).</p><a class="btn pri sm" href="#reglages" id="frLog">Aller aux réglages</a></div>`;$('frLog').onclick=()=>B.closeSheet(D);if(code)M.save('joinCode',code);return}
 busy();
 try{const p=await api(`bankroll_profiles?user_id=eq.${uid()}&select=*`);S.me=p[0]||null}catch(e){return fail(e)}
 if(!S.me)return profile(code);
 code=code||M.store('joinCode','');if(code){M.save('joinCode','');try{const g=await rpc('bankroll_join_group',{p_code:code});B.toast('Groupe rejoint');return group(g)}catch(e){B.toast(e.message)}}
 home();
}
function profile(code){
 D.querySelector('h2').textContent='Ton profil';
 const p=S.me||{pseudo:'',avatar:'blue'};let a=p.avatar;
 D.body.innerHTML=`<p class="hint" style="margin-bottom:12px">Tes amis ne voient que ce pseudonyme et cette couleur, jamais ton adresse e-mail.</p>
 <label class="fld"><span>Pseudonyme</span><input id="frPs" maxlength="24" value="${esc(p.pseudo)}" autocomplete="nickname"></label>
 <div class="fld"><span>Avatar</span><div class="frAv" role="radiogroup">${AV.map(c=>`<button type="button" role="radio" data-av="${c}" aria-checked="${c===a}" aria-label="${c}" style="--c:${AVC[c]}"></button>`).join('')}</div></div>
 <button type="button" class="btn pri full" id="frPsOk" style="margin-top:14px">Enregistrer</button>`;
 D.body.querySelector('.frAv').onclick=e=>{const b=e.target.closest('[data-av]');if(!b)return;a=b.dataset.av;D.body.querySelectorAll('[data-av]').forEach(x=>x.setAttribute('aria-checked',x===b))};
 $('frPsOk').onclick=async()=>{const ps=$('frPs').value.trim();if(ps.length<2)return B.toast('Pseudonyme trop court');
  try{const r=await api('bankroll_profiles',{method:'POST',body:{user_id:uid(),pseudo:ps,avatar:a,updated_at:new Date().toISOString()},prefer:'return=representation,resolution=merge-duplicates'});S.me=r[0];B.toast('Profil enregistré');code?open(code):home()}catch(e){B.toast(e.message)}};
}
async function home(){
 S.g=null;D.querySelector('h2').textContent='Espace amis';D.querySelector('[data-back]').hidden=true;busy();
 try{S.groups=await api(`bankroll_members?user_id=eq.${uid()}&select=group_id,role,bankroll_groups(name)`)}catch(e){return fail(e)}
 D.body.innerHTML=`<div class="frMe">${av(S.me,'lg')}<div class="grow"><b>${esc(S.me.pseudo)}</b><small>Ton profil visible par tes groupes</small></div><button type="button" class="btn sm" id="frEdit">Modifier</button></div>
 <div class="grp">Mes groupes</div><div class="list">${S.groups.length?S.groups.map(m=>`<a href="#" data-g="${m.group_id}"><span class="ico b">${M.ic('users')}</span><div class="grow"><div class="t1">${esc(m.bankroll_groups?.name||'Groupe')}</div><div class="t2">${m.role==='admin'?'Administrateur':'Membre'}</div></div>${B.ic('chev','chev')}</a>`).join(''):'<div class="li"><div class="grow t2">Aucun groupe pour l’instant.</div></div>'}</div>
 <div class="two" style="margin-top:14px"><button type="button" class="btn pri" id="frNew">Créer un groupe</button><button type="button" class="btn" id="frJoin">Rejoindre</button></div>
 <p class="hint" style="margin-top:14px">Les groupes sont privés : seuls leurs membres voient les tickets que tu choisis de partager. Les montants restent masqués sauf si tu les affiches ticket par ticket.</p>`;
 $('frEdit').onclick=()=>profile();
 D.body.querySelectorAll('[data-g]').forEach(a=>a.onclick=e=>{e.preventDefault();group(a.dataset.g)});
 $('frNew').onclick=async()=>{if(!await B.ask('Nouveau groupe','<label class="fld"><span>Nom du groupe</span><input id="frGN" maxlength="40" placeholder="Ex. Les potes du foot"></label>','Créer'))return;const n=($('frGN')?.value||'').trim();if(n.length<2)return B.toast('Nom trop court');try{const g=await rpc('bankroll_create_group',{p_name:n});group(g)}catch(e){B.toast(e.message)}};
 $('frJoin').onclick=async()=>{if(!await B.ask('Rejoindre un groupe','<label class="fld"><span>Code d’invitation</span><input id="frGC" maxlength="12" autocapitalize="characters" placeholder="Ex. 9A3C60D7E2"></label>','Rejoindre'))return;const c=($('frGC')?.value||'').trim();if(!c)return;try{const g=await rpc('bankroll_join_group',{p_code:c});B.toast('Groupe rejoint');group(g)}catch(e){B.toast(e.message)}};
}
async function group(g){
 S.g=g;D.querySelector('[data-back]').hidden=false;busy();
 try{
  const [gr,mem,bl]=await Promise.all([api(`bankroll_groups?id=eq.${g}&select=*`),api(`bankroll_members?group_id=eq.${g}&select=user_id,role,stats_consent,joined_at&order=joined_at`),api(`bankroll_blocks?select=blocked`)]);
  if(!gr[0]){B.toast('Groupe introuvable');return home()}
  S.grp=gr[0];S.mem=mem;S.blocks=bl.map(x=>x.blocked);S.admin=mem.some(m=>m.user_id===uid()&&m.role==='admin');
  const ps=await api(`bankroll_profiles?user_id=in.(${mem.map(m=>m.user_id).join(',')})&select=*`);ps.forEach(p=>S.profiles[p.user_id]=p);
 }catch(e){return fail(e)}
 D.querySelector('h2').textContent=S.grp.name;
 D.body.innerHTML=`<div class="seg frTabs" role="tablist">${[['feed','Fil'],['members','Membres'],['stats','Statistiques']].map(([k,l])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${S.tab===k}" aria-pressed="${S.tab===k}">${l}</button>`).join('')}</div><div id="frTab"></div>`;
 D.body.querySelector('.frTabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;S.tab=b.dataset.tab;D.body.querySelectorAll('[data-tab]').forEach(x=>{x.setAttribute('aria-selected',x===b);x.setAttribute('aria-pressed',x===b)});tab()};
 tab();
}
function tab(){({feed,members,stats})[S.tab]()}
const nm=u=>S.profiles[u]?.pseudo||'Membre';
function ticketH(t,show){
 const legs=t.legs||[];
 return`<div class="frT"><div class="frTh"><span>${esc([t.sport,t.book,legs.length?`Combiné · ${legs.length} sélections`:''].filter(Boolean).join(' · '))}</span>${t.status&&t.status!=='pending'?`<span class="badge ${esc(t.status)}">${esc(B.STL[t.status]||'')}</span>`:'<span class="badge pending">En cours</span>'}</div>
 <b>${esc(legs.length?legs.map(l=>l.event).join(' · '):t.event||'')}</b>${t.pick?`<small>${esc(t.pick)}</small>`:''}
 ${legs.length?`<ol class="legs">${legs.map(l=>`<li class="ls-${esc(l.st||'pending')}"><i></i><span>${esc(l.event||'')}</span><small>${esc(l.pick||'')}</small><b class="tnum">${l.odds?B.dec(l.odds):''}</b></li>`).join('')}</ol>`:''}
 <div class="frTf"><span>Cote <b class="tnum">${t.odds?B.dec(t.odds):'–'}</b></span>${show&&t.stake!=null?`<span>Mise <b class="tnum">${B.eur(t.stake)}</b></span>`:'<span class="mut">Montants masqués</span>'}</div></div>`;
}
async function feed(){
 const box=$('frTab');box.innerHTML='<div class="frB">Chargement…</div>';
 let sh,rx,cm;
 try{sh=await api(`bankroll_shares?group_id=eq.${S.g}&select=*&order=created_at.desc&limit=50`);const ids=sh.map(s=>s.id).join(',');
  [rx,cm]=ids?await Promise.all([api(`bankroll_reactions?share_id=in.(${ids})&select=*`),api(`bankroll_comments?share_id=in.(${ids})&select=*&order=created_at`)]):[[],[]]}catch(e){box.innerHTML=`<p class="frE">${esc(e.message)}</p>`;return}
 box.innerHTML=`<button type="button" class="btn pri full" id="frShare">${M.ic('share')}Partager un de mes tickets</button>
 ${sh.length?sh.map(s=>{const mine=s.user_id===uid(),R=rx.filter(r=>r.share_id===s.id),C=cm.filter(c=>c.share_id===s.id);
  return`<article class="frS" data-s="${s.id}"><div class="frSh">${av(S.profiles[s.user_id])}<div class="grow"><b>${esc(nm(s.user_id))}</b><small>${B.fmtD(s.created_at.slice(0,10))}</small></div>${mine||S.admin?`<button type="button" class="ib" data-del="${s.id}" aria-label="Supprimer ce partage">${M.ic('trash')}</button>`:''}${mine?'':`<button type="button" class="ib" data-blk="${s.user_id}" aria-label="Bloquer ${esc(nm(s.user_id))}">${M.ic('shield')}</button>`}</div>
  ${ticketH(s.ticket,s.show_amount)}
  <div class="frR">${RX.map(([k,l])=>{const n=R.filter(r=>r.kind===k).length,me=R.some(r=>r.kind===k&&r.user_id===uid());return`<button type="button" class="chip" data-rx="${k}" aria-pressed="${me}">${l}${n?`<small>${n}</small>`:''}</button>`}).join('')}</div>
  <div class="frC">${C.map(c=>`<div class="frCm"><b>${esc(nm(c.user_id))}</b> ${esc(c.body)}${c.user_id===uid()||S.admin?`<button type="button" class="lnk2" data-dc="${c.id}" aria-label="Supprimer le commentaire">Supprimer</button>`:''}</div>`).join('')}
  <form class="frCf" data-cf="${s.id}"><input maxlength="500" placeholder="Commenter…" aria-label="Commentaire"><button type="submit" class="btn sm">Envoyer</button></form></div></article>`}).join(''):'<p class="hint" style="margin-top:14px">Aucun ticket partagé pour l’instant.</p>'}`;
 $('frShare').onclick=pickTicket;
 box.onclick=async e=>{
  const x=e.target.closest('[data-rx]');if(x){const s=x.closest('[data-s]').dataset.s,on=x.getAttribute('aria-pressed')==='true';try{on?await api(`bankroll_reactions?share_id=eq.${s}&user_id=eq.${uid()}&kind=eq.${x.dataset.rx}`,{method:'DELETE'}):await api('bankroll_reactions',{method:'POST',body:{share_id:s,kind:x.dataset.rx}});M.haptic();feed()}catch(err){B.toast(err.message)}return}
  const d=e.target.closest('[data-del]');if(d&&await B.ask('Supprimer ce partage ?','<p class="hint">Le ticket et ses commentaires disparaîtront du groupe. Ton pari reste dans ton historique.</p>','Supprimer',true)){try{await api(`bankroll_shares?id=eq.${d.dataset.del}`,{method:'DELETE'});feed()}catch(err){B.toast(err.message)}return}
  const dc=e.target.closest('[data-dc]');if(dc){try{await api(`bankroll_comments?id=eq.${dc.dataset.dc}`,{method:'DELETE'});feed()}catch(err){B.toast(err.message)}return}
  const bk=e.target.closest('[data-blk]');if(bk&&await B.ask(`Bloquer ${esc(nm(bk.dataset.blk))} ?`,'<p class="hint">Tu ne verras plus ses tickets ni ses commentaires. Tu pourras le débloquer depuis l’onglet Membres.</p>','Bloquer',true)){try{await api('bankroll_blocks',{method:'POST',body:{blocked:bk.dataset.blk}});B.toast('Utilisateur bloqué');feed()}catch(err){B.toast(err.message)}}
 };
 box.querySelectorAll('[data-cf]').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const v=f.querySelector('input').value.trim();if(!v)return;try{await api('bankroll_comments',{method:'POST',body:{share_id:f.dataset.cf,body:v}});feed()}catch(err){B.toast(err.message)}});
}
/* le ticket partagé ne contient que ce que l'utilisateur choisit : jamais d'identifiant interne ni de note */
function cleanTicket(b,show){
 const t={event:B.isCombo(b)?undefined:b.event,pick:b.pick,odds:+b.odds||null,status:b.status,sport:b.sport,comp:b.comp,book:b.book,date:b.date};
 if(B.isCombo(b))t.legs=b.legs.map(l=>({event:l.event,pick:l.pick,odds:l.odds,st:l.st}));
 if(show){t.stake=b.stake}
 return JSON.parse(JSON.stringify(t));
}
function pickTicket(){
 const L=[...B.bets].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,40);
 const box=$('frTab');box.innerHTML=`<button type="button" class="lnk2" id="frBk">‹ Retour au fil</button><label class="frShow"><button class="sw" type="button" role="switch" id="frAmt" aria-checked="false" aria-label="Afficher la mise"></button>Afficher la mise de ce ticket</label>
 <div class="list">${L.map(b=>`<a href="#" data-pk="${esc(b.id)}"><div class="grow"><div class="t1">${esc(B.isCombo(b)?`Combiné · ${b.legs.length} sélections`:b.event)}</div><div class="t2">${esc([b.pick,B.dec(b.odds),B.fmtD(b.date)].filter(Boolean).join(' · '))}</div></div><span class="badge ${b.status}">${B.STL[b.status]||'En cours'}</span></a>`).join('')||'<div class="li">Aucun pari enregistré.</div>'}</div>`;
 $('frBk').onclick=feed;$('frAmt').onclick=e=>e.currentTarget.setAttribute('aria-checked',e.currentTarget.getAttribute('aria-checked')!=='true');
 box.querySelectorAll('[data-pk]').forEach(a=>a.onclick=async e=>{e.preventDefault();const b=B.bets.find(x=>x.id===a.dataset.pk),show=$('frAmt').getAttribute('aria-checked')==='true';
  try{await api('bankroll_shares',{method:'POST',body:{group_id:S.g,ticket:cleanTicket(b,show),show_amount:show},prefer:'return=minimal'});B.toast('Ticket partagé');feed()}catch(err){B.toast(err.message)}});
}
function members(){
 const box=$('frTab'),link=location.origin+location.pathname+'?join='+S.grp.invite_code;
 box.innerHTML=`<div class="frInv"><div class="label">Code d’invitation</div><div class="frCode tnum">${esc(S.grp.invite_code)}</div><div class="two"><button type="button" class="btn sm" id="frCp">Copier le lien</button>${navigator.share?'<button type="button" class="btn sm" id="frSh">Partager</button>':''}</div>${S.admin?'<button type="button" class="lnk2" id="frRg">Générer un nouveau code (l’ancien ne fonctionnera plus)</button>':''}</div>
 <div class="list">${S.mem.map(m=>`<div class="li">${av(S.profiles[m.user_id])}<div class="grow"><div class="t1">${esc(nm(m.user_id))}${m.user_id===uid()?' (toi)':''}</div><div class="t2">${m.role==='admin'?'Administrateur':'Membre'}${S.blocks.includes(m.user_id)?' · bloqué':''}</div></div>
  ${S.admin&&m.user_id!==uid()?`<button type="button" class="btn sm" data-role="${m.user_id}" data-r="${m.role==='admin'?'member':'admin'}">${m.role==='admin'?'Retirer admin':'Nommer admin'}</button>${m.role==='member'?`<button type="button" class="ib" data-kick="${m.user_id}" aria-label="Retirer ${esc(nm(m.user_id))} du groupe">${M.ic('trash')}</button>`:''}`:''}
  ${S.blocks.includes(m.user_id)?`<button type="button" class="btn sm" data-unb="${m.user_id}">Débloquer</button>`:''}</div>`).join('')}</div>
 <button type="button" class="btn full lossb" id="frLeave" style="margin-top:16px">Quitter le groupe</button>`;
 $('frCp').onclick=async()=>{try{await navigator.clipboard.writeText(link);B.toast('Lien copié')}catch{B.ask('Lien d’invitation',`<input readonly value="${esc(link)}" onfocus="this.select()">`,'Fermer')}};
 $('frSh')&&($('frSh').onclick=()=>navigator.share({title:'Rejoins mon groupe Bankroll',text:`Code : ${S.grp.invite_code}`,url:link}).catch(()=>{}));
 $('frRg')&&($('frRg').onclick=async()=>{try{S.grp.invite_code=await rpc('bankroll_regen_code',{g:S.g});members()}catch(e){B.toast(e.message)}});
 box.onclick=async e=>{
  const r=e.target.closest('[data-role]');if(r){try{await rpc('bankroll_set_role',{g:S.g,u:r.dataset.role,r:r.dataset.r});group(S.g)}catch(err){B.toast(err.message)}return}
  const k=e.target.closest('[data-kick]');if(k&&await B.ask(`Retirer ${esc(nm(k.dataset.kick))} ?`,'<p class="hint">Ses tickets partagés dans ce groupe seront supprimés.</p>','Retirer',true)){try{await api(`bankroll_members?group_id=eq.${S.g}&user_id=eq.${k.dataset.kick}`,{method:'DELETE'});group(S.g)}catch(err){B.toast(err.message)}return}
  const u=e.target.closest('[data-unb]');if(u){try{await api(`bankroll_blocks?blocked=eq.${u.dataset.unb}`,{method:'DELETE'});group(S.g)}catch(err){B.toast(err.message)}}
 };
 $('frLeave').onclick=async()=>{if(!await B.ask('Quitter le groupe ?','<p class="hint">Tes tickets partagés dans ce groupe seront supprimés. Tu pourras revenir avec un code d’invitation.</p>','Quitter',true))return;try{await api(`bankroll_members?group_id=eq.${S.g}&user_id=eq.${uid()}`,{method:'DELETE'});B.toast('Tu as quitté le groupe');home()}catch(err){B.toast(err.message)}};
}
/* statistiques : uniquement agrégées, anonymes et avec consentement ; aucun classement */
function myStats(){const st=B.bets.filter(b=>B.settled(b)&&b.status!=='void'),W=st.filter(b=>b.status==='won').length,Lo=st.filter(b=>b.status==='lost').length,rs=st.filter(b=>!b.freebet),sk=rs.reduce((a,b)=>a+b.stake,0),sp={};B.bets.forEach(b=>{if(b.sport)sp[b.sport]=(sp[b.sport]||0)+1});
 return{n:B.bets.length,win:W+Lo?+(W/(W+Lo)*100).toFixed(1):null,roi:sk?+(rs.reduce((a,b)=>a+B.profit(b),0)/sk*100).toFixed(1):null,odds:st.length?+(st.reduce((a,b)=>a+(+b.odds||0),0)/st.length).toFixed(2):null,sports:Object.entries(sp).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0])}}
async function stats(){
 const box=$('frTab'),me=S.mem.find(m=>m.user_id===uid());box.innerHTML='<div class="frB">Chargement…</div>';
 let g;try{g=await rpc('bankroll_group_stats',{g:S.g})}catch(e){box.innerHTML=`<p class="frE">${esc(e.message)}</p>`;return}
 box.innerHTML=`<div class="list"><div class="li"><div class="grow"><div class="t1">Partager mes statistiques anonymes</div><div class="t2">Nombre de tickets, taux de réussite, ROI en %, cote moyenne et sports favoris. Jamais de montants.</div></div><button class="sw" type="button" role="switch" id="frCons" aria-checked="${!!me?.stats_consent}" aria-label="Partager mes statistiques anonymes"></button></div></div>
 <div class="card" style="margin-top:14px"><h3>Le groupe en moyenne</h3>${g?.tickets!=null?`<div class="frG"><div><span class="label">Tickets</span><b class="tnum">${g.tickets}</b></div><div><span class="label">Réussite</span><b class="tnum">${g.win??'–'} %</b></div><div><span class="label">ROI moyen</span><b class="tnum">${g.roi??'–'} %</b></div><div><span class="label">Cote moyenne</span><b class="tnum">${g.odds??'–'}</b></div></div>${g.sports?.length?`<p class="hint">Sports les plus joués : ${g.sports.map(esc).join(', ')}</p>`:''}`:`<p class="hint">Les moyennes s’affichent dès que ${g?.min||3} membres ont donné leur accord (actuellement ${g?.consenting||0}), pour qu’aucun résultat individuel ne puisse être déduit.</p>`}
 <p class="hint" style="margin-top:10px">Aucun classement n’est établi entre les membres.</p></div>`;
 $('frCons').onclick=async e=>{const on=e.currentTarget.getAttribute('aria-checked')!=='true';try{await api(`bankroll_members?group_id=eq.${S.g}&user_id=eq.${uid()}`,{method:'PATCH',body:{stats_consent:on,stats:on?myStats():null},prefer:'return=minimal'});me.stats_consent=on;stats()}catch(err){B.toast(err.message)}};
}
M._friends=open;
})();
