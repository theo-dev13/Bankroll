import {execFileSync as run} from 'node:child_process'
import {zonesJaunes,coteLue} from './zones.mjs'
import fs from 'node:fs'
for(const file of fs.readdirSync('.').filter(f=>f.endsWith('.png'))){
 const [width,height]=run('identify',['-format','%w %h',file]).toString().split(' ').map(Number)
 const data=run('convert',[file,'-depth','8','rgba:-'],{maxBuffer:64000000})
 const zones=zonesJaunes({width,height,data})
 const raw=run('./zone',[file],{input:zones.map(r=>Object.values(r).join(' ')).join('\n')}).toString().trim()
 console.log(file,zones.length,raw,coteLue(raw))
}
