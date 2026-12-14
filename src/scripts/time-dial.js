import {skyDepth} from './sky-depth.js'

// Seconds, unwrapped local minutes and instantaneous minutes per second.
// Allow a little extra time for twilight. Cap the midday and midnight
// crossings, where a small angular change covers the most screen pixels.
const stops = [[0,240,7.2],[6,285,7],[40,510,7.5],[89,960,7.5],[125,1200,7],[180,1680,7.2]]
export const cycleSeconds = stops.at(-1)[0]
export function minuteAt(seconds) {
  let i=0
  while (i<stops.length-2 && seconds>stops[i+1][0])i++
  const [x,a,da]=stops[i], [end,b,db]=stops[i+1]
  const h=end-x, u=(seconds-x)/h, v=1-u
  return (1+2*u)*v*v*a+u*v*v*h*da+(1+2*v)*u*u*b-u*u*v*h*db
}
export function secondAt(minute) {
  let a=0,b=cycleSeconds
  for(let i=0;i<18;i++){
    const t=(a+b)/2
    if(minuteAt(t)<minute)a=t
    else b=t
  }
  return (a+b)/2
}

// An open tab may have saved a position on a different timing curve.
// The displayed time is authoritative when that happens.
export function resumeAt({position,minute}){
  return position>=0 && position<=cycleSeconds && Math.abs(minuteAt(position)-minute)<1
    ? position : secondAt(minute)
}
// The curve starts at 04:00. At either end both the light and its rate of
// change agree, so wrapping the playhead never needs a fade or a reset.
export function cycleMinute(seconds){
  return Math.round(minuteAt(seconds%cycleSeconds))
}
export function onTimeline(minute){
  return minute<240?minute+1440:minute
}
// The moon is half a turn ahead. Noon sits at twelve o’clock on the sun's arc.
export function minuteFromBearing(angle,lunar=false){
  return (Math.round(angle*720/Math.PI)+(lunar?0:720)+1440)%1440
}
export function orbitAt(minute){
  const a=(minute-720)*Math.PI/720
  return {x:Math.sin(a),alt:Math.cos(a)}
}
function bindTimeDial(hero){
  if(!hero?.sunlight)return
  const dial=hero.querySelector('.time-dial')
  const orbit=dial.querySelector('.day-orbit')
  const point=orbit.querySelector('.day-position')
  const panel=dial.querySelector('.dial-panel')
  const toggle=dial.querySelector('.dial-toggle')
  const clock=dial.querySelector('time')
  const presets=dial.querySelectorAll('[data-minute]')
  const slider=dial.querySelector('input')
  const close=dial.querySelector('.dial-now')
  const body=hero.querySelector('.sky-clock')
  const sun=body.querySelector('.sun'),moon=body.querySelector('.moon')
  const readout=body.querySelector('.sky-readout')
  const resume=hero.sunlight.resume
  let drag=null,hold=0,hover=0
  const fmt=n=>String(n).padStart(2,'0')
  const time=m=>fmt(Math.floor(m/60)%24)+':'+fmt(m%60)
  const localMinute=()=>{
    const now=new Date()
    return onTimeline(now.getHours()*60+now.getMinutes())
  }
  const root=document.documentElement
  const automatic=()=>root.classList.contains('kinetic') && !matchMedia('(prefers-reduced-motion:reduce)').matches
  let visible=!('IntersectionObserver' in window),pageActive=true
  let running=false,request=0,from=0,position=0,shown=-1,painted=-1000

  // Store light positions in hero pixels. Map them to the photograph
  // only after object-fit and the phone/desktop crop are known.
  const light=hero.skyLight={sun:{},moon:{}}
  const depth=hero.skyDepth=skyDepth(hero,light)
  let radius=body.clientWidth/2,mid=body.offsetLeft+radius
  let arcHeight=body.clientHeight,horizon=body.offsetTop+arcHeight
  new ResizeObserver(([item])=>{
    arcHeight=item.contentRect.height
    radius=item.contentRect.width/2
    mid=body.offsetLeft+radius
    horizon=body.offsetTop+arcHeight
    sky(hero.sunlight.minute)
  }).observe(body)
  function place(node,x,y){
    const above=y*arcHeight
    const hidden=above < -64
    if(node.hidden!==hidden)node.hidden=hidden
    if(hidden)return
    node.style.left=(50+50*x).toFixed(4)+'%'
    node.style.top=(100-100*y).toFixed(4)+'%'
    // Clip only the solid disc. The last glow lingers above the ridge.
    node.style.setProperty('--above',Math.min(70,above).toFixed(1)+'px')
    node.style.opacity=String(Math.max(0,Math.min(1,1+above/64)))
    node.style.pointerEvents=above<0?'none':'auto'
    if(node===sun)node.style.setProperty('--low',Math.max(0,1-Math.max(0,y)*2.8).toFixed(3))
    else node.style.setProperty('--tilt',(-x*24).toFixed(2)+'deg')
  }
  function sky(minute){
    const {x,alt}=orbitAt(minute)
    const a=Math.min(1,Math.max(0,(alt+.22)/.38))
    const sunWeight=a*a*(3-2*a)
    light.day=sunWeight
    light.height=Math.abs(alt)
    light.direction=x*(2*sunWeight-1)
    light.sun.x=mid+radius*x
    light.sun.y=horizon-arcHeight*alt
    light.sun.intensity=sunWeight
    light.moon.x=mid-radius*x
    light.moon.y=horizon+arcHeight*alt
    light.moon.intensity=1-sunWeight
    place(sun,x,alt)
    place(moon,-x,-alt)
    light.orbitX=x
    light.horizon=horizon
    depth?.draw()
  }
  hero.sunlight.tick=m=>{
    sky(m)
    const label=time(m)
    body.setAttribute('aria-valuenow',String(m))
    body.setAttribute('aria-valuetext',label)
    readout.textContent=label
    readout.dateTime=label
  }
  hero.sunlight.tick(hero.sunlight.minute)
  function render(minute,force=false){
    if(!force && shown===minute)return
    shown=minute
    hero.sunlight.preview(minute%1440)
    // Keep hidden controls out of the animation loop.
    if(panel.hidden){
      point.style.transform='rotate('+(minute/4-180)+'deg)'
      return
    }
    slider.value=String(minute-240)
    slider.style.setProperty('--progress',(minute-240)/14.4+'%')
    slider.setAttribute('aria-valuetext',time(minute))
    const display=running?time(Math.round(minute/15)*15):time(minute)
    if(clock.textContent!==display)clock.dateTime=clock.textContent=display
  }
  function state(){
    for(const btn of presets){
      btn.setAttribute('aria-pressed',String(!running && shown%1440===Number(btn.dataset.minute)))
    }
    const label=running?'Pause':'Play'
    toggle.title=label
    toggle.setAttribute('aria-label',label)
    dial.dataset.mode=label.toLowerCase()
    orbit.title=running?'Pause and explore the time of day':'Explore the time of day'
    orbit.setAttribute('aria-label',orbit.title)
  }
  function frame(now){
    const elapsed=Math.max(0,(now-from)/1000)
    position=elapsed%cycleSeconds
    if(now-painted>=1000/25){
      render(cycleMinute(position))
      painted=now
    }
    sky(minuteAt(position))
    request=requestAnimationFrame(frame)
  }
  // Visibility suspends the clock without undoing a visitor's pause or choice.
  function sync(){
    const awake=running && visible && pageActive && !drag && !hold && !hover && !document.hidden && !root.classList.contains('nav-open')
    if(awake && !request){
      from=performance.now()-position*1000
      painted=-1000
      request=requestAnimationFrame(frame)
    }else if(!awake && request){
      cancelAnimationFrame(request)
      request=0
    }
  }
  function pause(){
    running=false
    sync()
    if(shown!==-1)clock.dateTime=clock.textContent=time(shown)
    state()
  }
  function play(){
    clearHold()
    running=true
    sync()
    state()
  }
  function scrub(minute){
    clearHold()
    pause()
    position=secondAt(minute)
    render(minute,true)
    state()
  }
  function local(){
    clearHold()
    pause()
    const m=localMinute()
    position=secondAt(m)
    if(automatic()){
      render(m,true)
      play()
    }else{
      hero.sunlight.live()
      shown=-1
      point.style.transform='rotate('+(m/4-180)+'deg)'
    }
  }
  function reset(focus){
    hero.classList.remove('exploring')
    panel.hidden=true
    orbit.hidden=false
    orbit.setAttribute('aria-expanded','false')
    local()
    if(focus)orbit.focus({preventScroll:true})
  }
  function openPanel(){
    hero.classList.add('exploring')
    orbit.setAttribute('aria-expanded','true')
    orbit.hidden=true
    panel.hidden=false
  }
  orbit.addEventListener('click',()=>{
    openPanel()
    scrub(shown===-1?localMinute():shown)
    toggle.focus({preventScroll:true})
  })
  toggle.addEventListener('click',()=>running?pause():play())
  close.addEventListener('click',()=>reset(true))
  slider.addEventListener('input',()=>scrub(Number(slider.value)+240))
  slider.addEventListener('pointerdown',pause)
  for(const btn of presets){
    btn.addEventListener('click',()=>scrub(onTimeline(Number(btn.dataset.minute))))
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden)reset(dial.contains(document.activeElement))
  })
  // Capture on the stable parent. A setting disc can disappear behind
  // the ridge without losing the finger that is still turning the clock.
  function bearing(e){
    const x=(e.clientX-drag.dx-drag.cx)/drag.rx
    const y=(drag.cy-e.clientY+drag.dy)/drag.ry
    return x*x+y*y<.0064?null:Math.atan2(x,y)
  }
  function clearHold(){
    clearTimeout(hold)
    clearTimeout(hover)
    hover=0
    hold=0
    delete body.dataset.adjusted
  }
  function linger(){
    clearHold()
    body.dataset.adjusted=''
    hold=setTimeout(()=>{clearHold();sync()},2600)
    sync()
  }
  function seek(m){
    position=secondAt(onTimeline(m))
    render(onTimeline(m),true)
    state()
  }
  // Give the pointer a brief moment to catch a moving target. The sun
  // continues past an unattended cursor even if it happens to cross it.
  for(const disc of [sun,moon]){
    disc.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse'||!running||drag||hold||hover)return
      hover=setTimeout(()=>{hover=0;sync()},850)
      sync()
    })
    disc.addEventListener('pointerleave',()=>{
      if(!hover)return
      clearTimeout(hover)
      hover=0
      sync()
    })
  }
  body.addEventListener('pointerdown',e=>{
    const disc=e.target.closest('.celestial')
    if(!disc||!e.isPrimary||e.button!==0||drag)return
    e.preventDefault()
    clearHold()
    const r=body.getBoundingClientRect(),b=disc.getBoundingClientRect()
    drag={id:e.pointerId,cx:r.left+r.width/2,cy:r.bottom,rx:r.width/2,ry:r.height,
      dx:e.clientX-b.left-b.width/2,dy:e.clientY-b.top-b.height/2,moon:disc===moon}
    body.setPointerCapture(e.pointerId)
    body.dataset.dragging=''
    sync()
    if(shown===-1)seek(hero.sunlight.minute)
  })
  function move(e){
    if(drag?.id!==e.pointerId)return
    const a=bearing(e)
    if(a===null)return
    seek(minuteFromBearing(a,drag.moon))
  }
  body.addEventListener('pointermove',move)
  function release(e){
    if(!drag||(e?.pointerId!==undefined&&drag.id!==e.pointerId))return
    if(e?.type==='pointerup')move(e)
    const id=drag.id
    drag=null
    if(body.hasPointerCapture(id))body.releasePointerCapture(id)
    delete body.dataset.dragging
    linger()
  }
  for(const event of ['pointercancel','pointerup','lostpointercapture'])body.addEventListener(event,release)
  window.addEventListener('blur',release)
  body.addEventListener('keydown',e=>{
    if(e.key===' '||e.key==='Enter'){
      e.preventDefault()
      clearHold()
      if(running)pause()
      else {if(shown===-1)seek(hero.sunlight.minute);play()}
      return
    }
    const step=e.shiftKey?60:15
    const now=hero.sunlight.minute
    const delta={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,Home:-now,End:1439-now}
    if(!Object.hasOwn(delta,e.key))return
    e.preventDefault()
    linger()
    seek((now+delta[e.key]+1440)%1440)
  })
  function save(){
    try{
      sessionStorage.setItem('wl.hillside',JSON.stringify({
        minute:shown===-1?localMinute():shown,position,running,open:!panel.hidden,
        landscape:hero.landscapeTime||0,walker:hero.walkerState
      }))
    }catch{}
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){release();save()}
    sync()
  })
  document.addEventListener('white-light:menu',sync)
  window.addEventListener('pagehide',()=>{pageActive=false;release();save();sync()})
  window.addEventListener('pageshow',()=>{
    pageActive=true
    sync()
  })
  document.addEventListener('white-light:motion',e=>{
    if(panel.hidden)local()
    else if(!e.detail)pause()
  })
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      visible=entries.at(-1).intersectionRatio>=.5
      sync()
    },{threshold:[0,.5]}).observe(hero)
  }
  dial.hidden=false
  if(resume){
    if(resume.open)openPanel()
    position=resumeAt(resume)
    running=resume.running&&automatic()
    render(resume.minute,true)
    state()
    sync()
  }else local()
}
if(typeof document!=='undefined')bindTimeDial(document.querySelector('.hero'))
