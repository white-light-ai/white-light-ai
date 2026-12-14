// Hand-drawn swallows in the same time domain as the grass and ribbons.
// Each one has a tiny transparent surface. The sky remains clickable.
(() => {
  const {sin,cos,PI,min,max,abs}=Math
  const mix=(a,b,t)=>a+(b-a)*t
  const ease=v=>{v=max(0,min(1,v));return v*v*(3-2*v)}
  const arch=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3
  // Small fork-tailed swallows. Separate the hand wing from the inner
  // wing so the primaries trail on the downstroke and tuck on recovery.
  const mantle=new Path2D('M-10 2Q-6 -5 -2 -5Q2 -6 4 -3L1 1Z')
  const coverts=new Path2D('M-10.8 2.8Q-4 -4.8 .5 -3.7Q3 -3.1 1 .3Q-.8 2.3 -10.8 2.8')
  const tail=new Path2D('M2 -1L-10 -1L-4 1L-12 3.6L2 2Z')
  const bill=new Path2D('M3.6 -.44L7.45 .4L3.77 .87Z')
  function bird(c,t,j,air,dir,pitch,peck,sky){
    const rest=1-air
    const theta=t*(28.4+j*.74)+j*2.77
    const flutter=ease(.44+.72*sin(t*2.43+j*1.85)+.2*sin(t*4.74+j))
    const pulse=flutter*cos(theta)
    const ruffle=rest*(max(0,sin(2.06*t+j*4))**18)
    const day=sky?.day??1
    const warm=day*(1-(sky?.height??1))
    const trim=warm>.52?'#ffe0a7':day>.4?'#f9f0db':'#cce1ff'
    const path=(shape,color)=>{c.fillStyle=color;c.fill(shape)}
    const ellipse=(x,y,rx,ry,angle,color)=>{
      c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*PI);c.fillStyle=color;c.fill()
    }
    const line=(x,y,b,d,width,color)=>{
      c.strokeStyle=color;c.lineWidth=width
      c.beginPath();c.moveTo(x,y);c.lineTo(b,d);c.stroke()
    }
    c.setTransform(2,0,0,2,60,60);c.clearRect(-30,-30,60,60)
    c.scale(dir,1)
    if(rest>.48){
      line(-1,-3,-.8,-.3,.74,'#a58976')
      line(1.5,-3,2.4,-.3,.76,'#e9be88')
      line(-1.1,-.35,.7,0,.56,'#dec5a2')
      line(2,-.36,3.6,0,.56,'#dec5a2')
    }
    c.translate(0,-7.7+air*(2.5+.54*pulse)+rest*(.18*sin(3.6*t+j)+peck*.55))
    c.rotate(pitch*air-.16*rest+.12*peck)
    c.scale(1,.99-.34*air+.065*ruffle)
    const wing=side=>{
      const power=air*(.22+.82*pulse)
      const bank=sin(2.32*t+j*.82)
      const bend=air*flutter*sin(theta-.88)
      const elbowX=-1+side*2.4*air
      const elbowY=-2-7*power+side*3.3*air
      const tipX=-5-air*(10.5-3.1*power+2.2*bend)+side*3.2*air
      const tipY=elbowY-9*power+5.1*bend+side*air*(5+4.5*bank)
      c.beginPath();c.moveTo(2,-2)
      c.quadraticCurveTo(elbowX,elbowY-3,tipX,tipY)
      c.quadraticCurveTo(tipX*.61,tipY*.75,-6,elbowY*.23+1)
      c.lineTo(-2,2);c.closePath()
      const feather=c.createLinearGradient(2,-2,tipX,tipY)
      feather.addColorStop(0,side<0?'#566983':'#abc1d1')
      feather.addColorStop(.43,side<0?'#8fa5b8':trim);feather.addColorStop(1,'#385476')
      c.fillStyle=feather;c.fill()
      c.lineWidth=.48;c.strokeStyle=side<0?'#839cbb':trim;c.stroke()
    }
    if(air>.08)wing(-1)
    c.save()
    c.translate(-5,1);c.rotate(-.11*rest+.19*ruffle+.15*sin(3.7*t+j)*air)
    path(tail,'#1b344e')
    line(0,1,-11,3.6,.75,'#849db4')
    c.restore()
    const chest=c.createLinearGradient(0,-4,1,5.8)
    chest.addColorStop(0,'#8b938c');chest.addColorStop(.55,trim);chest.addColorStop(1,'#f5e9d4')
    ellipse(-.2,.13,7.9+ruffle*.42,5.88+ruffle*.33,.15,chest)
    path(mantle,'#162c43')
    c.save();c.rotate(.16*ruffle)
    path(coverts,'#294664')
    line(-9.3,2.45,-2.3,-1.3,.7,'#7792ac')
    line(-7.8,2.6,-1.1,.34,.56,'#a8bece')
    c.restore()
    if(air>.08)wing(1)
    // Irregular glances, a small blink and a rusty throat patch.
    c.save();c.translate(4+1.45*air,-3.4+1.9*air+.85*peck)
    c.rotate(.38*peck+.17*sin(2.72*t+j)*rest-.16*ruffle)
    ellipse(0,.2,4.55,4.27,0,'#1a3147')
    ellipse(1.85,2.14,2.8,1.85,-.43,'#c57044')
    ellipse(2.6,1.35,2.15,1.34,-.45,'#f4b16c')
    ellipse(.12,-2.55,2.95,1.25,-.12,'#39516b')
    path(bill,'#d7b077')
    const blink=1-.94*max(0,cos(1.86*t+j*3.52))**365
    ellipse(2.27,-.76,1.14,1.17*blink,0,'#050d17')
    if(blink>.6)ellipse(2.57,-1.15,.43,.44,0,'#fff8ee')
    c.restore()
  }
  window.WhiteLightFlock=(hero,signal)=>{
    const header=hero.querySelector('header'),logo=header.querySelector('.name svg')
    const perches=['.name','.join-link','.idea-link','a[href="/about"]','a[href="/journal"]','.github']
      .map(sel=>header.querySelector(sel))
    const spots=new Map()
    let w=1,h=1,t=0,dirty=true
    const flock=[0,1,2,3,4].map(i=>{
      const el=document.createElement('canvas')
      el.width=el.height=120
      el.className='swallow';el.setAttribute('aria-hidden','true')
      const far=i>=3
      const sprite=far?document.createElement('canvas'):el
      if(far){
        sprite.width=sprite.height=120
        const host=hero.querySelector('picture')
        host.insertBefore(el,host.querySelector('.cirrus,.caustics'))
      }else hero.append(el)
      el.dataset.flight=far?'far':'near'
      return {el,c:sprite.getContext('2d'),out:far?el.getContext('2d'):null,i,home:null,last:null,flee:null}
    }).filter(b=>b.c)
    const bounds=()=>{
      const box=hero.getBoundingClientRect()
      w=box.width;h=box.height;spots.clear()
      for(const [i,a] of perches.entries()){
        const node=i?a:logo,r=node.getBoundingClientRect()
        if(!r.width||!r.height||getComputedStyle(a).visibility==='hidden')continue
        const fs=parseFloat(getComputedStyle(a).fontSize)
        const x=r.left-box.left+(i===0?.58:i===2?.46:.5)*r.width
        const y=r.top-box.top+(i===0?.07*r.height:i===5?(r.height-r.width*.55)/2:r.height/2-fs*.39-1)
        spots.set(i,{x,y})
      }
      dirty=false
    }
    const invalidate=()=>{dirty=true}
    const size=new ResizeObserver(invalidate)
    size.observe(header);size.observe(logo)
    document.fonts.ready.then(invalidate)
    const leave=i=>{
      for(const b of flock){
        if(b.home!==i||!b.last||b.flee)continue
        b.flee={t,x:b.last.x,y:b.last.y,home:i}
        if(i===0)logo.animate?.([{transform:'rotate(0deg)'},{transform:'rotate(-8deg) scale(.94)',offset:.22},
          {transform:'rotate(3deg)',offset:.52},{transform:'none'}],{duration:720,easing:'ease-out'})
      }
    }
    for(const [i,a] of perches.entries()){
      for(const e of ['pointerenter','focus'])a.addEventListener(e,()=>leave(i),{passive:true,signal})
    }
    signal.addEventListener('abort',()=>{size.disconnect();for(const b of flock)b.el.remove()},{once:true})
    // A short departure arc, enough room to glide, then a flared landing.
    // The first bird hops between blades of the fan before taking flight.
    function path(i){
      const fan=spots.get(0),right=spots.get(1)
      const a=i?spots.get(3)||spots.get(2):fan
      const b=i?right:spots.get(4)||spots.get(2)
      if(!a||!b)return
      const start=i? (spots.has(3)?3:2):0,end=i?1:(spots.has(4)?4:2)
      const duration=i?25:31
      const p=(t+(i?14:0))%duration
      const hold=i?4.2:6.4,flight=i?6.2:7.7
      const returnAt=i?17.6:22.7
      if(p<hold||p>=hold+flight&&p<returnAt){
        const first=p<hold,home=first?start:end
        const {x,y}=first?a:b
        const age=first?p:p-hold-flight
        const hop=home===0?ease((age-1.2)/.32)-ease((age-3.7)/.36):0
        const peck=max(0,sin(age*1.84+i*2.21))**24
        return {x:x-hop*(w<=680?6:9),y:y-sin(hop*PI)*6,air:.05*sin(hop*PI),dir:first?1:-1,home,peck}
      }
      const outgoing=p<returnAt
      const u=outgoing?(p-hold)/flight:(p-returnAt)/(duration-returnAt)
      const from=outgoing?a:b,to=outgoing?b:a,dir=outgoing?1:-1
      const f=ease(u),drop=min(236,h*(i?.23:.28))
      const span=min(w,abs(to.x-from.x)*1.45)
      const x=arch(from.x,from.x+dir*span*.24,to.x-dir*span*.32,to.x,f)
      const archHeight=sin(PI*f)
      const y=mix(from.y,to.y,f)+drop*archHeight**1.4*(.82+.23*sin(f*PI*3+i))-min(25,from.y*.53)*sin(PI*min(1,min(u,1-u)*3.5))**2
      return {x,y,air:ease(u*13)*ease((1-u)*12),dir,pitch:.32*sin(2*PI*u),home:u>.94?(outgoing?end:start):null}
    }
    function fly(b,sky){
      const i=b.i
      let v
      if(i<2)v=path(i)
      else{
        // The outer pair slip behind the glass. The closer bird cuts in
        // front of it on a slightly quicker, higher line.
        const j=i-2
        const u=((t+5.55+j*1.33)%29)/(j?19.8+j*.77:17.8)
        if(u>1){b.el.hidden=true;return}
        const phone=w/h<=.8
        const dip=sin(PI*min(1,(u+.17-j*.025)/.932))**2
        const high=phone?.22:.159
        const low=phone?[.406,.456,.414][j]:[.342,.407,.357][j]
        const altitude=mix(high,low,dip)+.019*sin(.96*t+j*2.25)+.014*sin(t*.57+j)
        v={x:w*(1.11-1.23*u),y:h*altitude,
          air:1,dir:-1,pitch:.16*sin(1.6*t+j)}
      }
      if(!v){b.el.hidden=true;return}
      if(b.flee){
        const age=t-b.flee.t,p=age/4.75
        if(p>=1)b.flee=null
        else{
          const {x,y}=b.flee,dir=x>w*.5?-1:1
          const f=ease(p)
          v={x:mix(x,v.x,f)+dir*min(340,w*.31)*sin(PI*p),
            y:mix(y,v.y,f)+min(138,h*.17)*sin(PI*p)**2-19*sin(PI*min(1,p*4)),
            dir:p<.52?dir:v.dir,air:max(v.air,ease(p*19)*ease((1-p)*14)),pitch:.24*sin(PI*2*p)}
        }
      }
      const scale=(w<=680?.84:1)*(i<2?1.14-.12*v.air:[.88,.71,.62][i-2])
      if(i>=2){
        const fade=String(1-ease((sky?.overcast||0)*1.6))
        if(b.out)b.el.style.setProperty('--clarity',fade)
        else b.el.style.opacity=fade
      }
      b.el.hidden=false
      b.el.style.transform='translate3d('+(v.x-30).toFixed(2)+'px,'+(v.y-30).toFixed(2)+'px,0) scale('+scale+')'
      b.home=v.home;b.last=v
      bird(b.c,t,i,v.air,v.dir,v.pitch||0,v.peck||0,sky)
      if(b.out){
        if(hero.skyDepth)hero.skyDepth.project(b.out,b.c.canvas,v.x,v.y,60*scale,true)
        else{b.out.clearRect(0,0,120,120);b.out.drawImage(b.c.canvas,0,0)}
      }
    }
    return {layout:invalidate,draw(time,sky){
      t=time
      if(dirty)bounds()
      for(const b of flock)fly(b,sky)
    }}
  }
})()
