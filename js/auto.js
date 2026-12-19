/* Phase 1 — Automatisation : partage iOS, dictée, import massif, suggestions de matchs, dictionnaire personnel. */
(()=>{
const M=window.BRM,B=M.B,$=B.$,esc=B.esc;
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,"'").replace(/\s+/g,' ').trim();
const SV=M.SV,P=M.P;M.fold=fold;
const cap=s=>String(s||'').trim().replace(/\s+/g,' ').replace(/(^|[\s'-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
const n2=v=>{const n=parseFloat(String(v??'').replace(/\s|€/g,'').replace(',','.'));return isFinite(n)?n:0};

/* ============ 5. dictionnaire personnel ============ */
const DK='dict';
const D={list:M.store(DK,[]),learn:M.store('dictLearn',true)};
const saveD=()=>M.save(DK,D.list.slice(-800));
const KIND={team:'Équipe',player:'Joueur',comp:'Compétition',market:'Marché ou pronostic',abbr:'Abréviation',ocr:'Erreur de lecture',book:'Bookmaker'};
// une correction ne porte jamais sur un nombre : cotes et mises ne sont jamais apprises ni corrigées
const numeric=s=>/^[\d\s.,€%+x×@-]*$/i.test(s)||/\d[,.]\d{2}/.test(s);
function learn(kind,from,to){
 from=String(from||'').trim();to=String(to||'').trim();if(!from||!to||fold(from)===fold(to)||from.length>80||to.length>80||numeric(from)||numeric(to))return;
 const e=D.list.find(x=>x.kind===kind&&fold(x.from)===fold(from));
 if(e){if(fold(e.to)===fold(to))e.n++;else{e.to=to;e.n=1}e.t=Date.now()}else D.list.push({id:B.uid(),kind,from,to,n:1,t:Date.now()});
}
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function fixText(txt,kinds){let out=String(txt||''),hit=0,sure=1;
 for(const e of D.list){if(!kinds.includes(e.kind)||numeric(e.from)||numeric(e.to))continue;
  const re=new RegExp('(^|[^\\p{L}\\p{N}])'+reEsc(e.from)+'(?=$|[^\\p{L}\\p{N}])','giu');
  if(re.test(out)){out=out.replace(re,(m,a)=>a+e.to);hit=1;if(e.n<2)sure=0}}
 return{out,hit,sure};}
/* jamais de correction sur une cote ou une mise : seulement noms, pronostics, marchés, bookmaker */
function applyDict(T){
 if(!T||!D.list.length)return T;let n=0;
 for(const l of T.legs||[]){
  const tt=B.splitTeams(l.event);
  if(tt){const a=fixText(tt[0],['team','abbr','ocr']),b=fixText(tt[1],['team','abbr','ocr']);if(a.hit||b.hit){l.event=a.out+' – '+b.out;n++;l.q=l.q||{};if(!(a.sure&&b.sure))l.q.event='warn'}}
  else{const r=fixText(l.event,['team','abbr','ocr']);if(r.hit){l.event=r.out;n++;l.q=l.q||{};if(!r.sure)l.q.event='warn'}}
  const p=fixText(l.pick,['player','market','abbr','ocr','team']);if(p.hit){l.pick=p.out;n++;l.q=l.q||{};if(!p.sure)l.q.pick='warn';if(l.players?.length)l.players=l.players.map(x=>fixText(x,['player','ocr']).out)}
  if(l.comp){const c=fixText(l.comp,['comp']);if(c.hit){l.comp=c.out;n++;l.q=l.q||{};if(!c.sure)l.q.comp='warn'}}
 }
 if(T.book){const r=fixText(T.book,['book']);if(r.hit){T.book=r.out;n++;if(!r.sure&&T.cf)T.cf.book='warn'}}
 if(n){T.notes=T.notes||[];T.notes.push(`${n} correction${n>1?'s':''} de ton dictionnaire personnel appliquée${n>1?'s':''} (noms et pronostics uniquement, jamais les cotes ni les mises).`)}
 return T;
}
M.on('ticket',applyDict);
/* apprentissage : on compare ce qui a été lu avec ce qui a été enregistré */
M.on('saved',({tk})=>{
 if(!D.learn)return;
 for(const E of tk||[]){const S=E.src;if(!S||E.legs.length!==(S.legs||[]).length)continue;
  E.legs.forEach((l,j)=>{const o=S.legs[j];if(!o)return;
   if(o.event&&l.event&&fold(o.event)!==fold(l.event)){const a=B.splitTeams(o.event),b=B.splitTeams(l.event);
    if(a&&b)a.forEach((t,i)=>{if(fold(t)!==fold(b[i]))learn(t.length<=4&&t===t.toUpperCase()?'abbr':'team',t,b[i])});else learn('ocr',o.event,l.event)}
   if(o.pick&&l.pick&&fold(o.pick)!==fold(l.pick))learn(['scorer','assist','head','decisive','shots'].includes(l.market)||/buteur|passeur|joueur|tir/i.test(l.pick)?'player':'market',o.pick,l.pick);
   if(o.comp&&l.comp&&fold(o.comp)!==fold(l.comp))learn('comp',o.comp,l.comp);
  });
  if(S.book&&E.book&&fold(S.book)!==fold(E.book))learn('book',S.book,E.book);
 }
 saveD();
});
function dictUI(){
 const d=M.sheet('dictDlg','Dictionnaire personnel');
 const draw=()=>{const L=[...D.list].sort((a,b)=>a.kind.localeCompare(b.kind)||a.from.localeCompare(b.from));
  d.body.innerHTML=`<p class="hint">Les corrections que tu fais en vérifiant un ticket sont mémorisées ici, sur cet appareil. Elles s’appliquent aux noms d’équipes, joueurs, marchés et bookmakers, jamais aux cotes ni aux mises. Une correction vue une seule fois reste signalée « à vérifier ».</p>
  <div class="list" style="margin:14px 0"><div class="li"><div class="grow"><div class="t1">Apprendre de mes corrections</div></div><button class="sw" type="button" role="switch" id="dLearn" aria-checked="${D.learn}" aria-label="Apprendre de mes corrections"></button></div></div>
  <form id="dAdd" class="card stack"><b>Ajouter une correction</b><div class="two"><label class="fld"><span>Texte lu</span><input name="from" required autocomplete="off" placeholder="Olympique Lyonais"></label><label class="fld"><span>Remplacer par</span><input name="to" required autocomplete="off" placeholder="Lyon"></label></div>
  <label class="fld"><span>Catégorie</span><select name="kind">${Object.entries(KIND).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><button class="btn pri full">Ajouter</button></form>
  <div class="grp">${L.length} correction${L.length>1?'s':''}</div>
  ${L.length?`<div class="list">${L.map(e=>`<div class="li dict" data-d="${esc(e.id)}"><div class="grow"><div class="t2">${KIND[e.kind]||e.kind} · vue ${e.n} fois</div><div class="t1"><span>${esc(e.from)}</span> → <input value="${esc(e.to)}" aria-label="Correction de ${esc(e.from)}" data-to></div></div><button class="ib" type="button" data-del aria-label="Supprimer">${M.ic('trash')}</button></div>`).join('')}</div>
  <button type="button" class="btn ghost full" id="dClear" style="margin-top:12px">Tout effacer</button>`:`<p class="hint">Aucune correction pour l’instant.</p>`}`;
 };
 d.body.onclick=async e=>{
  if(e.target.closest('#dLearn')){D.learn=!D.learn;M.save('dictLearn',D.learn);draw();return}
  const del=e.target.closest('[data-del]');if(del){const id=del.closest('[data-d]').dataset.d,i=D.list.findIndex(x=>x.id===id),old=D.list[i];D.list.splice(i,1);saveD();draw();M.undo('Correction supprimée',()=>{D.list.splice(i,0,old);saveD();draw()});return}
  if(e.target.closest('#dClear')&&await B.ask('Effacer le dictionnaire ?','<p class="hint">Toutes les corrections mémorisées seront supprimées.</p>','Effacer',true)){const old=D.list;D.list=[];saveD();draw();M.undo('Dictionnaire effacé',()=>{D.list=old;saveD();draw()})}
 };
 d.body.onchange=e=>{const i=e.target.closest('[data-to]');if(!i)return;const x=D.list.find(z=>z.id===i.closest('[data-d]').dataset.d);if(x&&i.value.trim()){x.to=i.value.trim();x.n=Math.max(x.n,2);saveD();B.toast('Correction modifiée')}};
 d.body.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);learn(f.get('kind'),f.get('from'),f.get('to'));const x=D.list.find(z=>fold(z.from)===fold(f.get('from')));if(x)x.n=Math.max(x.n,2);saveD();draw();B.toast('Correction ajoutée')};
 draw();M.open(d);
}

/* ============ 2. dictée ============ */
const BOOKS_RE=['Betclic','Winamax','Unibet','Parions Sport','ParionsWeb','PMU','ZEbet','Bwin','NetBet','PokerStars','Vbet','Betsson','Genybet','Feelingbet','Olybet','Barrière','France Pari','Partouche'];
const NUMW={zero:0,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,trente:30,quarante:40,cinquante:50,soixante:60,cent:100};
function words2num(s){
 s=s.replace(/\b(un|une)(?=\s+(?:virgule|euros?\b))/gi,'1');
 return s.replace(/\b((?:(?:zero|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|cent)(?:[\s-]+(?:et[\s-]+)?)?)+)/gi,m=>{
  let v=0;for(const w of m.toLowerCase().split(/[\s-]+/).filter(x=>x&&x!=='et')){const n=NUMW[w];if(n===undefined)return m;v=n===100?(v||1)*100:v+n}return v+' '});
}
function parseVoice(raw){
 const T=B.parseTicket('');T.legs=[];T.notes=[];T.cf=T.cf||{};T.voice=1;
 let s=' '+words2num(String(raw||'').replace(/\s+/g,' '))+' ';
 s=s.replace(/(\d+)\s*virgule\s*(\d+)/gi,'$1,$2').replace(/(\d+)\s*(?:€|euros?)\s*(\d{1,2})\b(?!\s*(?:€|euros?))/gi,'$1,$2 €').replace(/(\d)\.(\d)/g,'$1,$2');
 /* corrections orales : « 2,15 non 2,20 », « Lyon pardon Nice » */
 const COR='(?:non|pardon|euh|plut[oô]t|enfin|je veux dire|je corrige|correction)';
 for(let k=0;k<3;k++)s=s.replace(new RegExp(`(\\d+(?:,\\d+)?)\\s*(?:€|euros?)?\\s*,?\\s*${COR}\\s*,?\\s*(\\d+(?:,\\d+)?)`,'gi'),'$2').replace(new RegExp(`([\\p{L}'-]{2,})\\s*,?\\s+${COR}\\s*,?\\s+([\\p{L}'-]{2,})`,'giu'),'$2');
 if(/free\s?bet|pari gratuit/i.test(s)){T.free=true;s=s.replace(/(?:en\s+)?(?:free\s?bet|pari gratuit)/gi,' ')}
 if(/\bboost/i.test(s)){T.boost=true;s=s.replace(/(?:cote\s+)?boost[ée]+/gi,' ')}
 const bb=/bet ?builder|cr[ée]ateur de pari/i.test(s);s=s.replace(/bet ?builder|cr[ée]ateur de pari/gi,' ');
 /* bookmaker */
 const bk=new RegExp('\\b(?:sur|chez|avec)?\\s*('+BOOKS_RE.map(reEsc).join('|')+')\\b','i'),bm=s.match(bk);
 if(bm){T.book=BOOKS_RE.find(b=>fold(b)===fold(bm[1]))||bm[1];T.cf.book='warn';s=s.replace(bm[0],' ')}
 /* mise : dernière valeur citée */
 let st=[...s.matchAll(/(?:mise|mis[ée]|je mets|je joue|pour)\s*(?:de\s*|à\s*)?(\d+(?:,\d+)?)\s*(?:€|euros?)?/gi)];
 if(!st.length)st=[...s.matchAll(/(\d+(?:,\d+)?)\s*(?:€|euros?)/gi)];
 if(st.length){T.stake=n2(st.at(-1)[1]);T.cf.stake='warn';for(const m of st)s=s.replace(m[0],' ')}
 /* sélections : chaque cote termine une sélection */
 let co=[...s.matchAll(/\bcotes?\s*(?:de\s*|à\s*|:)?\s*(\d+(?:,\d+)?)/gi)];
 if(!co.length)co=[...s.matchAll(/(?:\bà|@)\s*(\d+,\d+)/gi)];
 const before=co.length?s.slice(0,co[0].index).replace(/[^\p{L}]/gu,''):'';
 const segs=[];
 if(co.length&&before.length<3){co.forEach((m,i)=>segs.push({t:s.slice(m.index+m[0].length,co[i+1]?.index??s.length),o:n2(m[1])}))}
 else{let p=0;co.forEach(m=>{segs.push({t:s.slice(p,m.index),o:n2(m[1])});p=m.index+m[0].length});const rest=s.slice(p);if(rest.replace(/[^\p{L}]/gu,'').length>3){if(segs.length)segs.at(-1).t+=' '+rest;else segs.push({t:rest,o:0})}}
 if(!segs.length&&s.trim())segs.push({t:s,o:0});
 for(const g of segs){let t=g.t.replace(/(?<!\d)[.,;:!?]+|[.,;:!?]+(?!\d)/g,' ').replace(/\s+/g,' ').trim();
  for(let k=0;k<4;k++)t=t.replace(/^(?:et|puis|ensuite|plus(?!\s+de\b)|avec|un|une|combin[ée]e?|simple|pari|je parie(?: que)?|sur|le|la|les)\s+/i,'').trim();
  t=t.replace(/\s+(?:et|puis|ensuite)$/i,'').trim();
  if(!t&&!g.o)continue;
  const L={event:'',pick:'',odds:g.o,st:'wait',sport:'',comp:'',dt:'',market:'',q:{event:'warn',pick:'warn',odds:g.o?'warn':'miss',sport:'warn'}};
  let m;
  if(m=t.match(/^(.+?)\s+(?:gagne|bat|l'emporte|s'impose|vainqueur|victoire)\s+(?:contre|face [àa]|sur|devant)\s+(.+)$/i)){L.event=cap(m[1])+' – '+cap(m[2]);L.pick='Victoire '+cap(m[1])}
  else if(m=t.match(/^(?:victoire|vainqueur)\s+(?:de\s+|du\s+|d')?(.+?)\s+(?:contre|face [àa]|sur)\s+(.+)$/i)){L.event=cap(m[1])+' – '+cap(m[2]);L.pick='Victoire '+cap(m[1])}
  else if(m=t.match(/^(?:match nul|nul)\s+(?:entre\s+)?(.+?)\s+(?:et|contre|face [àa])\s+(.+)$/i)){L.event=cap(m[1])+' – '+cap(m[2]);L.pick='Match nul'}
  else if(m=t.match(/^(plus|moins)\s+de\s+(\d+(?:,\d+)?)\s+buts?\s+(?:dans|pour|sur|lors de)?\s*(?:le match\s+)?(.+?)\s+(?:contre|face [àa]|et)\s+(.+)$/i)){L.event=cap(m[3])+' – '+cap(m[4]);L.pick=cap(m[1])+' de '+m[2]+' buts'}
  else if(m=t.match(/^les deux [ée]quipes marquent\s+(?:dans|pour|sur|lors de)?\s*(?:le match\s+)?(.+?)\s+(?:contre|face [àa]|et)\s+(.+)$/i)){L.event=cap(m[1])+' – '+cap(m[2]);L.pick='Les deux équipes marquent'}
  else if(m=t.match(/^(.+?)\s+(?:marque|buteur)\s+(?:contre|face [àa]|dans|pendant|lors de)\s+(?:le match\s+)?(.+?)(?:\s+(?:contre|face [àa]|et)\s+(.+))?$/i)){L.pick=cap(m[1])+' buteur';L.event=m[3]?cap(m[2])+' – '+cap(m[3]):cap(m[2])}
  else{const tt=t.split(/\s+(?:contre|face [àa]|vs)\s+/i);L.event=tt.length>1?cap(tt[0])+' – '+cap(tt.slice(1).join(' ')):cap(t);L.q.pick='miss'}
  if(/\b(?:foot|ligue|but|buteur|nul)\b/i.test(g.t+L.pick)||L.event){L.sport='Football'}
  T.legs.push(L);
 }
 T.type=bb?'Bet Builder':T.legs.length>1?'Combiné':'Simple';
 if(T.legs.length>1){const p=T.legs.reduce((a,l)=>a*(l.odds>1?l.odds:1),1);if(p>1)T.total=+p.toFixed(2)}
 if(!T.stake)T.cf.stake='miss';
 T.notes.push('Pari dicté : vérifie chaque champ avant d’enregistrer.');
 return applyDict(T);
}
M.parseVoice=parseVoice;
function toReview(Ts,thumbs,raws){
 B.openAdd();B.ADD.res=Ts.map((T,i)=>({T,thumb:thumbs?.[0]||'',sharp:999,text:1,raw:raws?.[i]||''}));B.ADD.merge=Ts.length>1&&B.sameTicket(Ts);B.buildTickets();B.addStep('review');B.renderReview();
}
M.toReview=toReview;
let rec=null;
function voiceUI(){
 const d=M.sheet('voiceDlg','Dicter un pari',{foot:1});
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 d.body.innerHTML=`<div class="vc"><button type="button" class="micb" id="vMic" aria-pressed="false" aria-label="Commencer la dictée"${SR?'':' hidden'}>${SV(P.mic)}</button>
  <p class="hint" id="vState">${SR?'Touche le micro et parle naturellement.':'La dictée intégrée n’est pas disponible dans ce navigateur. Touche le champ ci-dessous puis le micro du clavier pour dicter.'}</p></div>
  <label class="fld"><span>Ce que tu as dit</span><textarea id="vTxt" rows="4" placeholder="Marseille gagne contre Lyon, cote 2,15, mise 10 euros sur Betclic"></textarea></label>
  <p class="hint">Exemples : « Combiné : PSG gagne contre Nice cote 1,50 et plus de 2,5 buts dans Lens contre Lille cote 1,80, mise 5 euros sur Winamax ». Pour corriger : « cote 2,15 non 2,20 ».</p>`;
 d.foot.innerHTML=`<button type="button" class="btn pri full" id="vGo">Analyser</button>`;
 const st=$('vState'),mic=$('vMic'),tx=$('vTxt');
 const stop=()=>{try{rec?.stop()}catch{}rec=null;mic.setAttribute('aria-pressed','false');mic.classList.remove('on')};
 mic.onclick=()=>{
  if(rec)return stop();
  try{rec=new SR();rec.lang='fr-FR';rec.interimResults=true;rec.continuous=true;const base=tx.value?tx.value.trim()+' ':'';
   rec.onresult=e=>{let t='';for(const r of e.results)t+=r[0].transcript;tx.value=base+t};
   rec.onerror=e=>{st.textContent=e.error==='not-allowed'||e.error==='service-not-allowed'?'Micro refusé. Autorise-le dans les réglages de Safari ou utilise le micro du clavier.':e.error==='no-speech'?'Je n’ai rien entendu. Réessaie.':'Dictée interrompue. Tu peux utiliser le micro du clavier.';stop()};
   rec.onend=()=>{if(rec)stop();st.textContent=tx.value?'Vérifie le texte puis touche « Analyser ».':st.textContent};
   rec.start();mic.setAttribute('aria-pressed','true');mic.classList.add('on');st.textContent='J’écoute… touche à nouveau pour arrêter.';M.haptic()}
  catch{st.textContent='Dictée indisponible. Utilise le micro du clavier.';stop();tx.focus()}
 };
 $('vGo').onclick=()=>{stop();const t=tx.value.trim();if(!t)return B.toast('Dicte ou écris d’abord ton pari');const T=parseVoice(t);if(!T.legs.length)return B.toast('Aucune sélection reconnue : précise le match et la cote');B.closeSheet(d);setTimeout(()=>toReview([T]),220)};
 d.addEventListener('close',stop,{once:true});
 M.open(d);if(!SR)setTimeout(()=>tx.focus(),300);
}

/* ============ 3. import massif (CSV, Excel, PDF, captures) ============ */
const COLS={date:['date','jour','date du pari','date de placement','placed','date pari'],event:['evenement','événement','match','rencontre','event','evenements','description'],pick:['pronostic','selection','sélection','choix','pick','pari','marche','marché','bet'],odds:['cote','odds','cote totale','price','cote finale'],stake:['mise','montant','stake','mise (€)','mise totale','montant mise'],status:['statut','etat','état','status','result','issue'],profit:['resultat','résultat','gain net','profit','benefice','bénéfice','p/l','net'],ret:['gain','gains','retour','payout','gain potentiel'],book:['bookmaker','site','operateur','opérateur','book'],sport:['sport'],comp:['competition','compétition','ligue','championnat','league'],type:['type','type de pari'],note:['note','commentaire','notes']};
const FL={date:'Date',event:'Match',pick:'Pronostic',odds:'Cote',stake:'Mise',status:'Statut',profit:'Résultat net',ret:'Retour',book:'Bookmaker',sport:'Sport',comp:'Compétition',type:'Type',note:'Note'};
function guessMap(head){const m={},H=head.map(h=>fold(h).replace(/[_\s]+/g,' '));
 for(const[k,syn]of Object.entries(COLS)){const i=H.findIndex((h,j)=>!Object.values(m).includes(j)&&syn.some(x=>h===fold(x)));if(i>=0)m[k]=i}
 for(const[k,syn]of Object.entries(COLS)){if(m[k]!=null)continue;const i=H.findIndex((h,j)=>!Object.values(m).includes(j)&&syn.some(x=>fold(x).length>3&&h.includes(fold(x))));if(i>=0)m[k]=i}
 return m}
function csvRows(t){t=t.replace(/^\ufeff/,'');const first=t.split(/\r?\n/,1)[0],dl=[';','\t',',','|'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
 const rows=[];let r=[],f='',q=false;
 for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===dl){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);rows.push(r);r=[];f=''}else f+=c}
 if(f||r.length){r.push(f);rows.push(r)}return rows.filter(x=>x.some(v=>String(v).trim()))}
function pDate(v){if(v==null||v==='')return'';if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}
 if(v instanceof Date&&!isNaN(v))return B.iso(v);const s=String(v).trim();let m;
 if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
 if(m=s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/)){const y=m[3].length===2?'20'+m[3]:m[3];return`${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
 const mo=['janv','fevr','mars','avr','mai','juin','juil','aout','sept','oct','nov','dec'];if(m=fold(s).match(/(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})/)){const i=mo.findIndex(x=>m[2].startsWith(x));if(i>=0)return`${m[3]}-${String(i+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`}
 return''}
function pStatus(v,profit){const s=fold(v);
 if(/^(gagn|won|win|gagnant|g$|v$|valid|vainq)/.test(s))return'won';if(/^(perd|lost|los|perdant|p$|l$|echou)/.test(s))return'lost';
 if(/rembours|void|annul|cancel|nul$|push/.test(s))return'void';if(/cash/.test(s))return'cashout';if(/cours|pending|attente|open|ouvert/.test(s))return'pending';
 if(profit!=null&&profit!=='')return n2(profit)>0?'won':n2(profit)<0?'lost':'void';return'pending'}
function rowToBet(r,m){const g=k=>m[k]!=null?r[m[k]]:'';
 const odds=n2(g('odds')),stake=n2(g('stake')),ret=g('ret');let pr=g('profit'),stx=g('status');
 if(pr!==''&&!isFinite(parseFloat(String(pr).replace(/\s|€|\+/g,'').replace(',','.')))){if(!String(stx).trim())stx=pr;pr=''}
 let status=pStatus(stx,pr!==''?pr:null);
 if(fold(stx)===''&&pr===''&&ret!==''&&n2(ret)>0)status='won';
 const type=/combin|multi|acca|parlay/i.test(g('type'))?'Combiné':/builder/i.test(g('type'))?'Bet Builder':'Simple';
 const b={id:B.uid(),ts:Date.now(),date:pDate(g('date'))||'',sport:String(g('sport')||'').trim(),event:String(g('event')||'').trim(),pick:String(g('pick')||'').trim(),book:String(g('book')||'').trim(),type,odds,stake,status,cash:0,note:String(g('note')||'').trim()};
 const c=String(g('comp')||'').trim();if(c)b.comp=c;
 if(status==='cashout'){const p=pr!==''?n2(pr):null;b.cash=p!=null?+(p+stake).toFixed(2):n2(ret)}
 if(!b.event&&b.pick){b.event=b.pick;b.pick=''}
 return b}
const errOf=b=>!b.date?'Date manquante ou illisible':!b.event?'Match manquant':!(b.odds>1)?'Cote invalide':!(b.stake>0)?'Mise invalide':'';
const sig=b=>[b.date,fold(b.event),fold(b.pick),(+b.odds).toFixed(2),(+b.stake).toFixed(2)].join('|');

const IM={rows:[],head:null,map:{},src:[],files:[],cancel:false,busy:false};
async function readOne(f,set){
 const n=f.name.toLowerCase();
 if(/\.(csv|tsv|txt)$/.test(n)||f.type==='text/csv'){set('Lecture du fichier',.3);const rows=csvRows(await M.readFile(f));return{kind:'table',rows}}
 if(/\.(xlsx|xls|ods)$/.test(n)){set('Chargement du lecteur Excel',.15);await M.load('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');set('Lecture du classeur',.5);
  const wb=XLSX.read(await M.readFile(f,'buf'),{type:'array',cellDates:true});const all=[];for(const sn of wb.SheetNames){const r=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''});if(r.length>all.length)all.splice(0,all.length,...r)}return{kind:'table',rows:all.filter(x=>x.some(v=>String(v).trim()))}}
 if(/\.pdf$/.test(n)||f.type==='application/pdf'){set('Chargement du lecteur PDF',.1);await M.load('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(await M.readFile(f,'buf'))}).promise,pages=[];
  for(let p=1;p<=Math.min(doc.numPages,60);p++){if(IM.cancel)throw new Error('Annulé');set(`Lecture de la page ${p} sur ${doc.numPages}`,.15+.8*p/doc.numPages);
   const tc=await(await doc.getPage(p)).getTextContent(),L=[];
   for(const it of tc.items){if(!it.str.trim())continue;const y=Math.round(it.transform[5]),x=it.transform[4];let ln=L.find(l=>Math.abs(l.y-y)<=3);if(!ln)L.push(ln={y,it:[]});ln.it.push({x,s:it.str,w:it.width||it.str.length*4})}
   L.sort((a,b)=>b.y-a.y);pages.push(L.map(l=>{l.it.sort((a,b)=>a.x-b.x);let out='',end=null;for(const t of l.it){out+=end==null?t.s:(t.x-end>12?'\t':t.x-end>1.5?' ':'')+t.s;end=t.x+t.w}return out}))}
  const lines=pages.flat(),tab=lines.filter(l=>l.split('\t').length>=4);
  if(tab.length>=3){const rows=tab.map(l=>l.split('\t'));const hi=rows.findIndex(r=>Object.keys(guessMap(r)).length>=3);if(hi>=0)return{kind:'table',rows:rows.slice(hi)}}
  return{kind:'tickets',texts:pages.map(p=>p.join('\n'))}}
 if(/^image\//.test(f.type)||/\.(heic|heif|png|jpe?g|webp)$/.test(n))return{kind:'image'};
 if(/\.json$/.test(n))return{kind:'json',text:await M.readFile(f)};
 throw new Error('Format non pris en charge');
}
function importUI(files){
 const d=M.sheet('impDlg','Importer des paris',{foot:1});IM.cancel=false;
 const choose=()=>{IM.rows=[];IM.head=null;d.foot.innerHTML='';
  d.body.innerHTML=`<label class="drop imp" id="impDrop"><input type="file" id="impF" multiple accept=".csv,.tsv,.txt,.xlsx,.xls,.ods,.pdf,.json,image/*,.heic,.heif" hidden>${SV(P.sheet,'i big')}<b>Choisir des fichiers</b><small>CSV, Excel, PDF, captures d’écran · plusieurs à la fois</small></label>
  <div class="list" style="margin-top:14px"><div class="li"><div class="grow"><div class="t1">Historique d’un bookmaker</div><div class="t2">Exporte ton historique en CSV ou Excel depuis le site du bookmaker quand il le propose, puis importe-le ici. Les colonnes sont reconnues automatiquement et tu peux les corriger.</div></div></div></div>
  ${M.store('lastImport')?.ids?.length?`<button type="button" class="btn ghost full" id="impUndoLast" style="margin-top:12px">Annuler le dernier import (${M.store('lastImport').ids.length} paris)</button>`:''}
  <p class="hint" style="margin-top:12px">Tout est lu sur ton appareil. Les doublons sont détectés et rien n’est enregistré sans ta validation.</p>`;
  $('impF').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)run(f)};
  const dz=$('impDrop');['dragover','dragenter'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));['dragleave','drop'].forEach(t=>dz.addEventListener(t,()=>dz.classList.remove('over')));dz.addEventListener('drop',e=>{e.preventDefault();const f=[...e.dataTransfer.files];if(f.length)run(f)});
  const u=$('impUndoLast');if(u)u.onclick=()=>undoImport()};
 async function run(files){
  const imgs=files.filter(f=>/^image\//.test(f.type)||/\.(heic|heif)$/i.test(f.name)),rest=files.filter(f=>!imgs.includes(f));
  if(imgs.length&&!rest.length){B.closeSheet(d);setTimeout(()=>{B.openAdd();B.analyse(imgs)},220);return}
  IM.busy=true;IM.cancel=false;IM.src=[];IM.errs=[];
  d.body.innerHTML=`<div class="busy">${rest.map((f,i)=>`<div class="bi" data-q="${i}"><div class="bth">${SV(P.sheet)}</div><div class="grow"><div class="t1">${esc(f.name)}</div><div class="t2" data-bt>En attente</div><div class="bpr"><i data-bp style="width:0"></i></div></div></div>`).join('')}</div>${imgs.length?`<p class="hint" style="margin-top:10px">${imgs.length} capture${imgs.length>1?'s':''} seront lues ensuite avec la lecture de tickets.</p>`:''}`;
  d.foot.innerHTML='<button type="button" class="btn ghost full" id="impCancel">Annuler</button>';$('impCancel').onclick=()=>{IM.cancel=true;choose()};
  const tables=[];
  for(const[i,f]of rest.entries()){if(IM.cancel)return;const row=d.body.querySelector(`[data-q="${i}"]`),set=(t,p)=>{if(!row)return;row.querySelector('[data-bt]').textContent=t;if(p!=null)row.querySelector('[data-bp]').style.width=Math.round(p*100)+'%'};
   try{const r=await readOne(f,set);
    if(r.kind==='table'){tables.push({name:f.name,rows:r.rows});set(`${Math.max(0,r.rows.length-1)} lignes trouvées`,1)}
    else if(r.kind==='tickets'){let k=0;for(const t of r.texts){const T=B.parseTicket(t);if(!T.legs.length)continue;const E=B.toEdit(T,[],false);const b=B.eToBet(E,1);b.id=B.uid();IM.src.push({b,from:f.name,warn:'Lu depuis un PDF : vérifie les valeurs'});k++}set(k?`${k} ticket${k>1?'s':''} reconnu${k>1?'s':''}`:'Aucun ticket reconnu',1);if(!k)IM.errs.push(`${f.name} : aucun ticket reconnu`)}
    else if(r.kind==='json'){B.closeSheet(d);setTimeout(()=>B.importFlow(r.text),220);return}
   }catch(e){if(IM.cancel)return;set(e.message||'Lecture impossible',1);row?.classList.add('err');IM.errs.push(`${f.name} : ${e.message||'lecture impossible'}`)}}
  if(IM.cancel)return;
  IM.tables=tables;IM.busy=false;
  if(imgs.length)M.pendingImgs=imgs;
  build();preview();
 }
 function build(){
  IM.rows=[...IM.src.map(x=>({...x}))];
  for(const t of IM.tables||[]){if(!t.rows.length)continue;let hi=t.rows.findIndex(r=>Object.keys(guessMap(r)).length>=3);if(hi<0)hi=0;
   const head=t.rows[hi];t.head=head;t.map=t.map||guessMap(head);
   t.rows.slice(hi+1).forEach(r=>IM.rows.push({b:rowToBet(r,t.map),from:t.name}))}
  const seen=new Set();
  for(const r of IM.rows){r.err=errOf(r.b);const k=sig(r.b);r.dup=!!(B.findDup(r.b)||B.bets.find(x=>sig(x)===k))||seen.has(k);seen.add(k);r.on=!r.err&&!r.dup}
 }
 function preview(){
  const ok=IM.rows.filter(r=>r.on).length,dup=IM.rows.filter(r=>r.dup).length,er=IM.rows.filter(r=>r.err).length;
  d.querySelector('h2').textContent='Aperçu de l’import';
  d.body.innerHTML=`${(IM.tables||[]).filter(t=>t.head).map((t,ti)=>`<details class="card map"${Object.keys(t.map).length<4?' open':''}><summary><b>Colonnes · ${esc(t.name)}</b><span class="hint">${Object.keys(t.map).length} reconnues</span></summary><div class="mapg">${Object.keys(FL).map(k=>`<label class="fld"><span>${FL[k]}</span><select data-map="${k}" data-t="${ti}"><option value="">—</option>${t.head.map((h,i)=>`<option value="${i}"${t.map[k]===i?' selected':''}>${esc(String(h).slice(0,40))||'Colonne '+(i+1)}</option>`).join('')}</select></label>`).join('')}</div></details>`).join('')}
  <div class="impS"><span><b>${IM.rows.length}</b> lignes</span><span class="pos"><b>${ok}</b> sélectionnées</span><span class="warnc"><b>${dup}</b> doublons</span><span class="neg"><b>${er}</b> erreurs</span></div>
  ${IM.errs.length?`<div class="value"><b>Fichiers non lus</b>${IM.errs.map(x=>`<p class="hint">${esc(x)}</p>`).join('')}</div>`:''}
  <div class="impA"><button type="button" class="lnk2" data-all="1">Tout sélectionner</button><button type="button" class="lnk2" data-all="0">Tout désélectionner</button></div>
  <div class="impL">${IM.rows.slice(0,400).map((r,i)=>`<label class="impR${r.err?' bad':r.dup?' dup':''}"><input type="checkbox" data-r="${i}"${r.on?' checked':''}${r.err?' disabled':''}><div class="grow"><div class="t1">${esc(r.b.event||'Sans match')}</div><div class="t2">${[B.fmtD(r.b.date),r.b.pick,r.b.book,r.b.odds>1?'cote '+B.dec(r.b.odds):'',r.b.stake>0?B.money(r.b.stake):'',B.STL[r.b.status]].filter(Boolean).map(esc).join(' · ')}</div>${r.err?`<div class="t2 neg">${r.err}</div>`:r.dup?'<div class="t2 warnc">Déjà enregistré ou en double</div>':r.warn?`<div class="t2 warnc">${esc(r.warn)}</div>`:''}</div></label>`).join('')}${IM.rows.length>400?`<p class="hint">… et ${IM.rows.length-400} autres lignes (incluses selon ta sélection).</p>`:''}</div>`;
  d.foot.innerHTML=`<div class="two"><button type="button" class="btn ghost" id="impBack">Retour</button><button type="button" class="btn pri" id="impGo"${ok?'':' disabled'}>Importer ${ok} pari${ok>1?'s':''}</button></div>`;
  $('impBack').onclick=()=>{d.querySelector('h2').textContent='Importer des paris';choose()};$('impGo').onclick=doImport;
 }
 d.body.onchange=e=>{const c=e.target.closest('[data-r]');if(c){IM.rows[+c.dataset.r].on=c.checked;const ok=IM.rows.filter(r=>r.on).length;$('impGo').disabled=!ok;$('impGo').textContent=`Importer ${ok} pari${ok>1?'s':''}`;d.body.querySelector('.impS .pos b').textContent=ok;return}
  const s=e.target.closest('[data-map]');if(s){const t=IM.tables[+s.dataset.t];if(s.value==='')delete t.map[s.dataset.map];else t.map[s.dataset.map]=+s.value;build();preview()}};
 d.body.addEventListener('click',e=>{const a=e.target.closest('[data-all]');if(!a)return;IM.rows.forEach(r=>{if(!r.err)r.on=a.dataset.all==='1'});preview()});
 async function doImport(){
  const list=IM.rows.filter(r=>r.on&&!r.err).map(r=>r.b);IM.cancel=false;const done=[];
  d.body.innerHTML=`<div class="stack"><b id="impP">Import en cours…</b><div class="bpr big"><i id="impBar" style="width:0"></i></div></div>`;
  d.foot.innerHTML='<button type="button" class="btn ghost full" id="impStop">Arrêter</button>';$('impStop').onclick=()=>{IM.cancel=true};
  for(let i=0;i<list.length;i+=50){if(IM.cancel)break;const chunk=list.slice(i,i+50).map((b,k)=>({...b,ts:Date.now()+i+k}));B.bulk.add(chunk);done.push(...chunk.map(b=>b.id));
   $('impBar').style.width=Math.round(done.length/list.length*100)+'%';$('impP').textContent=`${done.length} sur ${list.length} paris importés`;await new Promise(r=>setTimeout(r,16))}
  M.save('lastImport',{ids:done,t:Date.now()});M.haptic(2);
  const skipped=IM.rows.filter(r=>r.dup&&!r.on).length,errs=IM.rows.filter(r=>r.err);
  d.querySelector('h2').textContent='Rapport d’import';
  d.body.innerHTML=`<div class="done"><div class="ok"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div><b>${done.length} pari${done.length>1?'s':''} importé${done.length>1?'s':''}${IM.cancel?' (arrêté)':''}</b></div>
   <div class="impS"><span><b>${skipped}</b> doublons ignorés</span><span class="neg"><b>${errs.length}</b> lignes en erreur</span></div>
   ${errs.length||IM.errs.length?`<details class="card"><summary><b>Détail des erreurs</b></summary>${IM.errs.map(x=>`<p class="hint">${esc(x)}</p>`).join('')}${errs.slice(0,200).map(r=>`<p class="hint">${esc(r.from)} · ${esc(r.b.event||'ligne sans match')} : ${r.err}</p>`).join('')}</details>`:''}`;
  d.foot.innerHTML=`<div class="two"><button type="button" class="btn ghost" id="impUndo">Annuler l’import</button><button type="button" class="btn pri" id="impOk">Terminer</button></div>`;
  $('impUndo').onclick=()=>undoImport();
  $('impOk').onclick=()=>{B.closeSheet(d);if(M.pendingImgs){const f=M.pendingImgs;M.pendingImgs=null;setTimeout(()=>{B.openAdd();B.analyse(f)},240)}};
 }
 async function undoImport(){const L=M.store('lastImport');if(!L?.ids?.length)return;
  if(!await B.ask('Annuler l’import ?',`<p class="hint">Les ${L.ids.length} paris ajoutés par cet import seront supprimés. Les paris saisis autrement ne sont pas touchés.</p>`,'Supprimer ces paris',true))return;
  const ids=L.ids.filter(id=>B.bets.some(b=>b.id===id));B.bulk.del(ids);M.save('lastImport',null);B.toast(`${ids.length} paris retirés`);choose()}
 choose();M.open(d);if(files?.length)run(files);
}
M.importUI=importUI;

/* ============ 1. partage depuis l'iPhone (Raccourci Apple) et partage Android ============ */
async function shared(){
 const u=new URL(location.href),q=u.searchParams,h=new URLSearchParams(location.hash.slice(1).includes('=')?location.hash.slice(1):'');
 // le texte arrive de préférence après « # » : il reste sur l'appareil (jamais envoyé au serveur qui héberge l'appli)
 const clean=t=>String(t||'').slice(0,20000).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'').replace(/\r\n?/g,'\n');
 const txt=clean(h.get('share')||q.get('share')),clip=q.get('add')==='clip'||h.get('add')==='clip',ct=h.get('add')==='cliptext'||q.get('add')==='cliptext',sf=q.get('shared')==='1';
 if(!txt&&!clip&&!ct&&!sf)return;
 ['share','add','shared'].forEach(k=>q.delete(k));history.replaceState(null,'',u.pathname+(q.toString()?'?'+q:'')+(txt||clip||ct?'':location.hash));
 const go=()=>{if(!B.store)return setTimeout(go,200);
  if(txt){const parts=txt.split(/\n?#{3,}\n?/).map(x=>x.trim()).filter(Boolean);let Ts=parts.map(p=>B.parseTicket(p)),raws=parts;
   // on garde tout ce qui a été reconnu, même sans sélection lisible (mise, bookmaker…), et le texte reste consultable
   const keep=Ts.map((T,i)=>T.legs.length||T.stake||T.total>1||T.book?i:-1).filter(i=>i>=0);
   if(!keep.length){B.openAdd();B.ADD.res=[];$('addTxt').value=txt;B.addStep('text');return B.toast('Ticket non reconnu : vérifie le texte reçu')}
   toReview(keep.map(i=>Ts[i]),null,keep.map(i=>raws[i]))}
  else if(ct){B.openAdd();$('addTxt').value='';B.addStep('text');setTimeout(()=>$('addTxtPaste')?.focus(),300)}
  else if(sf){caches.open('bankroll-share').then(async c=>{const ks=await c.keys(),files=[];for(const k of ks){const r=await c.match(k);const b=await r.blob();files.push(new File([b],decodeURIComponent(k.url.split('/').pop())||'capture.png',{type:b.type||'image/png'}));await c.delete(k)}
   if(files.length){B.openAdd();B.analyse(files)}else B.toast('Aucune image reçue')}).catch(()=>B.toast('Partage illisible'))}
  else{B.openAdd();setTimeout(()=>$('addPaste')?.click(),300)}};
 go();
}
function shareHelp(){
 const d=M.sheet('shareDlg','Lecture par l’iPhone (Raccourci Apple)');
 const url=location.origin+location.pathname;
 d.body.innerHTML=`<p class="hint">Une page web ne peut pas utiliser directement la reconnaissance de texte d’Apple. Un <b>Raccourci</b> gratuit le fait pour elle : iOS lit la capture <b>sur ton iPhone</b> avec « Extraire le texte de l’image », puis transmet <b>uniquement le texte</b> à Bankroll, qui l’analyse et te le fait vérifier. Aucune image n’est envoyée.</p>
 <div class="grp">Créer le raccourci (une seule fois, iOS 16 ou plus)</div>
 <ol class="steps">
  <li>Ouvre l’app <b>Raccourcis</b>, touche <b>+</b>, nomme-le <b>Bankroll</b>.</li>
  <li>Touche <b>ⓘ</b> puis active <b>Afficher dans la feuille de partage</b> ; types acceptés : <b>Images</b> uniquement.</li>
  <li>Ajoute <b>Extraire le texte de l’image</b> (entrée : <i>Entrée du raccourci</i>).</li>
  <li>Ajoute <b>Combiner le texte</b> avec le séparateur <b>Personnalisé</b> : <code>###</code> (utile si tu partages plusieurs captures d’un même ticket).</li>
  <li>Ajoute <b>Encoder en URL</b> (entrée : <i>Texte combiné</i>).</li>
  <li>Ajoute <b>Ouvrir les URL</b> avec l’adresse ci-dessous suivie de la variable <b>Texte encodé en URL</b>.</li>
 </ol>
 <p class="hint"><code id="shUrl">${esc(url)}#share=</code></p>
 <div class="two"><button type="button" class="btn ghost" id="shCopy">Copier l’adresse</button><button type="button" class="btn pri" id="shTest">Tester avec un exemple</button></div>
 <div class="grp">Utilisation</div>
 <p class="hint">Dans Photos ou juste après une capture : <b>Partager › Bankroll</b>. Le ticket s’ouvre directement dans l’écran de vérification, avec le texte lu par iOS consultable en bas.</p>
 <div class="grp">Sécurité</div>
 <p class="hint">Le texte est placé après le signe <code>#</code> : il n’est jamais transmis au serveur qui héberge l’appli, il est effacé de l’adresse dès l’ouverture, limité en taille, nettoyé des caractères invisibles et traité comme du texte brut (aucun code exécuté). Les mises et les cotes restent à vérifier avant l’enregistrement.</p>
 <div class="grp">Si Bankroll est sur ton écran d’accueil</div>
 <p class="hint">iOS ouvre les liens des Raccourcis dans Safari, dont les données sont séparées de celles de l’appli installée. Dans ce cas, remplace les étapes 5 et 6 par <b>Copier dans le presse-papiers</b> (entrée : <i>Texte combiné</i>), puis ouvre Bankroll : <b>Ajouter › Coller le texte d’un ticket › Coller</b>.</p>
 <div class="grp">Android, ordinateur</div>
 <p class="hint">Une fois l’appli installée (Chrome, Edge), « Bankroll » apparaît directement dans le menu Partager pour les images, lues par le moteur intégré.</p>`;
 $('shCopy').onclick=async()=>{try{await navigator.clipboard.writeText(url+'#share=');B.toast('Adresse copiée')}catch{B.toast('Copie impossible : sélectionne l’adresse à la main')}};
 $('shTest').onclick=()=>{B.closeSheet(d);const ex='Betclic\nSimple\nMarseille   2,15\nRésultat (T.Rég)\nMarseille - Lyon\ndim. 22 déc. • 20:45\nMise 10,00 €\nGains potentiels 21,50 €';setTimeout(()=>toReview([B.parseTicket(ex)],null,[ex]),220)};
 M.open(d);
}

/* ============ 4. suggestions de matchs pendant la saisie ============ */
const LGN={'english-premier-league':'Premier League','french-ligue-1':'Ligue 1','french-ligue-2':'Ligue 2','laliga':'LaLiga','spanish-laliga':'LaLiga','italian-serie-a':'Serie A','german-bundesliga':'Bundesliga','german-2-bundesliga':'2. Bundesliga','portuguese-primeira-liga':'Liga Portugal','dutch-eredivisie':'Eredivisie','belgian-pro-league':'Jupiler Pro League','turkish-super-lig':'Süper Lig','scottish-premiership':'Scottish Premiership','uefa-champions-league':'Ligue des champions','uefa-europa-league':'Ligue Europa','uefa-europa-conference-league':'Ligue Conférence','coupe-de-france':'Coupe de France','fifa-world-cup':'Coupe du monde','uefa-european-championship':'Euro','english-fa-cup':'FA Cup','copa-del-rey':'Copa del Rey','mls':'MLS','saudi-pro-league':'Saudi Pro League','english-league-championship':'Championship'};
const GEN=/^(final|finals|group-stage|regular-season|first-phase|round-of-\d+|apertura|clausura|playoffs?)/;
const lgName=s=>{const k=String(s||'').replace(/^\d{4}(-\d{2})?-/,'');if(!k||GEN.test(k))return'';return LGN[k]||cap(k.replace(/-/g,' '))};
M.lgName=lgName;
const FX={mem:{},busy:null};
const logos=M.store('logos',{});let logoT;
const keepLogo=(n,u)=>{if(!u||!n)return;const k=fold(n);if(logos[k]===u)return;logos[k]=u;clearTimeout(logoT);logoT=setTimeout(()=>{const e=Object.entries(logos);M.save('logos',Object.fromEntries(e.slice(-700)))},800)};
M.logo=n=>logos[fold(n)]||'';
async function fixtures(){
 if(FX.busy)return FX.busy;
 FX.busy=(async()=>{const days=[...Array(9)].map((_,i)=>B.addDays(B.today(),i-1).replace(/-/g,'')),need=[];
  for(const d of days){if(FX.mem[d])continue;try{const c=JSON.parse(sessionStorage.getItem('bankroll.fx.'+d)||'null');if(c&&Date.now()-c.t<(d<days[1]?864e5:9e5)){FX.mem[d]=c.ev;continue}}catch{}need.push(d)}
  for(let i=0;i<need.length;i+=5){const ds=need.slice(i,i+5);
   const r=await fetch(B.SCORES_URL+'?dates='+ds.join(','),{headers:{apikey:B.SBK,Authorization:'Bearer '+B.ANON_JWT}});if(!r.ok)throw new Error('scores '+r.status);
   const j=await r.json(),by={};ds.forEach(d=>by[d]=[]);
   for(const g of j.events||[]){const d=B.iso(new Date(g.date)).replace(/-/g,'');(by[d]||(by[ds[0]]=by[ds[0]]||[])).push({id:g.id,date:g.date,lg:g.lg,st:g.st,h:{n:g.h.n,s:g.h.s,ab:g.h.ab,lo:g.h.lo||''},a:{n:g.a.n,s:g.a.s,ab:g.a.ab,lo:g.a.lo||''}});keepLogo(g.h.n,g.h.lo);keepLogo(g.a.n,g.a.lo);keepLogo(g.h.s,g.h.lo);keepLogo(g.a.s,g.a.lo)}
   for(const d of ds){FX.mem[d]=by[d]||[];try{sessionStorage.setItem('bankroll.fx.'+d,JSON.stringify({t:Date.now(),ev:FX.mem[d]}))}catch{}}}
  const seen=new Set();return Object.values(FX.mem).flat().filter(g=>!seen.has(g.id)&&seen.add(g.id))})();
 try{return await FX.busy}finally{FX.busy=null}
}
M.fixtures=fixtures;
const tScore=(q,t)=>{const fq=fold(q);if(fq.length<3)return 0;return Math.max(B.nameSim(q,t.n),B.nameSim(q,t.s),[t.n,t.s].some(x=>fold(x).startsWith(fq))?.9:0,[t.n,t.s].some(x=>fold(x).includes(fq))?.7:0,t.ab&&fold(t.ab)===fq?.85:0)};
async function suggest(q){
 const all=await fixtures(),tt=B.splitTeams(q)||q.split(/\s+(?:contre|vs|face à)\s+|\s+-\s*$/i).filter(Boolean),now=Date.now()-3*36e5;
 const out=[];
 for(const g of all){if(new Date(g.date).getTime()<now&&g.st!=='in')continue;
  let sc;if(tt.length>1)sc=Math.max(Math.min(tScore(tt[0],g.h),tScore(tt[1],g.a)),Math.min(tScore(tt[0],g.a),tScore(tt[1],g.h)));else sc=Math.max(tScore(tt[0],g.h),tScore(tt[0],g.a));
  if(sc>=.6)out.push({g,sc})}
 return out.sort((a,b)=>b.sc-a.sc||new Date(a.g.date)-new Date(b.g.date)).slice(0,6).map(x=>x.g);
}
let pop=null,popFor=null,popT,popSel=-1,popItems=[];
const hhmm=d=>new Date(d).toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const logoImg=(t,c='')=>t.lo?`<img class="tl ${c}" src="${esc(t.lo)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'tl mono ${c}',textContent:'${esc((t.ab||t.n||'?').slice(0,3)).replace(/'/g,'')}'}))">`:`<span class="tl mono ${c}">${esc((t.ab||t.n||'?').slice(0,3))}</span>`;
M.logoImg=logoImg;
function closePop(){pop?.remove();pop=null;popFor=null;popSel=-1}
function showPop(inp,list){
 closePop();if(!list.length)return;popFor=inp;popItems=list;
 pop=document.createElement('div');pop.className='ctxp';pop.setAttribute('role','listbox');pop.id='ctxPop';
 pop.innerHTML=list.map((g,i)=>`<button type="button" role="option" data-gi="${i}"><span class="lgs">${logoImg(g.h)}${logoImg(g.a)}</span><span class="grow"><b>${esc(g.h.n)} – ${esc(g.a.n)}</b><small>${esc([lgName(g.lg),hhmm(g.date),g.st==='in'?'En direct':''].filter(Boolean).join(' · '))}</small></span></button>`).join('')+'<p class="src">Matchs à venir · données ESPN</p>';
 (inp.closest('dialog')||document.body).append(pop);
 const r=inp.getBoundingClientRect(),host=inp.closest('dialog');const hr=host?host.getBoundingClientRect():{left:0,top:0};
 pop.style.left=(r.left-hr.left)+'px';pop.style.width=r.width+'px';
 const below=innerHeight-r.bottom>260;pop.style.top=(below?r.bottom-hr.top+6:r.top-hr.top-6-Math.min(300,pop.offsetHeight))+'px';
 inp.setAttribute('aria-controls','ctxPop');inp.setAttribute('aria-expanded','true');
}
function pick(g,inp){
 const v=`${g.h.n} – ${g.a.n}`,dt=(()=>{const d=new Date(g.date);return B.iso(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})(),comp=lgName(g.lg);
 inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));
 const box=inp.closest('[data-l],[data-lid]')||inp.closest('form,dialog');
 const setF=(k,val)=>{if(!val)return;const el=inp.id==='fEvent'?$({comp:'fComp'}[k]||''):box?.querySelector(`[data-lk="${k}"],[data-f="${k}"]`);if(!el||(el.value&&k!=='dt'&&k!=='comp'))return;el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 setF('comp',comp);setF('dt',dt);setF('sport','Football');
 const tk=inp.closest('[data-t]'),lj=inp.closest('[data-l]');if(tk&&lj){const L=B.ADD.tk[+tk.dataset.t]?.legs[+lj.dataset.l];if(L){if(!L.dt)L.dt=dt;if(!L.comp)L.comp=comp;if(!L.sport)L.sport='Football'}}
 closePop();M.haptic();
}
document.addEventListener('input',e=>{
 const inp=e.target;if(!(inp instanceof HTMLInputElement)||inp.getAttribute('list')!=='evList'||ui.ctx===false)return;
 if(!e.isTrusted)return;clearTimeout(popT);const q=inp.value.trim();
 if(q.length<3){closePop();return}
 popT=setTimeout(async()=>{try{const L=await suggest(q);if(document.activeElement===inp&&inp.value.trim()===q)showPop(inp,L)}catch{closePop()}},260);
},true);
document.addEventListener('focusin',e=>{if(e.target.getAttribute?.('list')==='evList'&&ui.ctx!==false&&navigator.onLine)fixtures().catch(()=>{})});
document.addEventListener('keydown',e=>{if(!pop||e.target!==popFor)return;const bs=[...pop.querySelectorAll('[data-gi]')];
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();popSel=(popSel+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length;bs.forEach((b,i)=>b.setAttribute('aria-selected',i===popSel))}
 else if(e.key==='Enter'&&popSel>=0){e.preventDefault();pick(popItems[popSel],popFor)}else if(e.key==='Escape'){e.stopPropagation();closePop()}},true);
document.addEventListener('pointerdown',e=>{if(!pop)return;const b=e.target.closest('#ctxPop [data-gi]');if(b){e.preventDefault();pick(popItems[+b.dataset.gi],popFor)}else if(e.target!==popFor&&!e.target.closest('#ctxPop'))closePop()},true);
document.addEventListener('scroll',e=>{if(pop&&!e.target.closest?.('#ctxPop'))closePop()},true);
const ui=B.ui;

/* ============ points d'entrée ============ */
const ach=document.querySelector('#addDlg [data-step="choose"] .acs');
if(ach){const box=document.createElement('div');box.className='two acs';box.innerHTML=`<button type="button" class="ac" id="addVoice">${SV(P.mic)}Dicter un pari</button><button type="button" class="ac" id="addFile">${SV(P.sheet)}Importer un fichier</button>`;ach.after(box);
 $('addVoice').onclick=()=>{B.closeSheet($('addDlg'));setTimeout(voiceUI,220)};
 $('addFile').onclick=()=>{B.closeSheet($('addDlg'));setTimeout(()=>importUI(),220)}}
const REG=document.querySelector('[data-p="reglages"] .cols > div:last-child');
if(REG){const g=document.createElement('div');g.innerHTML=`<div class="grp">Automatisation</div><div class="list" id="autoList">
 ${M.row('xShare','share','b','Partage depuis l’iPhone','Raccourci Apple : capture → Partager → Bankroll')}
 ${M.row('xImport','sheet','g','Importer des paris','CSV, Excel, PDF, captures, historique de bookmaker')}
 ${M.row('xDict','book','w','Dictionnaire personnel','Corrections mémorisées des lectures de tickets')}
 <div class="li"><span class="ico g">${SV(P.mic)}</span><div class="grow"><div class="t1">Suggestions de matchs</div><div class="t2">Pendant la saisie d’une équipe · football</div></div><button class="sw" type="button" role="switch" id="ctxSw" aria-checked="${ui.ctx!==false}" aria-label="Suggestions de matchs"></button></div></div>`;
 const dg=[...REG.querySelectorAll('.grp')].find(x=>/Données/.test(x.textContent));REG.insertBefore(g,dg||null);
 $('xShare').onclick=e=>{e.preventDefault();shareHelp()};$('xImport').onclick=e=>{e.preventDefault();importUI()};$('xDict').onclick=e=>{e.preventDefault();dictUI()};
 $('ctxSw').onclick=e=>{ui.ctx=ui.ctx===false;B.saveUi();e.currentTarget.setAttribute('aria-checked',ui.ctx!==false)}}
M.dictUI=dictUI;M.voiceUI=voiceUI;M.shareHelp=shareHelp;
shared();
// onglet déjà ouvert : Safari ne recharge pas la page quand seule la partie après # change
addEventListener('hashchange',()=>{if(/(^|[#&])(share|add)=/.test(location.hash))shared()});
})();
