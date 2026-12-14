// The still photograph already contains the bevels and the luminous veil.
// Remove the same highlights from the light arriving behind them so they
// stay registered when a wing or a crescent is only partway across a pane.
const clamp=x=>Math.max(0,Math.min(1,x))
const tint=['#478bff','#41f3ff','#fff276','#ffa333','#ff4564','#ec5096']
const shift=[-1.55,-.74,.62,1.61,2.92,1.26]
function surface(n,h=n){
  const canvas=document.createElement('canvas')
  canvas.width=n;canvas.height=h
  return canvas.getContext('2d')
}
function highlights(img){
  const c=surface(img.naturalWidth,img.naturalHeight)
  if(!c)return
  const {width:w,height:h}=c.canvas
  c.drawImage(img,0,0,w,h)
  const pixels=c.getImageData(0,0,w,h),a=pixels.data
  for(let j=0;j<a.length;j+=4){
    const r=a[j],g=a[j+1],b=a[j+2]
    const low=Math.min(r,g,b),mid=r+g+b-low-Math.max(r,g,b)
    const p=clamp((low*.78+mid*.22-102)/143)
    a[j+3]=Math.round(221*p*p*(3-2*p))
  }
  c.putImageData(pixels,0,0)
  return c.canvas
}

export function facetDistance(corners){
  const edges=corners.map(([x,y],i)=>{
    const [x1,y1]=corners[(i+1)%corners.length]
    const len=Math.hypot(y1-y,x1-x)
    return {x,y,nx:(y-y1)/len,ny:(x1-x)/len}
  })
  // A positive distance means the point is inside every half-plane.
  return (x,y)=>{
    let d=Infinity
    for(const e of edges)d=Math.min(d,(x-e.x)*e.nx+(y-e.y)*e.ny)
    return d
  }
}

export function skyDepth(hero,light){
  if(!window.WhiteLightPanels||!window.WhiteLightWeather?.faces||!window.Path2D)return
  const host=hero.querySelector('picture'),img=host.querySelector('img')
  const clock=hero.querySelector('.sky-clock')
  const portrait=matchMedia('(max-aspect-ratio:4/5)')
  const short=matchMedia('(max-height:480px) and (orientation:landscape)')
  const side=96,source=surface(side*2),sun=surface(side*2),moon=surface(side*2)
  if(!source||!sun||!moon)return
  const crescent=new Path2D(clock.querySelector('.crescent path').getAttribute('d'))
  const lights=[sun,moon].map((c,lunar)=>{
    const name=lunar?'moon':'sun',node=clock.querySelector('.'+name)
    const el=c.canvas
    el.hidden=true
    el.className='sky-body '+name+'-light'
    el.setAttribute('aria-hidden','true')
    host.insertBefore(el,host.querySelector('.swallow,.cirrus,.caustics'))
    return {c,el,node,lamp:light[name],lunar,size:1}
  })
  let scene,panes,mask,url,dx=0,dy=0,scale=1,diameter,orbitHeight
  function layout(){
    const phone=portrait.matches
    const next=window.WhiteLightPanels(phone)
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    const [xp,yp]=getComputedStyle(img).objectPosition.split(' ').map(parseFloat)
    scale=Math.max(w/next.w,h/next.h)
    dx=(w-next.w*scale)*xp/100;dy=(h-next.h*scale)*yp/100
    diameter=parseFloat(getComputedStyle(lights[0].node).width)*(short.matches?.72:phone?.82:1)
    orbitHeight=clock.clientHeight
    if(scene!==next){
      scene=next
      panes=window.WhiteLightWeather.faces(scene,phone).map(({corners},i)=>{
        const path=new Path2D()
        for(const [x,y] of corners)path.lineTo(x,y)
        path.closePath()
        return {path,distance:facetDistance(corners),i}
      })
    }
    if(url!==img.currentSrc&&img.complete&&img.naturalWidth){
      url=img.currentSrc
      mask=highlights(img)
    }
    draw()
  }

  // The same projection is used for discs and distant swallows. The
  // footprint is a small square around the subject, never the full screen.
  function project(c,original,x,y,size,bird=false,enlarge=1){
    if(!scene)return 0
    const u=(x-dx)/scale,v=(y-dy)/scale
    const span=size/scale,half=span/2,k=c.canvas.width/span
    const radius=bird?span*.36:diameter*enlarge*.40/scale
    let covered=0
    c.save()
    c.setTransform(k,0,0,k,(half-u)*k,(half-v)*k)
    c.clearRect(u-half-1,v-half-1,span+2,span+2)
    c.drawImage(original,u-half,v-half,span,span)
    for(const {path,distance,i} of panes){
      const d=distance(u,v)
      if(d < -radius*1.5)continue
      const p=clamp(.5+.5*d/radius)
      covered+=p*p*(3-2*p)
      c.save()
      c.clip(path)
      c.clearRect(u-half-1,v-half-1,span+2,span+2)
      // A small lateral step in the transmitted image at each bevel.
      // Its size follows the subject instead of the browser's zoom.
      const off=shift[i]*radius*.053
      c.globalAlpha=bird?.67:.86
      c.drawImage(original,u-half+off,v-half+.36*off,span,span)
      c.globalCompositeOperation='source-atop'
      if(bird){
        c.fillStyle=tint[i]
        c.globalAlpha=.32
      }else{
        // The centre stays luminous, while the limb takes on the
        // stronger colour of the glass. The crescent retains its cutout.
        const tinting=c.createRadialGradient(u+off,v,0,u+off,v,radius)
        tinting.addColorStop(0,tint[i]+'1f')
        tinting.addColorStop(.74,tint[i]+'44')
        tinting.addColorStop(1,tint[i]+'65')
        c.fillStyle=tinting
        c.globalAlpha=1
      }
      c.fillRect(u-half,v-half,span,span)
      // Leave the original illuminated glass edge continuous.
      c.globalCompositeOperation='destination-out'
      c.globalAlpha=.96
      c.lineWidth=scene.w<600?1.38:2.3
      c.stroke(path)
      c.restore()
    }
    if(mask){
      c.globalCompositeOperation='destination-out'
      c.globalAlpha=bird?1:.87
      const sx=mask.width/scene.w,sy=mask.height/scene.h
      c.drawImage(mask,(u-half)*sx,(v-half)*sy,span*sx,span*sy,u-half,v-half,span,span)
    }
    c.restore()
    return Math.min(1,covered)
  }

  function draw(){
    if(!scene||!Number.isFinite(light.sun.x))return
    for(const {c,el,node,lamp,lunar,size} of lights){
      if(el.hidden!==node.hidden)el.hidden=node.hidden
      if(node.hidden)continue
      const {x,y}=lamp
      const above=light.horizon-y
      const low=Math.max(0,1-Math.max(0,above/orbitHeight)*2.8)
      const zoom=diameter*size/64
      source.setTransform(2,0,0,2,side,side)
      source.clearRect(-side/2,-side/2,side,side)
      source.save()
      source.scale(zoom,zoom)
      if(lunar){
        source.rotate(light.orbitX*24*Math.PI/180)
        source.translate(-32,-32)
        source.fillStyle='#fffef2'
        source.fill(crescent)
      }else{
        source.scale(1,1-.10*low)
        const gradient=source.createRadialGradient(-4.16,-6.76,0,-4.16,-6.76,32.24)
        gradient.addColorStop(0,'#fff');gradient.addColorStop(.77,'#fffde4')
        gradient.addColorStop(.96,'#ffe69b');gradient.addColorStop(1,'#ffce79')
        source.fillStyle=gradient
        source.beginPath();source.arc(0,0,26,0,2*Math.PI);source.fill()
        if(low){source.strokeStyle='rgba(255,157,64,'+low+')';source.lineWidth=1.5;source.stroke()}
      }
      source.restore()
      if(above<side/2){
        const fade=source.createLinearGradient(0,above-2,0,above+2)
        fade.addColorStop(0,'#000');fade.addColorStop(1,'transparent')
        source.globalCompositeOperation='destination-in'
        source.fillStyle=fade;source.fillRect(-side/2,-side/2,side,side)
        source.globalCompositeOperation='source-over'
      }
      const overlap=project(c,source.canvas,x,y,side,false,size)
      el.style.transform='translate3d('+(x-side/2).toFixed(2)+'px,'+(y-side/2).toFixed(2)+'px,0)'
      el.style.setProperty('--clarity',String(clamp(1+above/64)*(lamp.transmission??1)))
      node.style.setProperty('--corona',(1-.49*overlap).toFixed(3))
    }
    if(!hero.classList.contains('layered-sky'))hero.classList.add('layered-sky')
  }
  // Enlarge the source on hover, keeping the bevel and the projected
  // position of the artwork fixed during the transition.
  for(const body of lights){
    let frame=0
    function emphasis(){
      cancelAnimationFrame(frame)
      const from=body.size,start=performance.now()
      const to=body.node.matches(':hover')||clock.matches(':focus-visible')?1.1:1
      const kinetic=document.documentElement.classList.contains('kinetic')
      const update=now=>{
        const p=kinetic?clamp((now-start)/290):1
        body.size=to+(from-to)*(1-p)**3
        draw()
        if(p<1)frame=requestAnimationFrame(update)
      }
      if(from!==to)update(start)
    }
    for(const event of ['pointerenter','pointerleave'])body.node.addEventListener(event,emphasis)
    for(const event of ['focus','blur'])clock.addEventListener(event,emphasis)
  }
  const observer=new ResizeObserver(layout)
  observer.observe(host);observer.observe(clock)
  portrait.addEventListener('change',layout)
  short.addEventListener('change',layout)
  img.addEventListener('load',layout)
  layout()
  return {draw,project}
}
