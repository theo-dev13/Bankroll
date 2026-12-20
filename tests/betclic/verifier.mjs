import fs from 'node:fs'
import assert from 'node:assert/strict'
const cas=JSON.parse(fs.readFileSync('attendus.json'))
const lignes=fs.readFileSync('mesures.txt','utf8').trim().split('\n')
assert.equal(cas.length,11)
assert.equal(cas.flatMap(c=>c.selections).length,16)
assert.equal(cas.filter(c=>c.etatCapture==='brouillon').length,4)
for(const c of cas){
 const line=lignes.find(l=>l.startsWith(c.image+' '))
 assert.ok(line,c.image)
 const [,n,brut,cote]=line.split(' ')
 assert.equal(n,'1')
 assert.equal(Number(cote),c.cote,c.image)
 assert.equal(Math.floor((c.miseCentimes*Math.round(c.cote*100)+50)/100),c.retourCentimes,c.image)
}
console.log('11 cotes conformes. 11 retours de référence cohérents. 16 sélections annotées manuellement.')
