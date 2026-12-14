// Hero only. The small foreground follows the same cover crop and exposure
// as the photograph. It shares the sky's clock and never starts its own RAF.
(() => {
  const {sin,cos,PI,min,max,abs}=Math
  const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
  // Contact, weight acceptance, toe-off, passing, extension, heel strike.
  // Curves are sampled at eighths of one step. Tangents vanish at a change
  // of slope to keep the sole from dipping through the ground.
  function track(values,t){
    const end=values.length-1,q=min(end,max(0,t*end)),i=min(end-1,Math.floor(q))
    const a=values[i],b=values[i+1],v=q-i
    const slope=(p,q)=>p*q<=0?0:2*p*q/(p+q)
    const left=slope(a-values[max(0,i-1)],b-a)
    const right=slope(b-a,values[min(end,i+2)]-b)
    return a+(b-a)*ease(v)+v*(1-v)*((1-v)*left-v*right)
  }
  const reach=[0,0,.033,.19,.467,.741,.924,.994,1]
  const ankleAngle=[-.16,-.33,-.505,-.49,-.32,-.125,.022,.128,.145]
  const clearance=[0,0,.006,.018,.018,.011,.008,.004,0]
  const rise=[-.013,-.022,-.016,-.006,.001,.003,.001,-.005,-.013]
  const settleHeight=[0,-.004,-.009,-.01,-.006,-.002,-.001,-.006,-.013]
  const restHeight=[-.013,-.02,-.016,-.01,-.006,-.003,.001,.001,0]

  function wander(hero,signal){
    const saved=hero.walkerState||hero.sunlight?.resume?.walker
    let x=Number.isFinite(saved?.x)?min(.95,max(.05,saved.x)):null
    let feet=[x,x],swing=0,target=null,step=null,number=0
    let facing=0,look=0,previous=0,idle=0,wait=3.2,trip=0,restUntil=0
    let lastUnit=0,lean=0,shoulders=0,weight=0
    function follow(e){
      if(!e.isPrimary||e.target.closest('.sky-clock,.time-dial')||
         document.documentElement.classList.contains('nav-open'))return
      if(e.pointerType==='touch'&&e.type==='pointermove')return
      const u=min(.94,max(.06,e.clientX/hero.clientWidth))
      if(target!==null&&abs(u-target)<.009)return
      target=u;idle=0;wait=5.35
    }
    for(const event of ['pointermove','pointerdown'])hero.addEventListener(event,follow,{passive:true,signal})

    function begin(start,unit,attention){
      const support=feet[1-swing]
      const gap=abs(feet[1]-feet[0])/unit
      const starting=gap<.035
      // The first and last steps are shorter. Give the two sides subtly
      // different timing and let the stride shorten on approach.
      const range=(target-support)*attention/unit
      const canGo=attention&&range>.065&&abs(facing-attention)<.245
      if(!canGo&&starting)return
      const closing=!canGo
      const side=swing?1:-1
      const stride=.292+.013*sin(number*1.71)+.008*cos(number*.76)+side*.004
      const length=closing?0:min(range,stride*(starting?.83:range<.53?.89:1))
      const direction=closing?Math.sign(support-feet[swing]):attention
      const destination=support+direction*length*unit
      const duration=closing?.75:starting?.745:.809+.029*sin(.83*number)+.025*cos(2.06*number)+side*.012
      step={start,duration,starting,closing,sign:direction,
        from:feet[swing],to:destination,initial:x,end:(support+destination)*.5,
        strength:min(1,(length+gap)/(starting||closing?.23:.52))}
      number++
    }

    return (time,home,unit)=>{
      const dt=min(.09,max(0,time-previous))
      previous=time
      if(x===null)x=home
      if(target===null)target=x
      if(!lastUnit||abs(unit/lastUnit-1)>.15){
        step=null;feet=[x,x]
      }
      lastUnit=unit
      const intent=()=>abs(target-x)>.145*unit?Math.sign(target-x):0
      const attention=intent()
      // Eyes lead the shoulders. The pelvis follows once the trailing
      // foot is free. A reversal never spins a split stance in place.
      const planted=step&&(!step.closing||time-step.start<.43)
      const desired=planted?step.sign:attention
      const approach=(a,b,rate)=>a+(b-a)*(1-Math.exp(-dt*rate))
      look=approach(look,attention,5.6)
      shoulders=approach(shoulders,desired,4.95)
      facing=approach(facing,shoulders,6.1)
      if(!step&&time>=restUntil&&attention)begin(time,unit,attention)
      // Carry fractional frame time into the next step. The weight passes
      // through heel strike even at a low or irregular display frame rate.
      while(step&&time>=step.start+step.duration){
        const landing=step.start+step.duration,closing=step.closing
        x=step.end;feet[swing]=step.to;swing=1-swing;step=null
        if(closing){restUntil=landing+.24;break}
        begin(landing,unit,intent())
      }
      const lift=[0,0],pitch=[0,0]
      let load=0,bob=0,walk=0,hipTurn=0,arm=0,wrist=0,roll=0
      if(step){
        const s=step,u=min(1,max(0,(time-s.start)/s.duration))
        const side=swing?-1:1
        const transfer=s.starting?u**2.18:s.closing?1-(1-u)**2.16:u+.017*sin(2*PI*u)
        x=s.initial+(s.end-s.initial)*transfer
        feet[swing]=s.from+(s.to-s.from)*track(reach,u)
        const swell=s.starting?ease(u):s.closing?1-ease(u):1
        const push=s.starting?ease(u/.43):1
        const land=s.closing?1-ease((u-.44)/.56):1
        pitch[swing]=track(ankleAngle,u)*push*land
        pitch[1-swing]=(s.starting?0:.145*(1-ease(u/.154)))-(s.closing?0:.16*ease((u-.745)/.255))
        lift[swing]=track(clearance,u)*(.65+.35*s.strength)
        load=side*sin(PI*u)*(.68+.32*s.strength)
        walk=swell
        bob=track(s.starting?settleHeight:s.closing?restHeight:rise,u)
        // Pelvis, collar, elbows and hands peak at different times.
        // The movement softens as he gathers his feet to stop.
        hipTurn=swell*side*cos(PI*(u+.032))
        arm=swell*side*cos(PI*(u-.078))
        wrist=swell*side*cos(PI*(u-.16))
        roll=swell*sin(2*PI*(u-.09))
        idle=0
      }else if(!attention){
        idle+=dt
        if(idle>wait){
          const length=[1.28,-1.62,-.93,1.9,-1.18,1.45][trip++%6]
          const dest=x+length*unit
          target=dest<.085||dest>.915?home:dest
          idle=0;wait=5.2+2.7*sin(trip*2.1)**2
        }
      }
      lean=approach(lean,step&&!step.closing?1:0,4.8)
      weight=approach(weight,step?0:.66*sin(.84*time+.68*sin(.47*time)),2.1)
      // A small lift frees one foot to turn on the planted one.
      const pivot=min(1,abs(shoulders-facing)*2.8)*(1-walk)
      if(!step)lift[swing]=.028*pivot
      const offsets=feet.map((v,i)=>({x:(v-x)/unit,lift:lift[i],pitch:pitch[i]}))
      hero.walkerState={x,sign:facing<0?-1:1}
      return {x,facing,shoulders,look,lean,weight,bob,load,walk,hipTurn,arm,wrist,roll,feet:offsets}
    }
  }
  // Small orthographic depth buffer. The model is in body heights, Y up.
  // Project the same articulated silhouette onto the grass for its shadow.
  function figure(){
    const size=192,W=148,H=212,baseline=200,TAU=2*PI
    const canvas=document.createElement('canvas')
    canvas.width=W;canvas.height=H
    const pen=canvas.getContext('2d')
    const pixels=pen.createImageData(W,H),rgb=pixels.data,depth=new Float32Array(W*H)
    const sides=14,C=[],S=[]
    for(let j=0;j<sides;j++){C.push(Math.cos(TAU*j/sides));S.push(sin(TAU*j/sides))}
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
    const norm=a=>{const v=1/(Math.hypot(...a)||1);return [a[0]*v,a[1]*v,a[2]*v]}
    const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
    const at=(a,b,t)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t]
    const side=yaw=>[Math.cos(yaw),0,sin(yaw)]
    const forward=yaw=>[sin(yaw),0,-Math.cos(yaw)]
    const parka=[160,23,25],red=[99,11,18],trousers=[28,32,41],boot=[30,24,23]
    const skin=[173,113,86],hair=[32,23,24],lining=[36,24,23]
    let source,day,warm,seconds,chin=null
    function face(a,b,c){
      const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1]
      const det=bx*cy-cx*by
      if(abs(det)<.002)return
      const x0=max(0,Math.ceil(min(a[0],b[0],c[0]))),x1=min(W-1,Math.floor(max(a[0],b[0],c[0])))
      const y0=max(0,Math.ceil(min(a[1],b[1],c[1]))),y1=min(H-1,Math.floor(max(a[1],b[1],c[1])))
      for(let y=y0;y<=y1;y++){
        for(let x=x0;x<=x1;x++){
          const u=((x-a[0])*cy-(y-a[1])*cx)/det,v=((y-a[1])*bx-(x-a[0])*by)/det
          if(u<-.0001||v<-.0001||u+v>1.0001)continue
          const l=1-u-v,z=a[2]*l+b[2]*u+c[2]*v,i=y*W+x
          if(z<=depth[i])continue
          depth[i]=z
          const k=4*i
          rgb[k]=a[3]*l+b[3]*u+c[3]*v
          rgb[k+1]=a[4]*l+b[4]*u+c[4]*v
          rgb[k+2]=a[5]*l+b[5]*u+c[5]*v
          rgb[k+3]=255
        }
      }
    }
    // A ring describes distance, half width, half depth, offset and shade.
    function loft(A,B,yaw,rings,material,cloth=0){
      const axis=sub(B,A),length=Math.hypot(...axis)||1
      const up=norm(axis),f=norm(cross(up,side(yaw))),s=cross(f,up)
      let prev
      for(let i=0;i<rings.length;i++){
        const [t,w,d=w,offset=0,shade=1]=rings[i]
        const base=at(at(A,axis,t),f,offset),ring=[]
        const next=rings[min(rings.length-1,i+1)],last=rings[max(0,i-1)]
        const slope=(last[1]-next[1])/max(.002,length*(next[0]-last[0]))
        for(let j=0;j<sides;j++){
          const m=C[j],n=S[j],crease=sin(j*3.17+i*1.63+base[0]*19)*cloth
          const a=w*m*(1+crease),b=d*n*(1+crease)
          let x=base[0]+s[0]*a+f[0]*b,y=base[1]+s[1]*a+f[1]*b,z=base[2]+s[2]*a+f[2]*b
          if(chin){
            const {origin,axis,k,h}=chin
            const rise=y-origin[1],along=(x-origin[0])*axis[0]+(z-origin[2])*axis[2]
            const shift=rise*h+along*(k-1)
            x+=shift*axis[0];z+=shift*axis[2]
            y=origin[1]+rise*k-along*h
          }
          const N=norm([s[0]*m+f[0]*n+up[0]*slope,s[1]*m+f[1]*n+up[1]*slope,s[2]*m+f[2]*n+up[2]*slope])
          const dot=N[0]*source[0]+N[1]*source[1]+N[2]*source[2]
          const rim=(1-max(0,N[2]))**3*max(0,.26+dot)
          const key=max(0,dot)*(.55+.38*day),ambient=.29+.28*day+.16*N[1]
          const intensity=max(.08,ambient+key+crease*1.75)*shade
          const reflection=rim*(66+74*day)+max(0,dot)**9*16
          ring.push([W/2+x*size,baseline-(y-z*.045)*size,z+.045*y,
            material[0]*intensity+reflection*(.75+.25*day)+warm*key*12,
            material[1]*intensity+reflection*(.86-.16*warm),
            material[2]*intensity+reflection*(1-.47*warm)+7*(1-day)])
        }
        if(prev)for(let j=0;j<sides;j++){
          const k=(j+1)%sides
          face(prev[j],ring[j],ring[k]);face(prev[j],ring[k],prev[k])
        }
        prev=ring
      }
    }
    function head(base,yaw,nod){
      const f=forward(yaw),top=at(base,f,.008)
      chin={origin:base,axis:f,k:cos(nod),h:sin(nod)}
      top[1]+=.138
      loft(base,top,yaw,[[0,.018,.02],[.10,.032,.046,.015],[.23,.041,.057,.006],[.41,.043,.06,.006,.8],[.49,.044,.06,.008,1.04],[.74,.044,.052],[.96,.018]],skin)
      const nose=at(base,f,.063);nose[1]+=.042
      const bridge=at(nose,f,-.004);bridge[1]+=.028
      loft(nose,bridge,yaw,[[0,.004],[.2,.008,.009,.001],[1,.003]],skin)
      // Loose crown and tapered locks at the temples and nape.
      loft(base,top,yaw,[[.05,.023,.023,-.037],[.21,.045,.032,-.035],[.41,.051,.044,-.028],[.58,.053,.062,-.012],[.7,.057,.07,-.004],[.85,.051,.064],[.99,.032,.036],[1.027,0]],hair,.082)
      for(let i=0;i<10;i++){
        const a=yaw+i*.47-2.11
        const P=at(base,forward(a),-.043)
        P[1]+=.092+.009*sin(i*8.41)
        const Q=at(P,forward(a),-.019)
        Q[1]-=.091+.02*cos(i*1.51)-.018*abs(i-4.5)/4.5
        Q[0]+=.009+.008*sin(2.36*seconds+i*.95)
        loft(Q,P,a,[[0,0],[.36,.008,.006,.006],[.7,.014,.011,.007],[1,.006,.005]],hair,.06)
      }
      chin=null
    }
    return (c,time,pose,sky)=>{
      seconds=time
      const {feet,load,walk,look,bob,facing,shoulders,lean,weight,hipTurn,roll}=pose
      const yaw=facing*(1.37+.038*sin(seconds*.67)),heading=forward(yaw),across=side(yaw)
      day=(sky?.day??1)*(1-.37*(sky?.overcast||0))
      warm=day*(1-(sky?.height??1))
      const azimuth=sky?.direction??0
      source=norm([azimuth*1.23-(pose.x-.5)*.56,.23+(sky?.height??1)*1.26,-.73])
      depth.fill(-10);rgb.fill(0)
      const breath=.0032*sin(time*1.67+.23*sin(.78*time))
      const pelvis=at([0,.539+bob,0],across,.021*load+.027*weight)
      const waist=at(pelvis,heading,.003)
      const chest=at(at(waist,heading,.008+.021*lean-.004*roll),across,-.009*load-.014*weight)
      chest[1]+=.278+breath-.14*bob
      const shoulderYaw=shoulders*1.37+.125*pose.arm+.021*sin(1.13*time)
      const shoulder=side(shoulderYaw)
      const hips=side(yaw-.121*hipTurn)
      for(let i=0;i<2;i++){
        const s=i*2-1,g=feet[i]
        const hip=at(pelvis,hips,s*.046)
        hip[1]+=.005*s*(load+weight)
        // Rotate about the rear edge of the heel at contact and the ball
        // of the foot on departure. The ankle follows the rolling sole.
        const slope=sin(g.pitch),flat=cos(g.pitch),pivot=g.pitch<0?.093:-.039
        const ankle=at(at([g.x,.044*flat-pivot*slope+g.lift+(g.ground||0),0],across,.047*s),
          heading,pivot*(1-flat)-.044*slope)
        const dir=norm(sub(ankle,hip)),distance=Math.hypot(...sub(hip,ankle))
        const bend=norm(sub(heading,dir.map(q=>q*(heading[0]*dir[0]+heading[2]*dir[2]))))
        // Keep a trace of flexion through mid-stance, including on
        // sloping ground. An abrupt lock here makes the knee snap.
        const slack=.252**2-distance**2*.25
        const flex=Math.sqrt(.00018+.5*(slack+Math.hypot(slack,.00063)))
        const knee=at(at(hip,dir,distance*.516),bend,flex)
        loft(knee,hip,yaw,[[0,.027],[.05,.035,.039],[.18,.038,.041],[.54,.041,.05],[.74,.047,.049],[.84,.031,.037],[.94,0]],trousers,.045)
        loft(ankle,knee,yaw,[[-.02,.024],[.08,.031,.033,0,.64],[.14,.029],[.23,.03,.033],[.62,.033,.039,-.006],[.91,.031,.034],[1.06,.035,.037]],trousers,.05)
        const soleNormal=[-slope*heading[0],flat,-slope*heading[2]]
        const bottom=at(ankle,soleNormal,-.043)
        const upper=at(ankle,soleNormal,.027)
        loft(bottom,upper,yaw,[[0,.026,.067,.027,.28],[.15,.03,.075,.028],[.35,.031,.069,.026],[.64,.028,.045,.005],[1,.025,.031]],boot)
        // A loose pendulum with fixed bone lengths. Wrists lag behind
        // the elbows, and the far arm swings a little wider.
        const arm=at(chest,shoulder,s*.099)
        arm[1]-=.018+.006*load*s+.004*weight*s
        const upperAngle=-.126-s*pose.arm*(.30+.017*s)+.015*sin(time*2.5+s)
        const lowerAngle=.168-s*pose.wrist*(.378+.01*s)+.052*walk
        const elbow=at(at(arm,heading,.167*sin(upperAngle)),across,.024*s)
        elbow[1]-=.167*cos(upperAngle)
        const wrist=at(at(elbow,heading,.149*sin(lowerAngle)),across,.005*s)
        wrist[1]-=.149*cos(lowerAngle)
        const hand=at(wrist,heading,.065*sin(lowerAngle*.72+.04))
        hand[1]-=.068*cos(lowerAngle*.72+.04)
        loft(hand,wrist,yaw,[[0,.009],[.33,.018,.023],[.68,.021,.022],[1,.016]],skin)
        loft(wrist,elbow,yaw,[[0,.024,.027,0,.66],[.099,.03,.029],[.18,.038],[.23,.033],[.42,.036],[.75,.039],[.95,.04,.043],[1.12,.026]],parka,.055)
        loft(elbow,arm,yaw,[[-.13,.026],[.03,.042,.045],[.14,.04],[.24,.041],[.55,.044,.051],[.92,.046,.056],[1.12,.038,.041],[1.2,.014]],parka,.04)
      }
      const hem=at(waist,heading,-.005-.007*lean+.003*roll)
      hem[1]-=.079
      loft(hem,chest,shoulderYaw,[[0,.099,.07,0,.52],[.04,.107,.074],[.16,.115,.086],[.22,.113,.081,.001,.78],[.28,.101,.072],[.35,.105,.074],[.55,.1,.073],[.72,.111,.077],[.89,.12,.073],[.98,.106,.066],[1.05,.062,.055],[1.08,.028]],parka,.035)
      const neck=at(chest,heading,.018-.0025*roll);neck[1]+=.060-.16*bob
      loft(chest,neck,yaw,[[0,.044],[.8,.032],[1.2,.032]],skin)
      const hood=at(chest,heading,-.065-.004*roll);hood[1]-=.105
      const collar=at(chest,heading,-.012);collar[1]+=.033
      loft(hood,collar,shoulderYaw,[[0,.023,.019],[.19,.069,.029],[.42,.084,.046],[.66,.079,.051],[.83,.068,.055],[.96,.055,.044],[1,.038,.024]],red,.055)
      // Check the ground ahead, then lift the gaze. The subtle nod is
      // delayed relative to the spine as the supporting leg takes weight.
      const glance=ease((sin(.91*time+sin(.37*time))-.3)/.68)
      const nod=.049*lean+.119*glance*walk+.031*roll-.062*(1-walk)
      head(at(neck,heading,.006),.52*yaw+.691*look+.15*sin(.79*time)*(1-walk)+.021*roll,nod)
      pen.putImageData(pixels,0,0)
      // Cast the real silhouette away from the current light. Atmospheric
      // falloff at low elevation keeps the shadow from becoming a black bar.
      c.save()
      const reach=.50+.58*(1-(sky?.height??1))
      const drift=max(-.69,min(.69,-source[0]*reach))
      c.transform(1,0,-drift,-.48*reach,0,0)
      c.drawImage(canvas,-W/2/size,-baseline/size,W/size,H/size)
      c.globalCompositeOperation='source-in'
      const shade=c.createLinearGradient(0,0,0,-1)
      shade.addColorStop(0,'rgba(0,7,15,.68)');shade.addColorStop(.65,'rgba(4,11,20,.22)');shade.addColorStop(1,'rgba(8,19,26,0)')
      c.fillStyle=shade;c.fillRect(-.46,-1.1,.92,1.2)
      c.restore()
      for(const foot of feet){
        const centre=foot.x+heading[0]*(.018-.12*foot.pitch)
        c.fillStyle='rgba(0,7,12,'+max(0,.54-foot.lift*23-abs(foot.pitch)*.52)+')'
        c.beginPath();c.ellipse(centre,-(foot.ground||0),.079-.039*abs(foot.pitch),.016,0,0,TAU);c.fill()
      }
      c.drawImage(canvas,-W/2/size,-baseline/size,W/size,H/size)
    }
  }
  // Blend across the narrow part of the ridge where the still figure stood.
  // Sample neighbouring rays at equal height, then feather the old shadow.
  function ridge(img,x,y,size){
    const tile=document.createElement('canvas')
    tile.width=48;tile.height=size+31
    const c=tile.getContext('2d')
    const band=Math.round(size*.25)
    for(let j=-band;j<=band;j++){
      const f=ease((j+band)/(2*band))
      c.globalAlpha=1
      c.drawImage(img,x-band-2+j*.36,y-size-4,1,size+9,18+j,0,1,size+9)
      c.globalAlpha=f
      c.drawImage(img,x+band+1+j*.36,y-size-4,1,size+9,18+j,0,1,size+9)
    }
    c.globalAlpha=1
    for(let j=0;j<25;j++){
      const shift=Math.round(j*.36),radius=band+j*.45
      const feather=ease((25-j)/16)
      for(let i=-Math.ceil(radius);i<=Math.ceil(radius);i++){
        c.globalAlpha=feather*ease((radius-abs(i))/5)
        c.drawImage(img,x+shift+i+35,y+2+j,1,1,18+shift+i,size+6+j,1,1)
      }
    }
    return tile
  }

  window.WhiteLightHillside=(host,img,signal)=>{
    const actor=wander(host.parentElement,signal),walker=figure()
    const layer=document.createElement('canvas')
    layer.className='ridge-walker'
    layer.setAttribute('aria-hidden','true')
    const c=layer.getContext('2d')
    if(!c)return
    host.append(layer)
    let plate,geometry
    signal.addEventListener('abort',()=>{layer.remove();plate?.remove()},{once:true})
    return {
      layout(phone,w,h,xp,yp){
        geometry=null
        layer.hidden=true
        if(plate)plate.hidden=true
        if(!img.complete||img.naturalWidth!==(phone?910:1672))return
        const [x,y,size]=phone?[417,955,32]:[714,647,39]
        const scale=max(w/img.naturalWidth,h/img.naturalHeight)
        const left=(w-img.naturalWidth*scale)*xp/100,top=(h-img.naturalHeight*scale)*yp/100
        const home=(left+x*scale)/w,base=top+y*scale
        const unit=max(phone?27:36,min(phone?54:92,scale*size*(phone?1.85:1.48)))
        if(!plate||plate.height!==size+31){
          plate?.remove()
          plate=ridge(img,x,y,size)
          plate.className='ridge-patch'
          plate.setAttribute('aria-hidden','true')
          host.insertBefore(plate,host.querySelector('.caustics'))
        }
        Object.assign(plate.style,{left:(left+(x-18)*scale)+'px',top:(base-(size+4)*scale)+'px',
          width:plate.width*scale+'px',height:plate.height*scale+'px'})
        plate.hidden=false
        const res=min(288,max(112,Math.round(unit*2.5)))
        layer.width=2*res;layer.height=2*res
        Object.assign(layer.style,{width:2*unit+'px',height:2*unit+'px',left:'0',top:'0'})
        geometry={home,base,res,unit,w,left,top,scale,phone,rx:(phone?489:1170)/img.naturalWidth,ry:(phone?930:658)/img.naturalHeight}
      },
      draw(time,sky){
        if(!geometry)return
        const {home,base,res,unit,w,left,top,scale,phone,rx,ry}=geometry
        const pose=actor(time,home,unit/w)
        const x=pose.x*w
        const terrain=phone?-.012:-.027
        const ridgeY=at=>base+(at-w*home)*terrain+unit*(.046*sin(13*at/w)+.085)
        const y=ridgeY(x)
        for(const foot of pose.feet)foot.ground=(y-ridgeY(x+foot.x*unit))/unit
        layer.style.transform='translate3d('+(x-unit)+'px,'+(y-1.17*unit)+'px,0)'
        c.setTransform(res,0,0,res,res,1.17*res)
        c.clearRect(-1,-1.17,2,2)
        walker(c,time,pose,sky)
        if(layer.hidden)layer.hidden=false
        return [(x-left)/scale*rx,(y-unit-top)/scale*ry,(y-top)/scale*ry,unit*.32/scale*rx]
      }
    }
  }
})()
