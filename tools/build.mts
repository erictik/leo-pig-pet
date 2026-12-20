import {readFileSync,writeFileSync,readdirSync,copyFileSync} from 'node:fs'
import {load} from './format.mts'
const web=process.argv.includes('--web')
const out=web?'site':'dist'
const packs=readdirSync('pets').sort().map(id=>load('pets/'+id+'/pet.json'))
if(!packs.length)throw Error('Missing pets')
let html=readFileSync('src/index.html','utf8').replace('PACK_DATA',JSON.stringify(packs))
if(web)html=html.replace('src="app.js"></script>','src="src/app.js"></script><script src="web/tilt.js"></script>')
writeFileSync(out+'/index.html',html)
copyFileSync('src/pig.woff2',out+'/pig.woff2')
