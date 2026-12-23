/* Notifications : abonnement de cet appareil. L'envoi se fait côté serveur (fonction bankroll-settle). */
(()=>{
const B=window.BR,$=B.$,FLAG='bankroll.push',DAY='bankroll.push.at';
const VAPID='BCxzI8FS2z64O24mu3iVKRkwply3bb8bLfy2VrFqSFVmF8RbClUozJSuRQ-AS3WubvVcPWT7JVD7dlfa0W7kgyk';
const ls=(k,v)=>{try{return v===undefined?localStorage.getItem(k):v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
const can=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const ios=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const on=()=>can()&&!!B.auth&&ls(FLAG)==='1'&&Notification.permission==='granted';
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ready=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('l’appli n’est pas encore prête, réessaie dans un instant')),8000))]);
async function call(method,path,body,at){
 const r=await fetch(B.SB+'/rest/v1/'+path,{method,headers:{apikey:B.SBK,Authorization:'Bearer '+(at||await B.token()),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 if(!r.ok)throw new Error('erreur '+r.status);
}
async function subscribe(test){
 const reg=await ready();let s=await reg.pushManager.getSubscription();
 if(s&&s.options?.applicationServerKey&&b64(s.options.applicationServerKey)!==VAPID){await s.unsubscribe();s=null}
 if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(VAPID)});
 await call('POST','rpc/bankroll_push_save',{p_endpoint:s.endpoint,p_p256dh:b64(s.getKey('p256dh')),p_auth:b64(s.getKey('auth')),p_test:!!test});
 ls(FLAG,'1');ls(DAY,String(Date.now()));
}
async function off(at){
 ls(FLAG,null);if(!can())return;
 try{const reg=await navigator.serviceWorker.getRegistration(),s=await reg?.pushManager.getSubscription();if(!s)return;
  await call('DELETE','bankroll_push?endpoint=eq.'+encodeURIComponent(s.endpoint),null,at).catch(()=>{});await s.unsubscribe()}catch{}
}
function why(){
 if(B.DEMO)return'Indisponibles en mode démo';
 if(ios()&&!installed())return'Ajoute d’abord Bankroll à l’écran d’accueil : bouton Partager, puis « Sur l’écran d’accueil »';
 if(!can())return'Ce navigateur ne gère pas les notifications';
 if(!B.auth)return'Connecte-toi à ton compte pour les activer';
 if(Notification.permission==='denied')return'Bloquées sur cet appareil : autorise Bankroll dans les réglages de notifications';
 return'';
}
let busy=false;
function paint(){
 const sw=$('pushSw');if(!sw)return;const w=why(),k=on();
 sw.setAttribute('aria-checked',k);
 $('pushInfo').textContent=busy?'Activation…':w||(k?'Résultats, dernière sélection d’un combiné et paris à régler':'Reçois le résultat de tes paris, même appli fermée');
 $('quietRow').hidden=!k;$('quietSw').setAttribute('aria-checked',B.cfg.quiet!==false);
}
$('pushSw').onclick=async()=>{
 if(busy)return;const w=why();if(w&&!on()){B.toast(w);return paint()}
 if(on()){busy=true;await off();busy=false;paint();B.toast('Notifications désactivées sur cet appareil');return}
 busy=true;paint();
 try{
  const p=await Notification.requestPermission();
  if(p!=='granted')B.toast('Notifications non autorisées');
  else{await subscribe(true);B.toast('Notifications activées')}
 }catch(e){ls(FLAG,null);B.toast('Activation impossible : '+(e.message==='Failed to fetch'||e.message==='Load failed'?'pas de connexion internet':e.message))}
 busy=false;paint();
};
$('quietSw').onclick=()=>{const q=B.cfg.quiet===false;B.store.saveCfg({...B.cfg,quiet:q});paint();B.toast(q?'Silence de minuit à 8 h':'Notifications jour et nuit')};
/* une notification touchée ouvre les paris, à jour */
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.go==='paris'){location.hash='#paris';B.sync()}else if(e.data?.push)B.sync()});
/* l'abonnement peut être renouvelé par le téléphone : on le réenregistre une fois par jour */
setTimeout(()=>{if(on()&&Date.now()-(+ls(DAY)||0)>864e5)subscribe(false).catch(()=>{});paint()},4000);
window.BRN={paint,off};paint();
})();
