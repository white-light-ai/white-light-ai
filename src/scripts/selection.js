import {ribbons,contour,stretch} from './selection-shape.js'
// Keep the browser responsible for ranges and copying. The glass carries
// no text and never handles pointer events.
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const highContrast=matchMedia('(forced-colors:active)')
const overlay=document.createElement('div')
overlay.className='selected-light'
overlay.setAttribute('aria-hidden','true')
const root=document.documentElement
const supported=CSS.supports('clip-path','path("M0 0 L1 1 Z")')&&CSS.supports('mix-blend-mode','screen')
let scheduled=0,down=false,settle=false,touch=false,before=null
function lightText(color){
  const [r,g,b]=color.match(/[0-9.]+/g)?.map(Number)||[]
  return r*.21+g*.72+b*.07>154
}
function clear(){
  retract()
  pieces.length=0
  root.classList.remove('lit-selection')
  overlay.remove()
  overlay.replaceChildren()
}
function schedule(){
  if(!scheduled)scheduled=requestAnimationFrame(draw)
}
// A DOM range includes entire boxes for controls, images and intervening
// elements, even when the browser correctly excludes their text from copy.
// Measure just the selected runs, with a native fallback for large ranges.
function textRects(range){
  const root=range.commonAncestorContainer
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  const run=document.createRange()
  walker.currentNode=range.startContainer
  const rects=[]
  let visited=0
  for(let node=walker.currentNode;node;node=walker.nextNode()){
    if(++visited>200||rects.length>110)return []
    if(node.nodeType!==Node.TEXT_NODE)continue
    if(range.comparePoint(node,0)>0)break
    if(!range.intersectsNode(node)||!node.data.trim())continue
    const parent=node.parentElement
    if(!parent||parent.closest('script,style,.sr,[hidden]'))continue
    const style=getComputedStyle(parent)
    if(style.userSelect==='none'||style.webkitUserSelect==='none'||style.visibility!=='visible')continue
    run.selectNodeContents(node)
    if(node===range.startContainer)run.setStart(node,range.startOffset)
    if(node===range.endContainer)run.setEnd(node,range.endOffset)
    if(!run.collapsed){
      const night=lightText(style.color)
      const block=parent.closest('p,h1,h2,h3,dt,dd,blockquote,figcaption,li,section')
      for(const r of run.getClientRects()){
        if(r.width<.5||r.height<4||r.bottom<=0||r.top>=innerHeight)continue
        const trim=r.height>58?r.height*.09:0
        rects.push({left:r.left,right:r.right,top:r.top+trim,bottom:r.bottom-trim,night,block})
      }
    }
    if(node===range.endContainer)break
  }
  return rects
}
// Lend the actual glass bar and its cylindrical lens to the native range.
// No cloned text, independent caret, pointer capture or clipboard handler.
const pieces=[]
let glass,origin,tip,opened=0,previousFrame=0
export function bindSelection(pointer,bar,lens,scale,refresh){
  glass={pointer,bar,lens,scale,refresh}
}
const ns='http://www.w3.org/2000/svg'
const rim=document.createElementNS(ns,'svg')
rim.setAttribute('class','selection-rim')
rim.setAttribute('aria-hidden','true')
const spectrum=document.createElementNS(ns,'linearGradient')
spectrum.id='selection-spectrum'
spectrum.setAttribute('x2','100%')
spectrum.setAttribute('y2','25%')
for(const [index,tone] of ['#307de6','#13bdce','#6476ed','#a17aff','#fb78b5','#ee9670'].entries()){
  const stop=document.createElementNS(ns,'stop')
  stop.setAttribute('offset',index/5)
  stop.setAttribute('stop-color',tone)
  spectrum.append(stop)
}
rim.append(spectrum)
const strokes=[document.createElementNS(ns,'path'),document.createElementNS(ns,'path')]
rim.append(...strokes)

function unfold(){
  const {pointer,bar,lens}=glass
  for(const el of [bar,lens])for(const a of el.getAnimations?.()||[])a.cancel()
  pointer.classList.add('unfolded')
  overlay.append(lens,bar)
  bar.append(document.createElement('i'),rim)
}
function retract(release=false){
  if(!glass||glass.bar.parentNode!==overlay)return
  const {pointer,bar,lens}=glass
  const at=tip
  tip=null
  previousFrame=opened=0
  lens.hidden=false
  bar.replaceChildren()
  bar.className='text-glass'
  for(const el of [bar,lens])el.removeAttribute('style')
  pointer.insertBefore(lens,pointer.querySelector('i'))
  pointer.append(bar)
  pointer.classList.remove('unfolded')
  if(!pointer.isConnected)return
  // The pointer may already be motionless. Restore its live shape here.
  glass.refresh()
  if(release&&at&&pointer.dataset.over==='text'&&bar.animate){
    const p=pointer.getBoundingClientRect()
    const clamp=n=>Math.max(-10,Math.min(10,n*glass.scale()))
    const translate=clamp(at.x-p.left)+'px '+clamp(at.y-p.top)+'px'
    for(const el of [bar,lens])el.animate([
      {translate,scale:'.58 .85',opacity:.32},
      {translate:'0px 0px',scale:'1 1',opacity:1}
    ],{duration:165,easing:'cubic-bezier(.18,.75,.26,1)'})
  }
}
function piece(i){
  if(!pieces[i]){
    const ink=document.createElement('span')
    ink.append(document.createElement('i'))
    pieces[i]=ink
  }
  return pieces[i]
}

function draw(now){
  scheduled=0
  const selection=window.getSelection()
  const finish=settle
  settle=false
  if(!supported||touch||!selection||selection.isCollapsed||selection.rangeCount!==1||highContrast.matches||
      document.activeElement?.matches('input,textarea,[contenteditable=true]')||
      root.classList.contains('nav-open')){clear();return}
  const range=selection.getRangeAt(0)
  const rects=textRects(range)
  if(!rects.length||rects.length>110){clear();return}
  const groups=ribbons(rects)
  const backwards=selection.anchorNode===range.endContainer && selection.anchorOffset===range.endOffset
  const motion=!reduced.matches&&!root.classList.contains('still')
  const active=backwards?0:groups.length-1
  const growing=down&&origin&&glass?.pointer.isConnected&&glass.pointer.dataset.over==='text'
  if(!growing)retract(finish&&motion)
  if(!overlay.isConnected)document.body.append(overlay)
  if(growing&&glass.bar.parentNode!==overlay){
    unfold()
    opened=now
  }
  while(pieces.length>groups.length)pieces.pop().remove()
  for(const [i,group] of groups.entries()){
    const live=growing&&i===active
    const resting=piece(i)
    const ink=live?glass.bar:resting
    if(live)resting.remove()
    else if(!resting.isConnected)overlay.append(resting)
    const edge=backwards?group[0]:group.at(-1)
    let rows=group,padding
    if(live){
      const scale=glass.scale()
      const frame=stretch(group,backwards,origin,motion?tip:null,scale,motion?now-opened:1000,now-previousFrame)
      rows=frame.rows
      padding=frame.padding
      tip=frame.tip
      previousFrame=now
      if(motion&&frame.moving)schedule()
    }
    const box=contour(rows,padding)
    const end=backwards?rows[0]:rows.at(-1)
    const x=live?tip.x:backwards?end.left:end.right
    const y=(end.top+end.bottom)*.5
    ink.className=(edge.night?'night ':'')+(live?'text-glass drawing':down&&growing?'held':'')
    Object.assign(ink.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',
      clipPath:'path("'+box.path+'")'})
    ink.style.setProperty('--end-x',(x-box.left)+'px')
    ink.style.setProperty('--end-y',(y-box.top)+'px')
    if(live){
      const scale=glass.scale()
      const height=end.bottom-end.top+2*padding
      ink.style.setProperty('--edge-height',height+'px')
      ink.style.setProperty('--edge-width',Math.min(7/scale,box.width)+'px')
      for(const path of strokes)path.setAttribute('d',box.path)
      const lens=glass.lens
      lens.hidden=!glass.pointer.classList.contains('refracting')
      lens.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+1/scale+','+height/34+')'
    }
    const veil=ink.firstChild
    if((finish||down||!motion)&&veil.getAnimations)for(const a of veil.getAnimations())a.cancel()
    if(finish&&motion&&veil.animate){
      const direction=backwards?-1:1
      veil.animate([{transform:'translateX('+(-direction*105)+'%)'},{transform:'translateX('+(direction*105)+'%)'}],
        {duration:480,delay:Math.min(100,Math.abs(i-active)*22),easing:'cubic-bezier(.2,.55,.31,1)'})
    }
  }
  root.classList.add('lit-selection')
}

document.addEventListener('selectionchange',schedule)
document.addEventListener('pointerdown',e=>{
  touch=e.pointerType==='touch'
  down=e.button===0&&e.pointerType==='mouse'
  const s=window.getSelection()
  // The unselectable landscape normally keeps the last paragraph selected.
  // Treat an ordinary click there as a dismissal, including the still photo.
  if(down&&overlay.isConnected&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
     e.target.closest('.hero picture,.hero .light-play')){
    s?.removeAllRanges()
    clear()
  }
  before=down&&s&&!s.isCollapsed?[s.anchorNode,s.anchorOffset,s.focusNode,s.focusOffset]:null
  origin=down?{x:e.clientX,y:e.clientY}:null
  settle=false
},true)
document.addEventListener('pointerup',()=>{
  const s=window.getSelection()
  if(down&&s&&!s.isCollapsed){
    settle=!before||[s.anchorNode,s.anchorOffset,s.focusNode,s.focusOffset].some((v,i)=>v!==before[i])
  }
  if(down)schedule()
  down=false;origin=before=null
},true)
function stop(){
  down=settle=false
  before=origin=null
  retract()
  schedule()
}
document.addEventListener('pointercancel',stop,true)
document.addEventListener('pointerout',e=>{if(!e.relatedTarget&&down)stop()},true)
window.addEventListener('blur',stop)
document.addEventListener('keydown',()=>{touch=false},true)
for(const event of ['resize','scroll','pageshow'])window.addEventListener(event,()=>{
  if(overlay.isConnected||!window.getSelection()?.isCollapsed)schedule()
},{passive:true})
for(const event of ['white-light:menu','white-light:motion'])document.addEventListener(event,schedule)
for(const query of [highContrast,reduced])query.addEventListener('change',schedule)
window.addEventListener('pagehide',()=>{stop();cancelAnimationFrame(scheduled);scheduled=0;clear()})
