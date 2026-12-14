import assert from 'node:assert/strict'
import {readFileSync, readdirSync, statSync} from 'node:fs'
import {join, sep} from 'node:path'

const files = new Set(readdirSync('dist',{recursive:true})
  .filter(file=>statSync(join('dist',file)).isFile())
  .map(file=>'/'+file.split(sep).join('/')))
const read = file => readFileSync('dist'+file,'utf8')
const pages=new Map()
const origin='https://whitelightai.vercel.app'
const matches = (source,regex) => [...source.matchAll(regex)].map(match=>match[1])

for(const file of files){
  if(!file.endsWith('.html'))continue
  const route=file==='/index.html'?'/':file.slice(0,-5)
  const html=read(file)
  for(const [image] of html.matchAll(/<img\b[^>]*>/g)){
    assert(image.includes('draggable="false"'),'Draggable artwork on '+route)
  }
  const ids=matches(html,/\sid="([^"]+)"/g)
  assert.equal(ids.length,new Set(ids).size,'Duplicate IDs on '+route)
  for(const tag of ['main','h1','header','footer']){
    assert.equal((html.match(new RegExp('<'+tag+'\\b','g'))||[]).length,1,'Check <'+tag+'> on '+route)
  }
  assert(html.includes('name="generator" content="Astro v'),route)
  assert(html.includes('rel="canonical" href="'+origin+route+'"'),route)
  assert(html.includes('href="https://github.com/white-light-ai"'),route)
  assert(html.includes('scrollbar-gutter:stable'),route)
  const palette=JSON.parse(html.match(/<script[^>]*id="fold-colours"[^>]*>(.*?)<\/script>/s)[1])
  assert(palette[route.slice(1)||'index'],'Missing transition colour on '+route)
  pages.set(route,{html,ids:new Set(ids)})
}

for(const route of ['/','/about','/join','/ideas','/journal','/open-source','/room-to-tinker','/the-offline-test','/in-praise-of-undo']){
  assert(pages.has(route),'Missing '+route)
}
let checked=0
function check(ref,route){
  const link=new URL(ref,origin+route)
  if(link.origin!==origin)return
  const dest=link.pathname
  assert(files.has(dest)||pages.has(dest),'Missing '+ref+' from '+route)
  if(link.hash&&pages.has(dest)){
    assert(pages.get(dest).ids.has(link.hash.slice(1)),'Broken anchor '+ref+' from '+route)
  }
  checked++
}
for(const [route,{html}] of pages){
  for(const ref of matches(html,/\s(?:href|src|srcset)="([^"]+)"/g))check(ref,route)
  for(const id of matches(html,/\s(?:for|aria-controls|aria-labelledby)="([^"]+)"/g))check('#'+id,route)
  for(const item of matches(html,/<script[^>]*data-photos[^>]*>(.*?)<\/script>/gs)){
    for(const [name] of JSON.parse(item))check('/assets/'+name+'.webp',route)
  }
}
for(const file of files){
  if(!file.endsWith('.css'))continue
  for(const ref of matches(read(file),/url\(['"]?([^'")]+)['"]?\)/g))check(ref,file)
}
const pointerSheet=[...files].find(name=>name.endsWith('.css')&&read(name).includes('light-cursor'))
assert(pointerSheet,'Missing circle cursor styles')
const pointerModule=[...files].find(name=>name.endsWith('.js')&&read(name).includes('circle-active'))
for(const {html} of pages.values()){
  assert(html.includes(pointerSheet),'Expected shared pointer stylesheet')
  assert((pointerModule&&html.includes(pointerModule))||html.includes('circle-active'),'Missing cursor script')
}
const home=pages.get('/').html
assert.equal(pages.size,9)
assert(home.includes('class="hero"')&&home.includes('reading-list'))
assert(home.includes('class="day-orbit"') && home.includes('class="dial-panel"'))
assert(!home.includes('Play 24 hours') && !home.includes('24 hours in 20s'))
assert(home.includes('devices they already own')&&home.includes('href="/ideas"'))
for(const kind of ['join','ideas'])assert(pages.get('/'+kind).html.includes('action="/api/'+kind+'"'))
assert(pages.get('/about').html.includes('href="/open-source"'))
assert(pages.get('/open-source').html.includes('hasn’t released any projects'))
for(const [route,{html}] of pages){
  assert.equal((html.match(/href="\/ideas"/g)||[]).length,1,'Single idea invitation on '+route)
  assert(html.match(/<header[\s\S]*?<\/header>/)?.[0].includes('Have an idea?'),'Missing idea invitation on '+route)
  const nav=html.match(/<header[\s\S]*?<\/header>/)[0]
  assert(nav.indexOf('class="github"')<nav.indexOf('class="idea-link"')&&nav.indexOf('class="idea-link"')<nav.indexOf('class="join-link"'))
  assert(!nav.includes('>GitHub</a>'))
  assert(html.includes('aria-controls="primary"')&&html.includes('id="primary"'),'Missing mobile navigation on '+route)
  assert(!/a team exploring|the team behind|software label|colour memory|cuttings|the next word|browse repositories|href="\/lab|href="\/studio/i.test(html),'Retired content on '+route)
}
console.log('Verified '+pages.size+' Astro pages, '+files.size+' output files and '+checked+' local references.')
