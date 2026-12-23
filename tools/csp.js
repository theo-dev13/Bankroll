/* Règle de sécurité du navigateur (CSP) : recalcule l'empreinte des scripts écrits dans index.html.
   À lancer après CHAQUE modification d'un <script> de index.html : npm run csp   (npm test échoue sinon, et l'appli ne démarrerait pas) */
const fs=require('fs'),path=require('path'),c=require('crypto'),F=path.join(__dirname,'..','index.html');
const build=h=>{const H=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>`'sha256-${c.createHash('sha256').update(m[1]).digest('base64')}'`);
 return h.replace(/(http-equiv="Content-Security-Policy" content=")[^"]*"/,`$1default-src 'none'; script-src 'self' 'wasm-unsafe-eval' ${H.join(' ')}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://a.espncdn.com; connect-src 'self' blob: data: https://hejpijsacxkmdphvbwzn.supabase.co; worker-src 'self' blob:; frame-src 'self'; manifest-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'"`)};
module.exports=build;
if(require.main===module){const h=fs.readFileSync(F,'utf8'),n=build(h);if(process.argv[2]==='--check'){if(h!==n){console.log('ÉCHEC CSP : lance « npm run csp »');process.exit(1)}console.log('CSP : OK')}else{fs.writeFileSync(F,n);console.log('CSP mise à jour')}}
