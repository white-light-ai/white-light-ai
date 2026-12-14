import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {cycleSeconds,minuteAt,secondAt,cycleMinute,onTimeline,resumeAt} from '../src/scripts/time-dial.js'

const home=readFileSync('dist/index.html','utf8')
const source=readFileSync('src/scripts/daylight.js','utf8').trim()
assert(home.includes(source),'Expected the inline local clock in the homepage build.')
assert(home.indexOf(source)<home.indexOf('<picture>'),'The first exposure must precede the hero picture.')
assert(!readFileSync('dist/about.html','utf8').includes('landscape-exposure'))
let time=0, tick
const events={}, css={}, fields={}
const element = id => ({setAttribute(key,v){fields[id]=v.split(' ').map(Number)}})
const hero={dataset:{},style:{setProperty(k,v){css[k]=v},removeProperty(k){delete css[k]}},
  querySelectorAll(){return ['red','green','blue'].map(element)}, querySelector(){return element('matrix')}}
const addEventListener=(event,callback)=>{events[event]=callback}
const document={currentScript:{parentElement:hero},hidden:false,addEventListener}
class LocalClock {
  getHours(){return Math.floor(time/60)}
  getMinutes(){return time%60}
  getSeconds(){return 0}
  getMilliseconds(){return 0}
}
runInNewContext(source,{document,window:{addEventListener},Date:LocalClock,
  setTimeout(fn,ms){assert.equal(ms,60025);tick=fn;return 1},clearTimeout(){tick=null}})
const checkpoints=new Map([[0,'night'],[360,'dawn'],[510,'day'],[720,'day'],[960,'day'],[1080,'dusk'],[1200,'night'],[1439,'night']])
let prev=1
for (time=0;time<1440;time++){
  tick()
  const phase=hero.dataset.time
  if(checkpoints.has(time))assert.equal(phase,checkpoints.get(time))
  assert.equal(Boolean(css['--exposure']),phase!=='day')
  const n=Number(css['--night'])
  assert(n>=0 && n<=1 && Math.abs(n-prev)<.018,'Night faded too fast at minute '+time)
  prev=n
  for(const key of ['red','green','blue']){
    assert.equal(fields[key].length,9)
    assert(fields[key].every((x,i,a)=>Number.isFinite(x)&&x>=0&&x<=1&&(!i||x>=a[i-1])))
  }
  assert.equal(fields.matrix.length,20)
  assert(fields.matrix.every(Number.isFinite))
}
document.hidden=true
events.visibilitychange()
assert.equal(tick,null)
time=720
document.hidden=false
events.visibilitychange()
assert.equal(hero.dataset.time,'day')
events.pagehide()
assert.equal(tick,null)
time=90
events.pageshow()
assert.equal(hero.dataset.time,'night')
// A tour takes precedence over system time until explicitly dismissed.
hero.sunlight.preview(375)
assert.equal(tick,null)
events.focus()
assert.equal(hero.dataset.time,'dawn')
hero.sunlight.preview(1080)
time=720
events.visibilitychange()
assert.equal(hero.dataset.time,'dusk')
hero.sunlight.live()
assert.equal(hero.dataset.time,'day')
assert.equal(typeof tick,'function')
assert.equal(cycleSeconds,180)
for (const [s,m] of [[0,240],[6,285],[40,510],[89,960],[125,1200],[180,1680]]) {
  assert.equal(minuteAt(s),m)
}
let before=-1
for (let m=240;m<=1680;m++) {
  const s=secondAt(m)
  assert(s>before && Math.abs(minuteAt(s)-m)<.01)
  before=s
}
for(let m=0;m<1440;m++){
  const start=secondAt(onTimeline(m))
  for(const loop of [0,1,2,100]){
    assert.equal(cycleMinute(start+loop*cycleSeconds)%1440,m)
  }
}
for(let i=0;i<cycleSeconds*60;i++){
  const span=(minuteAt((i+1)/60)-minuteAt(i/60))*60
  assert(span>6 && span<10.1,'Avoid speeding through the middle of either arc')
}
for(const t of [180,360,18000]){
  assert.equal(cycleMinute(t-.001)%1440,cycleMinute(t+.001))
}
console.log('Verified all 1,440 local starting minutes, repeated 180-second loops, seeking, visibility and restoration.')

const saved={minute:1440,position:secondAt(1440),running:true,open:false,walker:{x:.35},landscape:4.2}
function restored(visit,entry=saved,disabled=false){
  time=720
  runInNewContext(source,{document,window:{addEventListener,navigation:{activation:{navigationType:visit}}},
    Date:LocalClock,setTimeout(){return 1},clearTimeout(){},matchMedia:()=>({matches:disabled}),
    localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>JSON.stringify(entry)}})
  return hero.sunlight.resume
}
for(const visit of ['reload','traverse']){
  assert.equal(restored(visit)?.landscape,4.2)
  assert.equal(resumeAt(restored(visit)),saved.position)
  assert.equal(cycleMinute(resumeAt(restored(visit,{...saved,position:53}))),1440)
  assert.equal(hero.dataset.time,'night')
  assert.equal(cycleMinute(resumeAt(restored(visit,{...saved,position:30,minute:960}))),960)
  assert.equal(hero.dataset.time,'day')
  assert.equal(restored(visit,{...saved,minute:1800}),undefined)
  assert.equal(restored(visit,saved,true),undefined)
  assert.equal(restored(visit,{...saved,running:false,open:true},true)?.walker.x,.35)
}
assert.equal(restored('navigate'),undefined)
assert.equal(hero.dataset.time,'day')
assert(home.includes('class="crescent"')&&home.includes('class="sun-disc"'))
assert(home.includes('src="/hillside.js"'))
console.log('Checked restored playhead, held sky, reduced motion and fresh visits.')

import {minuteFromBearing,orbitAt} from '../src/scripts/time-dial.js'
for(let minute=0;minute<1440;minute++){
  const {x,alt}=orbitAt(minute)
  assert.equal(minuteFromBearing(Math.atan2(x,alt)),minute)
  assert.equal(minuteFromBearing(Math.atan2(-x,-alt),true),minute)
}
assert.equal(orbitAt(720).alt,1)
assert.equal(orbitAt(360).x,-1)
assert.equal(orbitAt(1080).x,1)
console.log('Verified clockwise and counterclockwise input across the full solar and lunar paths.')
