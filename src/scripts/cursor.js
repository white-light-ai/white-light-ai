import {installGlass} from './glass.js'
import {bindSelection} from './selection.js'
import {overText} from './text-hit.js'
import {readViewport} from './cursor-zoom.js'
// The point always marks the exact hit position. Only the outer glass floats.
const root = document.documentElement
const media = matchMedia('screen and (any-hover:hover) and (any-pointer:fine) and (forced-colors:none)')
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const pointer=document.createElement('span')
pointer.className='light-cursor'
pointer.setAttribute('aria-hidden','true')
const halo=document.createElement('i')
const caret=document.createElement('span')
caret.className='text-glass'
const globe=document.createElement('span')
globe.className='globe-optics'
const cylinder=document.createElement('b')
cylinder.className='bar-optics'
pointer.append(globe,cylinder,halo,caret)
let installed=false,selecting=false
function optics(){
  if(installed||!media.matches)return
  installed=true
  installGlass(pointer).catch(()=>{}) // Standard glass and glints remain if maps are unsupported.
}
optics()
media.addEventListener('change',optics)
const restingDiameter=28
let x=0,y=0,tx=0,ty=0,diameter=restingDiameter,goal=restingDiameter,spin=0,angle=0
let shape=0,velocity=0,target=0,hot=0,action=0
let active=false,pressed=false,frame=0,last=0,checkTarget=false
let viewport=readViewport()
bindSelection(pointer,caret,cylinder,()=>viewport.scale,render)
function place(){
  // Translate in document CSS pixels first. Only scale the drawing, around
  // the exact hot spot, including its pseudo-elements and optical layers.
  pointer.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+1/viewport.scale+')'
}
function rescale(){
  const before=viewport
  viewport=readViewport(before)
  if(!active)return
  if(before.scale!==viewport.scale||before.left!==viewport.left||before.top!==viewport.top){
    // Ctrl +/- and trackpad zoom can move the viewport under a still mouse.
    tx=x=viewport.left+(tx-before.left)*before.scale/viewport.scale
    ty=y=viewport.top+(ty-before.top)*before.scale/viewport.scale
    place()
  }
  checkTarget=true
  queue()
}
const still=()=>reduced.matches||root.classList.contains('still')
function clear(){
  cancelAnimationFrame(frame)
  frame=last=0
  active=pressed=checkTarget=selecting=false
  root.classList.remove('circle-active')
  pointer.remove()
}
function aim(node){
  if(pressed)node=document.querySelector('.sky-clock[data-dragging]')||node
  if(!node||!node.closest)return
  const control=node.closest('a[href],summary,button,[role=button],[role=slider],label,select,input[type=range],input[type=checkbox]')
  const role=selecting?'text':
    node.closest('.light-play')?'art':
    control?control.matches(':disabled,[aria-disabled=true]')?'rest':'action':
    overText(node,tx,ty)?'text':'rest'
  action=role==='action'?1:0
  if(action){
    const icon=control.matches('a')?'link':control.matches('input[type=range]')?'slide':'press'
    if(pointer.dataset.icon!==icon)pointer.dataset.icon=icon
  }
  if(pointer.dataset.over!==role)pointer.dataset.over=role
  target=role==='text'?1:0
  goal=role==='action'?34:role==='art'?32:restingDiameter
}
// A critically damped spring keeps its velocity if the pointer turns back
// halfway through the change. Integrate in milliseconds at any refresh rate.
function morph(dt,instant){
  if(shape===target&&!velocity)return
  const rate=.023
  const delta=shape-target
  const speed=velocity+rate*delta
  const decay=Math.exp(-rate*dt)
  shape=target+(delta+speed*dt)*decay
  velocity=(velocity-rate*speed*dt)*decay
  if(instant||Math.abs(shape-target)<.002){
    shape=target
    velocity=0
  }
}
function render(){
  // Both refraction maps keep their original sampling sizes. Scale them
  // into the same silhouette so the optical change never swaps the outline.
  const width=diameter+(7-diameter)*shape
  const height=diameter+(34-diameter)*shape
  const drift=selecting?0:viewport.scale*(1-shape)**2
  const dx=((x-tx)*drift).toFixed(2),dy=((y-ty)*drift).toFixed(2)
  const offset='translate3d('+dx+'px,'+dy+'px,0) '
  const blend=Math.max(0,Math.min(1,(shape-.36)/.56))
  const mix=blend*blend*(3-2*blend)
  pointer.style.setProperty('--hot',hot.toFixed(4))
  pointer.style.setProperty('--shape',shape.toFixed(4))
  pointer.style.setProperty('--mix',mix.toFixed(4))
  pointer.style.setProperty('--curve',(50*width/height).toFixed(3)+'%')
  if(mix<1){
    globe.style.transform=halo.style.transform=offset+'scale('+width/48+','+height/48+')'
    halo.style.setProperty('--spin',angle.toFixed(1)+'deg')
  }
  if(mix>0&&caret.parentNode===pointer)cylinder.style.transform=caret.style.transform=offset+'scale('+width/7+','+height/34+')'
}
function queue(){
  if(!frame&&active)frame=requestAnimationFrame(tick)
}
function tick(now){
  frame=0
  if(checkTarget){checkTarget=false;aim(document.elementFromPoint(tx,ty))}
  const dt=last?Math.min(64,now-last):16.67
  last=now
  const instant=still()
  morph(dt,instant)
  hot+=(action-hot)*(instant?1:1-Math.exp(-dt/44))
  if(Math.abs(action-hot)<.004)hot=action
  const size=pressed&&action&&!instant?goal*.92:goal
  diameter+=(size-diameter)*(instant?1:1-Math.exp(-dt/(pressed?27:58)))
  const distance=Math.hypot(tx-x,ty-y)*viewport.scale
  const follow=instant?1:Math.max(1-Math.exp(-dt/42),1-Math.min(9,diameter*.22)/Math.max(1,distance))
  x+=(tx-x)*follow
  y+=(ty-y)*follow
  angle+=(spin-angle)*(instant?1:1-Math.exp(-dt/110))
  if(shape===target&&hot===action&&distance+Math.abs(size-diameter)+Math.abs(angle-spin)<.12){
    x=tx;y=ty;diameter=size;angle=spin;last=0
  }else queue()
  render()
}
function move(e){
  if(e.pointerType!=='mouse'||!media.matches){
    if(active)clear()
    return
  }
  if(active&&!still())spin+=Math.min(8,Math.hypot(e.clientX-tx,e.clientY-ty)*viewport.scale*.38)
  tx=e.clientX;ty=e.clientY
  if(!(e.buttons&1))selecting=false
  // Coalesce high-frequency input before measuring characters. Presses
  // need an immediate answer so text drags keep their insertion point.
  if(active&&e.type==='pointermove')checkTarget=true
  else {checkTarget=false;aim(e.target)}
  if(e.type==='pointerdown' && e.button===0)selecting=pointer.dataset.over==='text'
  pressed=!!(e.buttons&1)
  place()
  if(!active){
    active=true
    x=tx;y=ty;diameter=goal
    shape=target;velocity=0;hot=action
    document.body.append(pointer)
    render()
    root.classList.add('circle-active')
  }
  queue()
}
const options={passive:true,capture:true}
for(const event of ['pointerover','pointermove','pointerdown','pointerup'])document.addEventListener(event,move,options)
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)clear()},options)
for(const event of ['input','focusin','focusout','white-light:motion']){
  document.addEventListener(event,()=>{if(active){checkTarget=true;queue()}},options)
}
window.addEventListener('scroll',()=>{if(active){checkTarget=true;queue()}},options)
for(const event of ['resize','pageshow'])window.addEventListener(event,rescale,{passive:true})
for(const event of ['resize','scroll'])window.visualViewport?.addEventListener(event,rescale,{passive:true})
for(const event of ['blur','pagehide','pointercancel'])window.addEventListener(event,clear)
document.addEventListener('visibilitychange',clear)
media.addEventListener('change',clear)
