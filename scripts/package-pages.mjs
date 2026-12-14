import {readdirSync,readFileSync,mkdirSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,sep} from 'node:path'
import assert from 'node:assert/strict'

const files={},local={},kv={}
const out='.pages'
mkdirSync(out,{recursive:true})
for(const f of readdirSync('dist',{recursive:true}).sort()){
  const file=join('dist',f)
  if(!statSync(file).isFile())continue
  const path='/'+f.split(sep).join('/')
  const data=readFileSync(file)
  const hash=createHash('sha256').update(data).digest('hex')
  files[path]=[hash,data.length]
  if(/\.(js|css|html|svg)$/.test(path))local[path]=data.toString('utf8')
  else{
    assert(/\.(webp|otf|ttf|txt)$/.test(path),'Add the content type and decide how to serve '+path)
    kv[path]=hash
  }
}
assert('/index.html' in local && '/about.html' in local)
const code=readFileSync(new URL('worker.mjs',import.meta.url),'utf8')
  .replace("import {intake,review} from '../src/data/intake.js'",()=>readFileSync(new URL('../src/data/intake.js',import.meta.url),'utf8').replace(/^export /gm,''))
  .replace('const files = {}',()=> 'const files = '+JSON.stringify(files))
  .replace('const local = {}',()=> 'const local = '+JSON.stringify(local))
writeFileSync(join(out,'_worker.js'),code)
writeFileSync(join(out,'files.json'),JSON.stringify(files))
writeFileSync(join(out,'kv.json'),JSON.stringify(kv,null,2))
console.log('Packed '+Object.keys(local).length+' files into the Pages module. Check '+Object.keys(kv).length+' keys in the SITE binding before release.')
