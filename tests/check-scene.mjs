import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {facetDistance} from '../src/scripts/sky-depth.js'

const home=readFileSync('dist/index.html','utf8')
for(const file of ['weather','swallows','hillside']){
  assert.equal(home.split('src="/'+file+'.js"').length,2)
  assert(!readFileSync('dist/about.html','utf8').includes('src="/'+file+'.js"'))
}

function readFunction(file,name){
  const source=readFileSync('public/'+file+'.js','utf8')
  const window={}
  runInNewContext(source.replace('})()', 'window.check='+name+';})()'),{window,document:{documentElement:{classList:{contains:()=>false}}}})
  return window.check
}
const forecast=readFunction('weather','forecast')
const timing=forecast(30)
assert.equal(timing.rain,1)
assert.equal(timing.wet,1)
assert.equal(forecast(46).rain,0)
assert(forecast(46).wet>.5)
assert.equal(forecast(70).wet,0)
let showers=0,wet=0,prev=forecast(0)
for(let i=1;i<357*20;i++){
  const next=forecast(i/20)
  if(next.rain>0){
    if(!prev.rain)showers++
    wet++
    assert(next.cover>.36)
  }
  for(const name of ['rain','cover','wet']){
    assert(next[name]>=0 && next[name]<=1)
    assert(Math.abs(next[name]-prev[name])<.02)
  }
  prev=next
}
assert.equal(showers,3)
assert(wet<357*20*.17)
assert.deepEqual(forecast(357),forecast(0))
// Verify the visible faces of both crops, including the partial
// occlusion of each pane by its neighbour. Run the scene declarations
// only, before creating the browser or worker renderer.
const skySource=readFileSync('public/sky.js','utf8')
const scenes=runInNewContext(skySource.slice(skySource.indexOf('const scenes='),skySource.indexOf('const ground='))+';scenes')
// Follow one stem during a full pass, then hold the pointer still on
// the field. The spring must settle even when the pointer never leaves.
const meadowMotion=runInNewContext(skySource.slice(skySource.indexOf('  const {sin'),skySource.indexOf('  function painter('))+';meadowMotion')
function comb(frames,dir,vertical=false,fps=30){
  const wind=meadowMotion(1170,658,448,false)
  const blade={x:480,y:514,reach:20,z:.4,bias:.4,lag:0}
  wind.init(blade)
  const step=1/fps
  let peak=0
  for(let i=0;i<frames+fps*3;i++){
    const p=dir*(Math.min(i/frames,1)-.5)*180
    const q=dir*(Math.min((i+1)/frames,1)-.5)*180
    wind.advance(step,{active:true,r:90,
      oldX:vertical?486:486+p,x:vertical?486:486+q,
      oldY:vertical?501+p:501,y:vertical?501+q:501})
    wind.bend(blade,step)
    peak=Math.max(peak,dir*(vertical?blade.press:blade.bend))
    assert(Number.isFinite(blade.bend+blade.press+blade.lag))
  }
  assert.equal(Math.abs(blade.bend)+Math.abs(blade.press)+Math.abs(blade.lag),0)
  return peak
}
for(const direction of [1,-1]){
  const slow=comb(38,direction),fast=comb(7,direction)
  assert(slow>.05&&fast>slow*1.4,'A quick flick should bend farther than a slow pass')
  assert(comb(8,direction,true)>.2,'Raise and depress the tips along a vertical pass')
  assert(comb(1,direction,false,15)>.2,'Catch a fast stroke even between two frames')
}
const faces=readFunction('weather','faces')
for(const name of ['field','mobile']){
  const panes=faces(scenes[name],name==='mobile')
  assert.equal(panes.length,6)
  const boundary=(face,y)=>{
    const [a,b,c,d]=face.corners
    const x=(p,q)=>p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1])
    return [y<a[1]?x(b,a):x(a,d),x(b,c)]
  }
  for(const [i,pane] of panes.entries()){
    const distance=facetDistance(pane.corners)
    // A disc crossing a bevel must be treated independently on either
    // side, even when its centre is outside the pane.
    const [a,b,c]=pane.corners
    for(const [p,q] of [[a,b],[b,c]]){
      const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2
      const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)
      assert(Math.abs(distance(x,y))<1e-8)
      assert(distance(x-dy/length,y+dx/length)>.99)
      assert(distance(x+dy/length,y-dx/length)<-.99)
    }
    for(const u of [.05,.33,.62,.96]){
      const line=pane.channel(u)
      assert(line.end>line.start)
      for(let y=line.start+1;y<line.end-1;y++){
        const x=line.x(y),[left,right]=boundary(pane,y)
        assert(x>=left-.01&&x<=right+.01,'Stay within the visible glass')
        assert(distance(x,y)>=-.01,'Rain and transmitted light must share a face')
        assert(x>line.x(y+1),'Follow the sloping edge toward the foot')
        if(i>0)assert(x>=boundary(panes[i-1],y)[1]-.01,'Never cross a seam')
      }
    }
  }
}
const wander=readFunction('hillside','wander')
for(const fps of [15,30,60]){
  const listeners={}
  const hero={clientWidth:1200,addEventListener(k,v){listeners[k]=v}}
  const runner=wander(hero,{})
  const aim=(clientX)=>listeners.pointermove({isPrimary:true,clientX,pointerType:'mouse',target:{closest:()=>false}})
  const unit=.04,step=t=>runner(t,.43,unit)
  let prev=step(0),peak=0,right
  for(let j=1;j<=fps*14;j++){
    if(j===1||j===fps*6) {
      aim(j===1?1130:120)
    }
    const pose=step(j/fps)
    peak=Math.max(peak,Math.abs(pose.x-prev.x)/unit*fps)
    const slip=pose.feet.map((foot,i)=>
      Math.abs((pose.x+foot.x*unit)-(prev.x+prev.feet[i].x*unit)))
    assert(Math.min(...slip)<1e-8,'One boot must stay planted')
    if(j===fps*6)right=pose.x
    prev=pose
  }
  assert(right>.47 && prev.x<right-.042,'Turn after transferring weight')
  assert(peak>.33 && peak<.43,'Keep a calm pace')
}
console.log('Verified spring recovery, fast and slow strokes, weather timing, shared glass edges, drying, gait speed, fixed foot contacts and turns.')
