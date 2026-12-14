// The weather shares the landscape's time, crop and pause/resume lifecycle.
;(()=>{
  const {min,max,sin,floor,round,PI}=Math
  const clamp=x=>min(1,max(0,x))
  const mix=(a,b,t)=>a+(b-a)*t
  function ramp(x,a,b){
    const v=clamp((x-a)/(b-a))
    return v*v*(3-2*v)
  }
  function forecast(time){
    // Each shower has a clear lead-in, a short squall, then a long dry spell.
    const t=time%357, start=t<106?0:t<249?106:249
    const age=t-start, strength=start===106?.68:start?.87:1
    return {age,cover:strength*ramp(age,10,24)*(1-ramp(age,34,49)),
      rain:strength*ramp(age,19,25)*(1-ramp(age,31,38)),
      wet:strength*ramp(age,19,28)*(1-ramp(age,36,68))}
  }
  function rng(seed){
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  }
  function surface(w,h){
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    return el.getContext('2d')
  }
  // Tileable high cirrus. Stretch each octave in the direction of the
  // wind, then warp the fine filaments with the large air currents.
  let vapour
  function cirrus(){
    if(vapour)return vapour
    const w=640,h=156,c=surface(w*3,h),a=c.createImageData(w,h)
    const next=rng(937),grid=Float32Array.from({length:65536},next)
    const sample=(x,y)=>grid[(y&255)*256+(x&255)]
    function noise(x,y,n){
      x*=n
      const i=floor(x),j=floor(y)
      let u=x-i,v=y-j
      u=u*u*(3-2*u);v=v*v*(3-2*v)
      return mix(mix(sample(i%n,j),sample((i+1)%n,j),u),
        mix(sample(i%n,j+1),sample((i+1)%n,j+1),u),v)
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=i/w,v=j/h
      const x=u+v*.18+2, y=v+.29*noise(u,v*2,4)+.068*noise(x,v*6,8)
      let d=0
      for(let n=4,q=.54;n<=128;n*=2,q*=.55)d+=q*noise(x,y*n*1.22,n)
      const k=4*(j*w+i)
      a.data[k]=a.data[k+1]=a.data[k+2]=255
      a.data[k+3]=round(253*ramp(v,0,.3)*(1-ramp(v,.58,1))*ramp(d,.46,.93)**1.45)
    }
    // Render through one moving source rectangle. Adjacent translucent
    // draws would leave a thin seam at fractional CSS pixels on phones.
    for(let i=0;i<3;i++)c.putImageData(a,i*w,0)
    return vapour=c.canvas
  }
  function drift(c,t,sky,cover,phone){
    const {width:w,height:h}=c.canvas
    c.clearRect(0,0,w,h)
    const tile=cirrus()
    function sweep(speed,offset,y,width,height,alpha){
      const span=tile.width/3, start=(1-(offset+t*speed)%1)*span
      c.globalAlpha=alpha
      c.drawImage(tile,start,0,span/width,tile.height,0,y*h,w,height*h)
    }
    const daylight=sky.day, gilded=daylight*(1-ramp(sky.height,.06,.68))
    const strength=(.155+.083*daylight+.165*cover)*(phone?.81:1)
    sweep(.0019,.46,-.04,phone?1.84:1.07,.58,strength)
    sweep(.0037,.84,.13,phone?1.48:.83,.83,strength*.65)
    if(cover>0)sweep(.0052,.2,-.28,phone?1.89:1.22,1.38,cover*(phone?.31:.42))
    c.globalCompositeOperation='source-in'
    c.globalAlpha=1
    const colour=c.createLinearGradient(0,0,0,h)
    colour.addColorStop(0,'rgb('+round(150+87*daylight)+',202,248)')
    colour.addColorStop(.6,'rgb('+round(161+94*daylight)+','+round(214+38*daylight-59*gilded)+','+round(255-131*gilded)+')')
    colour.addColorStop(1,'#8099ba')
    c.fillStyle=colour;c.fillRect(0,0,w,h)
    c.globalCompositeOperation='source-over'
  }
  // One atlas of tiny, inverted views through water. Refract the actual
  // landscape under each region, bending most strongly near the contact line.
  // Do the pixel work once, never read the page or the canvas during a frame.
  function lenses(img,scene,left,top){
    const {w,h,origin:[,base]}=scene
    const sample=surface(w,h)
    sample.drawImage(img,0,0,w,h)
    const tex=sample.getImageData(0,0,w,h).data
    const n=20,cols=22,rows=10
    const a=surface(n*cols,n*rows), out=a.createImageData(n*cols,n*rows)
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const x=mix(left,w,(i+.5)/cols),y=mix(top,base,(j+.5)/rows)
      for(let b=0;b<n;b++)for(let s=0;s<n;s++){
        const u=(s+.5)*2/n-1,v=(b+.5)*2/n-1,r=u*u+v*v
        if(r>=1)continue
        const bend=(.009+.019*r)*w
        const sx=round(min(w-1,max(0,x-u*bend))), sy=round(max(0,min(h-1,y-v*bend)))
        const k=4*(sx+sy*w), pos=4*((j*n+b)*n*cols+i*n+s)
        const glint=Math.exp(-21*((u+.29)**2+(v+.56)**2))
        const ring=ramp(r,.58,.98),lower=ramp(v,.17,.82)
        for(let channel=0;channel<3;channel++){
          out.data[pos+channel]=tex[k+channel]*(.73+.43*lower-.36*ring)+
            145*glint+lower*(18+73*ring)+6
        }
        out.data[pos+3]=min(229,103+93*r+97*glint)*clamp((1-r)*9)
      }
    }
    a.putImageData(out,0,0)
    return {canvas:a.canvas,n,cols,rows}
  }
  // Each visible face starts at the previous pane's edge, at the point
  // where that pane hides the upper left corner. Positions are measured on
  // the two separate photographic compositions, before object-fit.
  function faces(scene,phone){
    let previous=phone?[0,383,286,221,508]:[0,221,630,502,446]
    return scene.facets.map(f=>{
      const [,ty,tx,bx,by,join]=f
      const [,py,px,lx,ly]=previous
      const left=mix(px,lx,(join-py)/(ly-py))
      previous=f
      return {corners:[[left,join],[tx,ty],[bx,by],[lx,ly]],
        slope:(tx-bx)/(by-ty),
        channel(u){
          const start=mix(join,ty,u),end=mix(ly,by,u)
          const x0=mix(left,tx,u),x1=mix(lx,bx,u)
          return {start,end,x:y=>mix(x0,x1,(y-start)/(end-start))}
        }}
    })
  }
  function pane(scene,img,phone){
    const [left,base]=scene.origin,top=min(...scene.facets.map(f=>f[1]))
    const {w}=scene,next=rng(1263)
    const {canvas,n,cols,rows}=lenses(img,scene,left,top)
    const size=phone?.91:1
    const panes=faces(scene,phone).map(({corners,channel,slope},i)=>{
      const mask=new Path2D()
      mask.moveTo(...corners[0])
      for(let k=1;k<4;k++)mask.lineTo(...corners[k])
      mask.closePath()
      const beads=[],streams=[]
      const [a,b,c,d]=corners
      const area=(c[1]+d[1]-a[1]-b[1])*(c[0]-d[0])*.5
      const count=round(area*(phone?.0108:.0089))
      // Fine stationary dew in small, uneven clusters. Each channel has
      // its own gravity vector, depth and lower edge.
      for(let j=0;j<count;j++){
        const line=channel(.026+.948*next())
        const y=mix(line.start+4,line.end-3,next()),x=line.x(y)
        const r=(.43+1.31*next()**4)*size
        const at=19.15+next()*15
        beads.push({x,y,r,at,dry:38+next()*23+3*r})
        if(r>1.08)for(let k=0;k<3;k++){
          const dy=-2-next()*6
          beads.push({x:x-slope*dy+next()*5-2.5,y:y+dy,r:(.37+.41*next())*size,at:at+next(),dry:39+next()*16})
        }
      }
      const lanes=max(4,round((c[0]-d[0])/(phone?6.2:9.2)))
      for(let j=0;j<lanes;j++){
        const line=channel(.045+.91*(j+.16+.68*next())/lanes)
        const start=mix(line.start+6,line.end-16,.9*next())
        const len=min(line.end-start-2,(32+next()*107)*size)
        if(len<8)continue
        const at=20.5+next()*15.5,period=3+len*.039+3*next()
        // A capillary path follows imperfections in the pane. Tiny
        // droplets along the route are collected by the larger drop.
        const bends=Array.from({length:9},()=>size*(next()-.5)*2.65)
        const xAt=f=>{
          const v=f*(bends.length-1),k=min(bends.length-2,floor(v))
          return line.x(start+len*f)+mix(bends[k],bends[k+1],ramp(v-k,0,1))
        }
        const points=Array.from({length:18},(_,k)=>{
          const f=k/17
          return {x:xAt(f),y:start+len*f,r:size*(.41+.63*next()),f}
        })
        streams.push({start,len,at,period,xAt,points,pin:.26+.22*next(),r:(1.06+.62*next())*size})
      }
      return {mask,slope,beads,streams,tone:['#cbdeff','#aff7ff','#fff9ca','#ffe2b0','#ffd1c0','#ffc1d5'][i]}
    })
    return function wetGlass(c,sky,weather){
      const {age,wet}=weather
      if(wet<=0)return
      const side=sky.direction
      const brightness=(.84+.15*sky.day)*ramp(wet,0,.55)
      for(const {mask,slope,beads,streams,tone} of panes){
        c.save();c.clip(mask)
        // Shear the droplet's long axis toward the lower corner while
        // keeping the contact point in its exact image position.
        c.transform(1,0,-slope,1,0,0)
        function drop(x,y,r,skew,f){
          if(f<=.012)return
          const u=min(cols-1,max(0,floor(cols*(x-left)/(w-left))))
          const v=min(rows-1,max(0,floor(rows*(y-top)/(base-top))))
          const px=x+y*slope
          c.globalAlpha=f*brightness
          c.drawImage(canvas,n*u,n*v,n,n,px-r,y-r*skew,2*r,2*r*skew)
          if(r>1.02){
            c.globalAlpha=f*.84
            c.fillStyle=tone
            c.beginPath();c.ellipse(px+r*(.48*side-.14),y-r*skew*.52,r*.33,r*.19,side*.58,0,2*PI);c.fill()
          }
        }
        for(const b of beads){
          if(b.at>age||b.dry<age)continue
          const f=ramp(age,b.at,b.at+.65)*(1-ramp(age,b.dry-7,b.dry))
          drop(b.x,b.y,b.r*(.58+.42*f),1.15,f)
        }
        for(const s of streams){
          const p=(age-s.at)/s.period
          if(p<-.16||p>1.65)continue
          // Intermittent slip under gravity. Water pins briefly to the
          // face, gathers neighbouring dew, then breaks free again.
          const travel=.19*ramp(p,.04,s.pin)+.53*ramp(p,s.pin-.1,s.pin+.31)+.28*ramp(p,.72,1.03)
          const f=ramp(p,-.16,.04)*(1-ramp(p,1.01,1.34))
          const trail=1-ramp(p,.9,1.65)
          const y=s.start+s.len*travel,x=s.xAt(travel)
          const gap=clamp(.56-p*.21)
          c.strokeStyle=tone;c.lineCap='round'
          let prev
          for(const q of s.points){
            const behind=travel-q.f
            if(behind<0){
              if(q.r>.69*size)drop(q.x,q.y,q.r,1.14,ramp(p,-.15,.01)*ramp(-behind,0,.035))
              continue
            }
            if(prev&&behind<gap){
              const taper=1-behind/gap
              c.lineWidth=size*taper*(.58+.68*q.r)
              c.globalAlpha=brightness*trail*taper*(.22+.28*q.r)
              c.beginPath();c.moveTo(prev.x+prev.y*slope,prev.y);c.lineTo(q.x+q.y*slope,q.y);c.stroke()
            }
            if(q.r<.64*size&&behind>.05)drop(q.x,q.y,q.r*.88,1.23,.8*trail)
            prev=q
          }
          const slip=ramp(p,s.pin-.08,s.pin+.1)*(1-ramp(p,s.pin+.12,s.pin+.34))
          drop(x,y,s.r*(.74+.48*travel),1.17+.56*slip+sin(PI*travel)*.29,f)
        }
        c.restore()
      }
    }
  }
  window.WhiteLightWeather=(host,img,signal)=>{
    const c=surface(1,1)
    if(!c)return
    c.canvas.className='cirrus';c.canvas.setAttribute('aria-hidden','true')
    host.insertBefore(c.canvas,host.querySelector('.caustics'))
    signal.addEventListener('abort',()=>c.canvas.remove(),{once:true})
    let phone,last=-1,scene,streaks,wetGlass,weather
    function layout(next,w,h){
      const narrow=next.w<600
      c.canvas.width=min(990,round(w*.72));c.canvas.height=min(390,round(h*.38))
      last=-1
      if(scene===next)return
      scene=next;phone=narrow;wetGlass=null
      const nextFloat=rng(2517)
      streaks=Array.from({length:phone?194:592},()=>{
        const z=nextFloat()
        return {x:nextFloat()*scene.w,y:nextFloat(),v:.55+z*.6,len:4+8*z,depth:z}
      })
    }
    function update(time,sky){
      weather=forecast(time)
      sky.overcast=weather.cover
      sky.rain=weather.rain
      if(last<0||time-last>.115||time<last){
        last=time
        drift(c,time,sky,weather.cover,phone)
      }
      if(weather.wet>0&&!wetGlass&&img.complete&&img.naturalWidth===(phone?910:1672))
        wetGlass=pane(scene,img,phone)
    }
    function draw(ctx,time,sky){
      const {rain,cover}=weather
      const {w,h,origin:[,base]}=scene
      ctx.save()
      if(cover>0){
        const shade=ctx.createLinearGradient(0,0,0,base*1.33)
        shade.addColorStop(0,'#122947');shade.addColorStop(.7,'#182743aa');shade.addColorStop(1,'#05143200')
        ctx.fillStyle=shade;ctx.globalAlpha=cover*(.18+.16*sky.day);ctx.fillRect(0,0,w,h)
      }
      if(rain>0){
        const slope=.093+.027*sin(time*.76)
        // Integrate the crosswind. Multiplying the instantaneous wind by
        // elapsed time causes later showers to skid sideways.
        const drift=.093*time-.027/.76*Math.cos(time*.76)
        ctx.strokeStyle='#def3ff'
        for(const s of streaks){
          const phase=(time*s.v+s.y)%1, y=phase*(base+69)-23
          const x=((s.x+drift*s.v*(base+69))%(w+18))-9
          ctx.globalAlpha=rain*(.076+.215*s.depth**3)*ramp(phase,0,.25)*(1-ramp(phase,.85,1))
          ctx.lineWidth=.38+.62*s.depth
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+slope*s.len,y+s.len);ctx.stroke()
        }
      }
      wetGlass?.(ctx,sky,weather)
      ctx.restore()
    }
    return {layout,update,draw}
  }
  window.WhiteLightWeather.faces=faces
})()
