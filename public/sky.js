/* White Light AI • Ground, glass and air
   The still plates stay fixed. Coordinates below are measured in each
   composition's original aspect ratio. Each veil has a spatial centreline
   and a changing half-width. Its edges are free and its foot is pinned. */
(() => {
  'use strict'
  const {sin,cos,PI,exp,sqrt,abs,max,min}=Math
  const mix=(a,b,u)=>a+(b-a)*u
  const clamp=x=>min(1,max(0,x))
  const colours=['#4c9dff','#29f5fd','#fff887','#ffb45d','#ff7599','#f68aad']
  const scenes={
    field:{w:1170,h:658,origin:[430,448],person:[500,425,452,9],
      facets:[[598,161,697,601,448,221],[660,162,789.5,706.8,444.8,230],[735,153.5,876.5,799.5,442,208],[784,125.5,1017,916.5,440.5,206],[901,132.5,1122.5,1011.5,438.8,197],[1026,210.5,1151,1064.5,437.5,236]],
      sails:[
        [[430,448,0],[363,324,55],[311,214,57],[198,113,36],[119,110,21],[-42,73,20]],
        [[430,448,0],[333,374,47],[259,345,38],[151,309,46],[91,191,33],[-37,111,49]],
        [[430,448,0],[352,433,9],[261,394,18],[166,338,17],[93,242,16],[-32,212,21]],
        [[430,448,0],[394,360,24],[307,272,18],[208,239,19],[125,205,25],[33,132,13],[-22,47,23]],
        [[430,448,0],[384,338,19],[448,265,16],[572,251,12],[702,252,18],[838,238,11],[1058,218,0]],
        [[430,448,0],[598,396,11],[781,339,13],[923,312,19],[1071,233,7],[1162,201,0]]]},
    mobile:{w:489,h:930,origin:[201,509],person:[224,495,514,5],
      facets:[[268,346.5,308.5,262,509.7,383],[294,345.5,344.6,301.8,507.8,387],[324,340.8,378.6,334.5,505.5,375],[354,324.4,432.1,374.8,506.2,373],[393,329.1,470.5,410.8,504.9,368],[440,373.6,479.1,431.8,503.8,388]],
      sails:[
        [[201,509,0],[168,450,20],[151,392,21],[104,343,21],[34,315,16],[25,265,18],[104,230,10],[28,166,6],[70,121,1]],
        [[201,509,0],[141,487,12],[78,443,21],[71,381,12],[14,320,18],[17,279,12],[89,249,8],[121,223,5],[22,170,0]],
        [[201,509,0],[180,446,12],[115,393,7],[65,354,10],[15,273,7],[83,238,8],[107,216,3],[19,149,0]],
        [[201,509,0],[240,432,8],[322,408,8],[411,389,5],[465,368,0]],
        [[201,509,0],[300,460,3],[417,423,7],[481,368,0]]]},
    dusk:{w:1170,h:468,origin:[528,322],person:[431,290,313,8],
      sails:[
        [[528,322,0],[374,307,6],[248,280,32],[117,223,57],[34,229,9],[-38,247,7]],
        [[528,322,0],[369,243,15],[223,160,24],[132,145,16],[46,191,13],[-24,246,3]],
        [[528,322,0],[391,181,22],[295,95,22],[251,110,16],[196,157,10],[110,157,2]],
        [[528,322,0],[527,214,8],[571,107,33],[635,78,22],[733,108,9],[825,105,2]],
        [[528,322,0],[612,210,16],[709,141,26],[799,116,10],[897,91,6],[972,148,0]],
        [[528,322,0],[691,223,16],[812,172,24],[983,140,11],[1091,198,0]],
        [[528,322,0],[675,293,15],[856,224,21],[981,225,27],[1087,222,12],[1208,236,4]],
        [[528,322,0],[648,310,7],[778,307,5],[930,276,19],[1065,236,6],[1204,243,0]]]}
  }
  // Low-resolution colour samples of the ground. No cross-origin pixel reads at run time.
  const ground={"field":"JTgdLT0fOUclR1MwS1QuUVgtVFotZGg/cHJHiIZako9kmI9Tl49Ofn5GlJFNmahrZaGCRaCNYpJfq505spkjvJITpXoMbFUKaEQNo0oKukkMhj4VcDMhiC0sai4sTzAmHTAWGSwTFSgQIDAaJDMfIzMfLjoeRE0iPUgkLT0hNUQaOkcRQ04cN0UePkoVZmQPVlwdKl9IEXBvE1ZTKE48TlQvknUjlnkJZF0ISkcRXDoPgzsGbzwOTDYfNiwhLCYcDB0MDyEMEiIKEB8JIS0MN0McNEEbMkAZITYdHTEWFisMESYOEyUQIDAPKzgQOUMUVloXN0ISFTQaDk0/Dkg/EjQjFy4bPEUZU1EJO0EHJjIKFyIKHiILOi4VMyYXGRwQEyQREiEMGigKFygMHTAQFysOCyAJEScLEioMDiUODR8NDB8MGi0RHjERHzMSJDkTJjkOITYNDiYOCyINBx4PCx8ODyURCB4QDiIPGCkMFSIGFCEGGCYGFCMKFyIMEhsLChoJFCYJFikMCh8IBxwHCiAGCyADBhsCBh0ECRwIGikMFCUOEygQEykPFCsQEy0ODicJCCADCyMHCh8HCxsFGysKFCUOAhEGCBsKCBsIChwFECMGCR0GBxUFBhUFBRIHCR0GDCIIDSIJBhoGBxsJBhkDAhEBARACAxAEDh8FEykOEykSCyEMDCEMCRwKBRsFBRgDBRUFDCAFECMEEyUDFSkJCh4NAxEGBhYHAxYGBRgHAhUFBRoGCRsGCBcHBhYJBhwDCB0ECBwIBRkIBRMGAw4CCRMDBxMECBYEBhcFBRcIDCAKDSAJCx8LAg8FCBcFDyEJDyAIDiAEDx8DBhcCCh4GBBQHBhcIBxgHDx4IChkHCRkHBhcFBhgGDSELDSENAxYCBBgDAhIEAhIFBhQGCRYGFSIIDB0GCBoEBRQFBhUEFScICx8IBRUHBBAECRoICh0JBhgECBkCBxYDAxQCAxcDAxMFBBcFDBkGEiEIChsICBUGAw8EAxIFBhcIBhoLAxMCAxADAxIDAxIDBhcGCBoHCBsHCRkFBhcEBBMDCBkEBxkHAhEFAxEECxwICBkHBBEFAg4CAhACAhACBBMCAhADAxIEAhADCBYECRsGBhYFAgsCBhAFAw8EAw8EAhEFAg0CAgkCAxECAg4CAxAEAxEEBRUFBRQFAg8CAxADAxEEAg4EAw0DBhYHBhcGAgwCBRADAw0DAgsCAg8CAxECBRIFBBEFBBAEAhADAxEDAhADBRADBhIEAgsCAgsCAg4EAgkBAgoBAQ4CAQoCAQwDAQ4DAhADAg8DAg4CAg0DAw0DAwwEAw4FAhAEAQsCBxEEChoIAxAFAgoCAg0CBBEDBxcHBBMFBRQFAhECAxADBBEDBBADAw4DAgsCBA8DBhMFAgkBAgwBAQsBAQgCAgwDAQ4DAg8DAg8DAQ4CAgwCAg4DAg8EAg4EAQoCAw4DBxYGAxEFAg4DAgoBAgwCBBIFAg4EAxEEBBMFAg8DBBIDBhQEBA8DAgwCAg0CCBUFBhME","mobile":"NUIPNUIQOEQRP0kTRE0WTlUZWl8eWl8eYWUgZ2wpaG4va280b3Mzens3dHczenw2g4xEboxKVoNLW38/Z3w0dHQlgG4agWoShGEOjVwPh00QfUEVcTwcYzYfVzMcSi4YECIHDiAGDyIHEicLFCkNFioNHS8NGCkIEyYEFCYDGSoFFykFGSsIGy0IIDMHJjcILTwHQEcGREkIOkkQLEUWHzsUGTMRIDgQKj8QL0MRKz8QLD0PLDkNJDMLITQLGzAJBBQDBBQCBhkEBxoECRsECh0FCx4FDiAHDSEJCR0IDCAKDyQKDSMJDyQKDCEJCh8IDSEIDSAICh0FDR0EDB0DCRsCCBoDBxoDBRgECx0GDiEGDyMHCB0HBhoHAhMEAhIEBRMCBhUCBRUCBRQCBRIBBRMCBhUDChsEDR8FCx0ECBoEBxgEBxcFBRMEBRECCBgDCxwECBkDBRYDBRUCBRQCBhYCDBsDCxoCBxMBBhMBCRkCChkCBBQDAxICAxICAxMDBBICAxECAxABAxEBBBABAg4BAw8BAw8BAgwBAQwBAg4CAxECBRUDCBoDCBkEBxYEBRECBA8CAw8CAw4CAg8BAg4BAxABBBICBRMCBxUDARECAA4BAQ8BAhEBAxICAhIDAQoBAQsBAQwBAQwBAQsBAQ0CAQ0CAQwCAQwCAg8CAhACAhACAg8BAQ0BAAoBAQsBAg4CAw8CAhACAhECAxECAg8CAxECBhYCBhYDBBICAgwCAQoBAQsBAQsBAg0BAg0CAQoBAQ0BAgwBAQsBAQsBAg4CBBACAw8CAg4BAQsBAQkBAQkBAQkBAQoBAg8DAxIEAxEEAxEDBBMEBBQEAxEDAxADAxIDAg8CAQwCAQwBAg0BBA8CBA8CBBEDBRMDAxECAQsBAg0BAg4BAg4CBBECBRQDBRMDBBEDAw4DAgwCAg0CAg4CAw8DAg4CAg4CAg0CAg4DAxIDAxIDAxIDAxECAg8CAg8CAw4CAw0CBA8CBxYCCBgEBRYEAxMDAxIDAg8CAQ0BAQ0BAg4BAg8BAQ0BAQsBAQsBAQwCAg4CBBIDBBMDBBEDAxACAg4CAg0CAg0CAg0CAg4CAgwCAQoCAQoBAQgBAQsBAw8BAw8CAxICAxICAg4CAQsBAQsBAQsBAQsBAQcBAQcBAQgBAQkBAQkBAgoCAgwCAxACAxECAg4CAg0CAg0CAQ4CAg8CAg4CAQwBAQsBAQgBAQkBAgkBAQgBAQkBAQsBAQoBAAkBAQgAAQcBAQgBAQkBAgsBAQsBAQoBAQcBAQkBAQkBAQkBAQkBAQoBAQoBAQkBAQcBAQkBAQsBAQwBAQoBAQkBAQgBAQgBAQkBAgwBAgoCAQgBAQkBAQoBAQoBAQgBAggBAgsCAQkCAQoBAQsBAQkBAQgBAQYBAQYBAQYAAAUAAAUAAAUAAQYBAQUAAQYBAQgBAQgAAQcBAAcBAQYBAQYBAQYBAQkBAQkBAQcBAQYBAQcBAQgBAQgBAQgBAQoBAQkBAQgBAQcBAQcBAQUAAQYBAQcBAQYB","dusk":"ARAZAhIbAhUdAxYeAxYdBBcfBBcgBRkhBx8mCCEnCiIpDCQqDSctDykwEy42FCw3Eyo0FCs2FCs1EikzDCQsCCEoCSQrCSIoByAlBh4hBRsfBBoeBBkfAxceAhQaARIYAQ4WAhAZAxQbAxQbAxQaBxkgBxohBhofBx4hCB8kCB0jCB0hCyElCSEmCB8lCyInDSQpDSQqDSMoCh8kCSAlCSEmCSElBRshBRsgAxkaBRkbBBccAhUaAREVAQ4SAA4RAAoTAQ0UAQ4UAhAWAxMYBBEYBBQbBBccBRodBRoeCBsgDCIkDicnDikpDicpECgoDSYnDCUoCiEkCR4iCyIlCCIiBRwfBh4kBhshAxQWBBMWAhAWAA4TAQwQAQkMAAoNAAsSAQwTAAoRAg8VAg8VAQwUAg8UAhAWAxMZBBUaBhgcCB4gBx8fBh8gCCEhBRweAxcbBhseBBkcBRkcBhobAxYYAhIWAhcbAxgaAxQVAxATAQsPAQsPAQsQAQcMAQkMAQsRAQwTAAgPAQsRAg0TAg8VAw4UAxAWAxQZAxIXAhIYAhQXARIVAhUZAxYaAhMYAhIWBBcYAxQWBBcXBBcYAQ0RAg8SAREUARITBBYVAg4RAQkNAAkLAQsPAAYNAAcLAQkOAQoRAQkQAQwRAg0QAg4SAxAVBBMYAhAWAQ0TAg4TAQ0SAhATAxIWAxIXARAWBBQXBBQUAg8QBRoXAxUXAAkNAQwOAQ8QAQ8OBBUUAQ0QAQoLAAgKAAkNAAYMAAcNAQkNAQsRAQwQAQsOAQkMAgwPAw4UBBEXAQsRAQ0SAhEWAhIVAhIWAxQYAhMXAREWBxoZBBMTAhARAxgYAREWAQkOAQoMAQ4PAQwMAxIRAQ0PAQkKAQgLAQgNAAYMAAcNAAgMAAoOAQoOAQkMAQcKAQoPAg4UAg8TAQgPAg8VAhUaAhUYAhUYAhUYAhIXAxIXCB4ZAxISAhISARMXAQ4TAgoPAQsOAQwOAQsMAhARAQ4RAQkLAQcMAQgNAAcNAAYLAAYKAAcLAQkLAQgLAQcLAgkPAw8SAQwPAQkQAxYaAhcaAREWAhQWARQWAhMYBBUWBhwYARETARMUARAWAQsRAg4SAQsQAQwQAQoMAQ4RAQ0RAAcMAQcNAQgOAAcNAAUJAAUIAQYJAAcIAQYJAQkLAgsQAw8QAQkNAQ8TAhcZARUYARIVARARAQ8RAxUXAxUSAxQSARESARIUAQ4TAQwRAhAUAQsQAQwRAQoNAQ4RAQsPAAQLAAkPAQkOAQcNAAQJAAMHAAUIAQQHAAQIAQkMAw4QAg4PAQwPAREVARMUARQVARATAAwOAg0OAxUSAhEPAQwOAQ8RAQ8RAQ4TAhATAg8TAQoSAgwSAQsPAQwPAQcMAAUKAQoPAQkOAQcNAAUJAAMHAAQHAQIGAAUHAgoMAxAPAQsNAQ0RAQ8SAA4PAA4QAAwPAAkLAQ0NARAOAQwMAQsMAAoMAQwQAQ4SAQ8SAAwSAQsRAQ0SAQwQAAoNAQcMAAYMAAoOAQgNAQkOAAUK"}

  function ribbon(points,steps) {
    // A Catmull–Rom spine is sampled once, with a local tangent and normal.
    const spine=[]
    for (let j=0;j<=steps;j++) {
      const v=(points.length-1)*j/steps, i=min(points.length-2,Math.floor(v)), t=v-i
      const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,points.length-1)]
      const axis=k=>b[k]+.5*t*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(3*(b[k]-c[k])+d[k]-a[k])))
      spine.push({x:axis(0),y:axis(1),r:axis(2),u:j/steps})
    }
    spine.forEach((s,j)=>{
      const a=spine[max(0,j-1)],b=spine[min(steps,j+1)]
      const len=Math.hypot(b.x-a.x,b.y-a.y)||1
      s.nx=(a.y-b.y)/len;s.ny=(b.x-a.x)/len
    })
    return spine
  }
  // Meter the photographic backdrop once per crop. Sample a small soft
  // area along the orbit without reading pixels from the animation.
  function meter(img){
    const w=48,h=32,canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d')
    if(!c||!img.complete||!img.naturalWidth)return
    c.drawImage(img,0,0,w,h)
    const data=c.getImageData(0,0,w,h).data
    const lum=(x,y)=>{
      const k=(min(h-1,y)*w+min(w-1,x))*4
      return (.22*data[k]+.71*data[k+1]+.07*data[k+2])/255
    }
    return (u,v)=>{
      const xx=clamp(u)*(w-1),yy=clamp(v)*(h-1)
      const i=Math.floor(xx),j=Math.floor(yy),a=xx-i
      return mix(mix(lum(i,j),lum(i+1,j),a),mix(lum(i,j+1),lum(i+1,j+1),a),yy-j)
    }
  }
  // A patch bends its neighbours before it returns to the wind. The two
  // components describe motion across the hill and towards the viewer.
  // Only integrate the field while it still carries motion from a pass.
  function meadowMotion(w,h,ridge,compact){
    const cell=compact?14:11, row=cell*.67, top=ridge-row*3
    const cols=Math.ceil(w/cell)+5,rows=Math.ceil((h-top+76)/row)+2
    const field=()=>new Float32Array(rows*cols)
    const across=field(),depth=field(),vx=field(),vy=field()
    const spring=field(),drag=field()
    for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
      const k=j*cols+i,z=clamp((j*row+top-ridge)/(h-ridge))
      const stiffness=.94+.11*sin(i*.43+j*.67)+.08*cos(i*.87-j*.26)-.24*z
      spring[k]=130*stiffness
      drag[k]=13.5*sqrt(stiffness)
    }
    let awake=0
    function init(blade){
      const u=(blade.x+blade.reach*.32)/cell+2
      const v=(blade.y-blade.reach*.63-top)/row
      const i=Math.floor(u),j=Math.floor(v)
      blade.index=j*cols+i
      blade.u=u-i;blade.v=v-j
    }
    function read(values,{index:k,u,v}){
      return mix(mix(values[k],values[k+1],u),mix(values[k+cols],values[k+cols+1],u),v)
    }
    function advance(dt,brush){
      if(!dt)return
      if(brush?.active){
        const {oldX,oldY,r}=brush
        const dx=brush.x-oldX,dy=brush.y-oldY
        const span=Math.hypot(dx,dy*1.38)
        // Integrate distance travelled along a swept stroke. An unmoving
        // hand contributes no further force. Fast flicks have a finite impulse.
        if(span>.06){
          awake=1.9
          const count=min(64,Math.ceil(span/(r*.31)))
          const amount=span/count/r
          const speed=span/(dt*r)
          const energy=amount*(9.3+16*speed/(speed+3))
          const radius=r*(.86+.37*speed/(speed+4))
          const fx=dx/span,fy=1.38*dy/span
          for(let s=0;s<count;s++){
            const f=(s+.5)/count
            const x=oldX+dx*f,y=oldY+dy*f
            const u=x/cell+2,v=(y-top)/row
            const wi=Math.ceil(radius/cell*1.5),hj=Math.ceil(radius/row)
            for(let j=max(1,Math.floor(v-hj));j<=min(rows-2,v+hj);j++){
              const b=(j-v)*row*1.56/radius
              for(let i=max(1,Math.floor(u-wi));i<=min(cols-2,u+wi);i++){
                const a=(i-u)*cell/radius+.17*b
                const d=a*a+b*b
                if(d>1.68)continue
                const k=j*cols+i
                const hit=energy*exp(-3.5*d)
                vx[k]+=hit*(fx+.82*a*abs(fy))
                vy[k]+=hit*fy
              }
            }
          }
        }
      }
      if(!awake)return
      // Fixed upper bound on the integration step, including slow devices.
      const count=Math.ceil(dt*90),step=dt/count
      for(let n=0;n<count;n++){
        for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
          const k=j*cols+i
          const tension=334+spring[k],damping=1-step*drag[k]
          vx[k]=vx[k]*damping+step*(105*(across[k-1]+across[k+1])+62*(across[k-cols]+across[k+cols])-tension*across[k])
          vy[k]=vy[k]*damping+step*(105*(depth[k-1]+depth[k+1])+62*(depth[k-cols]+depth[k+cols])-tension*depth[k])
        }
        for(let k=cols;k<across.length-cols;k++){
          across[k]+=vx[k]*step
          depth[k]+=vy[k]*step
        }
      }
      awake=max(0,awake-dt)
      if(!awake)for(const a of [across,depth,vx,vy])a.fill(0)
    }
    function bend(b,dt){
      if(!awake){b.bend=b.press=b.lag=0;return}
      const a=read(across,b),p=read(depth,b)
      // The stiffer base moves less. Flexible tips trail the turn.
      const follow=1-exp(-dt*(14+7*b.bias-6*b.z))
      b.bend=1.4*a/(1+.61*abs(a))
      b.press=1.28*p/(1+.82*abs(p))
      b.lag+=(b.bend-b.lag)*follow
    }
    return {init,advance,bend}
  }
  function painter(key,compact=false,footer=false) {
    const {w,h,origin:[ox,oy],person:[px,py,feet,pw],sails,facets}=scenes[key]
    const night=key==='dusk', phone=key==='mobile'
    const spines=sails.map(path=>ribbon(path,compact?42:58))
    const steps=spines[0].length-1, threads=compact?11:18
    const strips=Array.from({length:threads+1},()=>new Float32Array((steps+1)*2))
    const light=night?'#b9dcff':'#fff9dc'
    let seed=38
    const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
    const cells=Array.from(atob(ground[key]),c=>c.charCodeAt(0))
    const shades=cells.flatMap((_,i)=>{
      if (i%3) return []
      const rgb=cells.slice(i,i+3)
      return [.49,1.27,1.91].map((n,j)=>'rgb('+rgb.map((x,a)=>min(255,Math.round(x*n+(j===2?[12,10,4][a]:0)))).join(',')+')')
    })
    const meadow=[],seeds=[],tuftSize=footer?4:compact?6:8,breeze=meadowMotion(w,h,oy,compact)
    let nextSeed=0,nextAirborne=2.1
    const n=footer?680:compact?1410:2470
    for(let i=0;i<n;i++) {
      const x=random()*w, z=random()**(footer?1.34:1.63)
      const contour=night?min(oy-.5,oy-9+10*sin((x/w-.24)*5)) : oy + 2*sin(x*.02)
      const y=contour+4+z*(h-contour+32)
      const reach=(phone?1.15:1)*(.45+random()*.73)*(4+z*(phone?73:43))+
        (footer?0:min(1,z*36)*(phone?5:7))
      if (footer&&abs(x-px)<pw*1.15 && y-reach<feet+3) continue
      const idx=32*min(11,max(0,Math.floor((y-oy)*12/(h-oy))))+Math.floor(x/w*32)
      meadow.push({bend:0,lag:0,press:0,x,y,z,reach,idx:idx*3,bias:random()*.5,phase:random()*6.28,lit:random()>.79,tip:random()>.963})
    }
    const motes=Array.from({length:compact?24:44},()=>({x:random()*w,offset:random(),size:.28+random()*.81,rate:.03+random()*.055}))
    for(const b of meadow){
      breeze.init(b)
      // The sheltered base and exposed seed heads move at different rates.
      // Each clump keeps its own stiffness, even inside the same gust.
      b.flex=clamp(b.reach/(phone?78:44)+.16*cos(b.phase))
      b.warp=.48*sin(.014*b.x+.031*b.y)+.31*cos(.03*b.x-.046*b.y)
      b.shimmer=sin(b.phase*.43+b.x*.04)
      b.far=b.z<.135
      b.sway=.012*b.x+.027*b.y+b.warp-.32*b.flex
      b.breath=.021*b.x-.058*b.y+.53*b.warp
      b.shortWave=.056*b.x+.082*b.y
      b.length=b.reach*(1+.09*sin(b.phase))*(b.tip?1.21:1.045)
      b.curl=.235+.14*sin(b.phase)
      b.bow=0;b.flutter=0
      b.leaves=Array.from({length:tuftSize},(_,i)=>({
        s:(i/(tuftSize-1)-.5)*(9+b.z*15),
        q:.56+random()*.7,y:(random()-.5)*b.reach*.42,
        x:b.reach*((random()-.5)*.28+(i/(tuftSize-1)-.5)*.41),
        width:.46+.55*random()
      }))
    }
    meadow.sort((a,b)=>a.y-b.y)
    const profile=new Float32Array((steps+1)*5)
    const camera=w*1.12
    function glow(c,x,y,r,tint,a,ry=r) {
      if (a<.007 || r<1) return
      c.save();c.translate(x,y);c.scale(1,ry/r)
      const g=c.createRadialGradient(0,0,0,0,0,r)
      g.addColorStop(0,tint);g.addColorStop(.28,tint+'8a');g.addColorStop(1,tint+'00')
      c.fillStyle=g;c.globalAlpha=min(1,a);c.fillRect(-r,-r,2*r,2*r);c.restore()
    }
    // The source is measured in the same space as the sails and prisms.
    // There are two lights at twilight. Their weights cross the horizon
    // continuously, including when the visitor turns the clock backwards.
    const lamps=[
      {name:'sun',x:0,y:0,power:0,tone:'#fff5d8'},
      {name:'moon',x:0,y:0,power:0,tone:'#b7ddff'}
    ]
    function illuminate(c,sky){
      if(!sky)return
      c.save()
      c.globalCompositeOperation='lighter'
      for(const lamp of lamps){
        const light=sky[lamp.name]
        const sx=lamp.x=(light.x-sky.dx)/sky.scale, sy=lamp.y=(light.y-sky.dy)/sky.scale
        const lunar=lamp.name==='moon'
        const power=lamp.power=light.intensity*(lunar?.65:1)*(1-.44*(sky.overcast||0))
        const cover=sky.overcast||0
        const ground=sky.meter?.(sx/w,sy/h)??.26
        const brightness=clamp((ground-.12)*1.38)
        // Direct light survives crossing a bright fold. Spread the halo
        // in overcast air without multiplying its peak intensity.
        light.transmission=1-.115*cover
        light.bloom=(lunar?.79:.93)*(1-.34*brightness)*(1-.19*cover)
        light.scatter=1+.24*cover+.085*(1-sky.height)
        if(power<.01)continue
        const low=1-sky.height
        const warmth=clamp(sky.height*1.6)
        const tint=lamp.tone=lunar?'#9cc9ff':'#ff'+Math.round(mix(178,241,warmth)).toString(16)+Math.round(mix(115,200,warmth)).toString(16)
        // Light scatters over the facing hill. A second lobe reaches
        // along the grass underneath the projected path of the disc.
        const landX=mix(sx,ox,.07)
        // Keep the disc's halo in a single layer. Reflected light shares
        // the remaining intensity across nearby folds and spectral edges.
        const bounce=power*(1-.45*brightness)
        glow(c,landX,oy-12,w*.27,tint,power*(.062+low*.108),w*(.055+.065*sky.height))
        glow(c,landX,oy+6,w*.113,tint,power*(.205+.091*low),phone?9:14)
        glow(c,landX,oy+14,w*.054,tint,power*.15,phone?29:50)
        // White light condenses at the nearest fold, then travels along
        // that thread toward the origin. Keep the body of the ribbon clear.
        let nearest=Infinity
        for(const track of spines){
          let distance=Infinity,at=0
          for(let j=2;j<=steps;j++){
            const pt=track[j]
            const d=(pt.x-sx)**2+(pt.y-sy)**2
            if(d<distance){distance=d;at=j}
          }
          const q=track[at],falloff=(phone?62:114)+q.r
          const strength=exp(-distance/(falloff*falloff))*bounce
          nearest=min(nearest,distance/(q.r+12)**2)
          if(strength<.02)continue
          const strand=c.createLinearGradient(ox,oy,q.x,q.y)
          strand.addColorStop(0,tint+'00');strand.addColorStop(.65,tint+'45');strand.addColorStop(1,tint)
          c.lineWidth=phone?1.05:1.45;c.strokeStyle=strand;c.globalAlpha=.34*strength
          c.beginPath();c.moveTo(ox,oy)
          for(let j=1;j<=at;j++)c.lineTo(track[j].x,track[j].y)
          c.stroke()
          glow(c,q.x,q.y,phone?28:62,tint,strength*.205)
        }
        // The spectral edges throw a pool of their own colour down onto
        // the grass. Highlights follow the angle at which the light passes.
        let crossing=0
        for(let i=0;i<facets.length;i++){
          const [,ty,tx,bx,by]=facets[i]
          const vx=tx-bx,vy=ty-by
          const u=clamp(((sx-bx)*vx+(sy-by)*vy)/(vx*vx+vy*vy))
          const x=bx+u*vx,y=by+u*vy,r=phone?38:81
          const d=((sx-x)**2+(sy-y)**2)/(r*r)
          crossing=max(crossing,exp(-d*2.4))
          if(d>6)continue
          const weight=bounce*exp(-d*.91)
          const colour=colours[i]
          glow(c,x,y,r*.86,colour,.29*weight)
          glow(c,x,y,r*.23,tint,.48*weight)
          glow(c,x,y,r*.052,'#fffdeb',weight*.66)
          const edge=c.createLinearGradient(bx,by,tx,ty)
          edge.addColorStop(0,colour);edge.addColorStop(u,'#fffff8');edge.addColorStop(1,colour)
          c.strokeStyle=edge;c.lineWidth=phone?1:1.6;c.globalAlpha=weight*.86
          c.beginPath();c.moveTo(bx,by);c.lineTo(tx,ty);c.stroke()
          glow(c,bx,by+10,r*1.28,colour,weight*.56,r*.19)
          glow(c,bx,by+9,r*.35,tint,weight*.37,r*.056)
        }
        const overlap=max(crossing,exp(-nearest*.75))
        light.transmission*=1-.088*overlap
        light.bloom*=1-.14*overlap
      }
      c.restore()
    }
    function silk(c,time,wind,charge) {
      c.globalCompositeOperation='lighter'
      const tempo=footer?.67:.355
      for(let k=0;k<spines.length;k++) {
        const track=spines[k],end=track[steps],theta=k*2.07
        const timeK=time*tempo
        const tone=night?(k%2?'#9ebeff':'#d7edff'):(k%2?'#d1ddff':'#fff2e7')
        // One pinned edge. Successive sections receive the wind with a propagation delay.
        for(let j=0;j<=steps;j++) {
          const s=track[j],u=s.u,V=u*8.4-timeK*1.6+theta
          const gust=sin(V)*.54+sin(1.62*V+timeK*.35)*.24+sin(u*4.1+timeK+theta)*.42
          const envelope=sin(u*2.55)
          const dx=(s.x-wind.x)/w,dy=(s.y-wind.y)/h
          const touch=wind.power*exp(-13*(dx*dx+dy*dy))
          const wave=exp(-68*(charge-u)**2)
          const movement=(phone?13:night?26:23)*envelope*(gust+touch*.58+wave*.62)
          const curl=1.38*sin(V*.68+theta)+.63*sin(V*1.44+2)+wave*.9
          const p=j*5
          profile[p]=s.x+s.nx*movement+(wind.x-s.x)*.14*touch*envelope
          profile[p+1]=s.y+s.ny*movement+(wind.y-s.y)*.19*touch*envelope
          profile[p+2]=movement*.84
          profile[p+3]=cos(curl)*s.r
          profile[p+4]=sin(curl)*s.r
        }
        // Project a twisting surface. At the folds, many fibres bunch into a bright caustic.
        for(let i=0;i<=threads;i++) {
          const v=i/threads*2-1, strip=strips[i]
          for(let j=0;j<=steps;j++) {
            const p=j*5,s=track[j]
            const bend=profile[p+3]*v+profile[p+4]*.32*v*v
            const depth=profile[p+2]+profile[p+4]*v
            const scale=camera/(camera-depth)
            strip[2*j]=ox+(profile[p]+s.nx*bend-ox)*scale
            strip[2*j+1]=oy+(profile[p+1]+s.ny*bend-oy)*scale
          }
        }
        const sheen=c.createLinearGradient(ox,oy,end.x,end.y)
        const key=lamps[0].power>lamps[1].power?lamps[0]:lamps[1]
        const toward=clamp(((key.x-ox)*(end.x-ox)+(key.y-oy)*(end.y-oy))/((end.x-ox)**2+(end.y-oy)**2))
        const sweep=mix(.5+.375*sin(timeK*.88-theta),.12+.76*toward,abs(lamps[0].power-lamps[1].power)*.47)
        sheen.addColorStop(0,tone+'19');sheen.addColorStop(sweep*.62,tone+'77')
        sheen.addColorStop(sweep,tone);sheen.addColorStop(.55+.45*sweep,tone+'55');sheen.addColorStop(1,tone+'00')
        c.strokeStyle=sheen;c.fillStyle=sheen
        for(let i=0;i<=threads;i++) {
          const line=strips[i]
          c.beginPath();c.moveTo(ox,oy)
          for(let j=1;j<=steps;j++) c.lineTo(line[j*2],line[j*2+1])
          const rim=i===0||i===threads
          c.lineWidth=rim?1.1:.55
          c.globalAlpha=rim?.39:.12
          c.stroke()
          if (!i) continue
          const prev=strips[i-1]
          for(let j=steps;j>=0;j--) c.lineTo(prev[j*2],prev[j*2+1])
          c.globalAlpha=.063+.127*(1-i/threads)**4
          c.fill()
        }
        const j=Math.floor((.5+.40*sin(timeK*.72+theta))*steps)*2
        glow(c,strips[0][j],strips[0][j+1],phone?13:25,tone,.20)
        if (charge>=0 && charge<1) {
          const idx=Math.floor(charge*steps)*2
          glow(c,strips[threads][idx],strips[threads][idx+1],phone?22:49,tone,.23*sin(charge*PI))
        }
      }
    }
    function glass(c,t,wind,charge) {
      if (!facets) return
      const size=phone?.47:1
      for(const [i,[lx,ty,tx,bx,by]] of facets.entries()) {
        const tint=colours[i], phase=t*.47-i*1.14
        const facing=lamps.reduce((v,lamp)=>v+lamp.power*clamp((by-lamp.y)/(by-ty)),0)
        const q=mix(.5+.48*sin(phase*.66),.09+.83*facing,(lamps[0].power+lamps[1].power)*.72)
        const hover=wind.power*exp(-48*((tx-wind.x)/w)**2)
        const pulse=exp(-60*(charge-.18-i*.124)**2)
        const factor=.52+.36*sin(phase)+.6*hover+.52*pulse
        c.save()
        c.beginPath();c.moveTo(ox,oy);c.lineTo(lx,mix(oy,ty,.67));c.lineTo(tx,ty);c.lineTo(bx,by);c.closePath();c.clip()
        glow(c,mix(bx,tx,q)-34*size,mix(by,ty,q),143*size,tint,.28*factor)
        c.restore()
        const x=mix(bx,tx,q),y=mix(by,ty,q)
        glow(c,x,y,36*size,tint,factor*.53)
        glow(c,x,y,4*size+1,'#fffdee',factor*.75)
        glow(c,bx,by+12*size,81*size,tint,.31*factor,15*size)
        glow(c,tx,ty,10*size,tint,.46*factor)
      }
    }
    let lastGrass=0
    function grass(c,t,wind,charge,figure) {
      const dt=min(.09,max(0,t-lastGrass))
      lastGrass=t
      const brush=wind.brush
      breeze.advance(dt,brush)
      // Use the length of this stroke, independent of how often the tips
      // are sampled. A long frame can otherwise miss the instant of release.
      const brisk=brush?.active&&dt>0&&Math.hypot(brush.x-brush.oldX,brush.y-brush.oldY)>brush.r*dt*3.8
      c.globalCompositeOperation='source-over'
      // Broad soft gusts of reflected sky light follow the moving grass.
      const low=night?'#93e2fb':'#fff8aa'
      const edge=h-oy
      for(let i=0;i<5;i++) {
        const p=(t*.045+i/5)%1
        const width=(4+p*p*edge*.19)
        const centre=oy+edge*p*p
        const strength=sin(PI*p)**2*(night?.088:.075)
        for(let j=0;j<11;j++){
          const u=(j+.5)/11
          const ripple=sin(12*u-1.4*t+p*16)+.48*cos(28*u-2.1*t)
          glow(c,w*u,centre+ripple*width*.54,w*.15,low,strength*(.75+.25*ripple),width*.87)
        }
      }
      // Two uneven wind fronts travel across the slope at different depths.
      // A long lull between gusts lets the flexible tips overshoot and lift.
      const lift=.83+.23*sin(.85*t)+.15*sin(1.72*t+1.4)
      const windTime=1.43*t+.61*sin(.7*t)+.31*sin(1.4*t+.19)
      const air=footer?.73:1
      const settle=1-exp(-dt*9.5)
      for(const b of meadow) {
        const {x,y,z,phase,bias,idx,flex,length}=b
        // Neighbouring clumps lean together, then spring upright behind a gust.
        const front=sin(b.sway-windTime)
        const cross=cos(b.breath-2.18*t)
        const ripple=sin(b.shortWave-3.85*t+b.warp)
        const wave=front+.51*cross+.23*ripple
        const crest=max(0,front*.81+cross*.26)
        const swell=min(1,crest*crest*lift)
        const gust=air*((.25+.12*flex)*wave+.29*swell-.084+
          .096*sin(2.8*t+phase)+.067*sin(4.4*t+phase*.21+.13*x))
        // The tip trails each change of wind and curls on the rebound.
        if(!dt||!b.primed){b.bow=gust;b.flutter=gust;b.primed=true}
        b.bow+=(gust-b.bow)*min(1,settle*(1.24-.49*flex))
        b.flutter+=(b.bow-b.flutter)*min(1,settle*(.87-.42*flex))
        breeze.bend(b,dt)
        const touch=min(1,abs(b.bend)+abs(b.lag)*.4+abs(b.press)*.86)
        const lean=.23+bias+b.bow+.21*exp(-65*(charge-z)**2)
        const lightSun=lamps[0].power*max(0,1-abs(x-lamps[0].x)/(w*.19))
        const lightMoon=lamps[1].power*max(0,1-abs(x-lamps[1].x)/(w*.19))
        const sheen=clamp(.39+.31*wave+.25*swell+.33*(lightSun+lightMoon))
        const angle=lean+.97*b.bend+.15*b.lag+.26*b.press
        const tip=angle+b.curl+.66*(b.lag-b.bend)+
          .78*(b.flutter-b.bow)+.065*ripple*flex
        const push=max(.42,1-.5*b.press)
        const cx=length*.61*sin(angle*.68),cy=length*.61*cos(angle*.68)*push
        const dx=cx+length*.56*sin(tip),dy=max(1.6,cy+length*.56*cos(tip)*push)
        // A tuft is several different blades. The roots never slide.
        // Each leaf keeps its own taper, curvature, height and stiffness.
        const facing=max(0,cos(tip*2.16-phase))
        const reflection=facing*facing*facing*facing
        const half=.49+.71*z
        const bright=night||lightMoon>lightSun
        const shimmer=swell*(.33+.67*reflection)*(.88+.12*b.shimmer)
        const toss=(touch+.48*swell+.15)*sin(phase+5.3*t)*length*.087
        // At the ridge, light and shade fall within the same pixel. Draw
        // every leaf in a single path there, then split them in the foreground.
        const layers=b.far?1:2
        for(let layer=0;layer<layers;layer++){
          c.beginPath()
          for(let j=layer;j<tuftSize;j+=layers){
            const l=b.leaves[j]
            const sx=x+l.s,sy=y+l.y,ex=sx+(dx+l.x+toss*(l.q-.83))*l.q,ey=sy-dy*l.q
            const mx=sx+(cx+l.x*.25)*l.q,my=sy-cy*l.q
            const r=half*l.width
            c.moveTo(sx-r,sy)
            c.quadraticCurveTo(mx-r,my,ex,ey)
            c.quadraticCurveTo(mx+r,my,sx+r,sy)
          }
          c.fillStyle=shades[idx+(b.far?1:layer)]
          c.globalAlpha=b.far?.29+.18*sheen+.20*touch:layer?.29+.27*sheen+.27*touch+.12*shimmer:.39+.29*touch
          c.fill()
        }
        // A rolling highlight shows the face of the leaves turning into
        // the light. A trailing strip is exposed a beat after contact.
        const turn=min(1,abs(b.bend-b.lag)*2.7+touch*.54)
        const shine=(.17+.31*reflection+.17*sheen)*(b.lit?1:.59)+turn*(.26+.33*reflection)+.31*shimmer
        c.fillStyle=shades[idx+2];c.globalAlpha=min(.91,shine)
        c.beginPath()
        c.moveTo(x-half,y);c.quadraticCurveTo(x+cx-half,y-cy,x+dx,y-dy)
        c.quadraticCurveTo(x+cx+half,y-cy,x+half,y);c.fill()
        if(b.tip||b.lit||turn>.04||shimmer>.165){
          const a=clamp((.12+sheen*.35)*reflection+(b.tip?.19:0)+turn*(.69+.16*reflection)+shimmer*.64)
          c.fillStyle=bright?'#a7cfe8':b.lit?'#fff6bf':'#bfd889'
          c.globalAlpha=a*(1-.51*z)
          c.beginPath()
          const count=turn>.04?tuftSize:shimmer>.245?4:1
          for(let j=0;j<count;j+=3){
            const l=b.leaves[j],q=l.q
            const sx=x+l.s,sy=y+l.y
            const tx=(dx+l.x+toss*(q-.83))*q,ty=dy*q,mx=(cx+l.x*.25)*q,my=cy*q
            // The upper portion of the same quadratic curve.
            const k=.44+.19*l.width,m=1-k
            c.moveTo(sx+2*k*m*mx+k*k*tx-.26,sy-2*k*m*my-k*k*ty)
            c.quadraticCurveTo(sx+mx*m+tx*k-.52,sy-my*m-ty*k,sx+tx,sy-ty)
            c.quadraticCurveTo(sx+mx*m+tx*k+.44,sy-my*m-ty*k,sx+2*k*m*mx+k*k*tx+.26,sy-2*k*m*my-k*k*ty)
          }
          c.fill()
        }
        if(b.tip){
          // Fine oat-like seed heads catch the moving light. Their axes
          // follow the tangent of the same blade that supports them.
          const flick=tip+.14*ripple+.25*(b.flutter-b.bow)
          const len=min(8.2,length*.17)
          const tx=x+dx,ty=y-dy,fx=sin(flick)*len,fy=-cos(flick)*len
          if(len>1.65){
            c.fillStyle=bright?'#c3e8fa':'#ffe2a1'
            c.globalAlpha=(.26+.31*reflection+.32*shimmer+.26*touch)*(1-.38*z)
            c.beginPath()
            for(let j=0;j<5;j++){
              const side=j%2===0?-1:1,u=j*.17
              const sx=tx+fx*u,sy=ty+fy*u
              const ax=sx+fx*.45-side*fy*.17,ay=sy+fy*.45+side*fx*.17
              c.moveTo(sx,sy)
              c.quadraticCurveTo(sx+fx*.23-fy*.11,sy+fy*.23+fx*.11,ax,ay)
              c.quadraticCurveTo(sx+fx*.23+fy*.11,sy+fy*.23-fx*.11,sx,sy)
            }
            c.fill()
          }
          const brushed=brisk&&touch>.36
          const windy=!footer&&swell>.73&&flex>.4&&t>nextAirborne&&z<.58
          if((brushed||windy)&&t>nextSeed&&seeds.length<7){
            seeds.push({x:tx+fx,y:ty+fy,t,v:brushed?b.bend*44:26+phase*3,
              phase,span:brushed?1.26+.4*bias:1.94+.56*bias})
            nextSeed=t+.105+.108*bias
            if(windy)nextAirborne=t+3.7+phase*.44
          }
        }
      }
      for(let i=seeds.length-1;i>=0;i--){
        const s=seeds[i],age=t-s.t,u=age/s.span
        if(u>=1){seeds.splice(i,1);continue}
        const launch=1-exp(-age*4.1)
        const x=s.x+s.v*launch+age*24+3*sin(age*5+s.phase)*launch
        const y=s.y-(24+abs(s.v)*.42)*launch+u*u*43+3*sin(5*age)*launch
        c.save()
        c.translate(x,y);c.rotate(.6*sin(s.phase+6*age)+s.v*.007)
        c.globalAlpha=min(1,u*11)*(1-u*u)*.84
        c.fillStyle=night||lamps[1].power>lamps[0].power?'#b0d8fb':'#fff3bd'
        c.beginPath();c.ellipse(0,0,.68,1.8,0,0,PI*2);c.fill()
        c.strokeStyle=c.fillStyle;c.lineWidth=.41
        c.beginPath()
        for(let k=-2;k<=2;k++){
          c.moveTo(0,-1);c.quadraticCurveTo(k*.28,-3,k*1.25,-4.65+.24*abs(k))
        }
        c.stroke();c.restore()
      }
      c.globalCompositeOperation='lighter'
      for (const b of motes) {
        const age=(b.offset+t*b.rate)%1
        c.globalAlpha=sin(PI*age)**2*.58
        c.fillStyle=light
        const x=(b.x+age*60+4*sin(t+b.offset*23))%w
        const y=oy+16-age*(night?57:75)
        c.beginPath();c.arc(x,y,b.size,0,PI*2);c.fill()
      }
      // Only the static figure needs an occlusion mask.
      if(figure)return
      c.globalCompositeOperation='destination-out'
      c.globalAlpha=1;c.fillStyle='#000'
      const [cx,top,bottom,r]=figure||[px,py,feet,pw]
      c.beginPath();c.ellipse(cx,(top+bottom)*.5,r*.65,(bottom-top)*.55,0,0,PI*2);c.fill()
    }
    return {w,h,draw(c,t,wind={x:w*.5,y:h*.4,power:0},charge=-1,figure,sky) {
      c.save()
      // The near ridge occludes the lower folds of the dusk sails.
      if (night) {
        c.beginPath();c.moveTo(0,0);c.lineTo(0,313)
        c.bezierCurveTo(190,324,260,293,430,313)
        c.bezierCurveTo(620,345,900,305,1170,291)
        c.lineTo(w,0);c.closePath();c.clip()
      }
      if(!footer)illuminate(c,sky)
      silk(c,t,wind,charge)
      glass(c,t,wind,charge)
      glow(c,ox,oy,w*.09,light,.13+.06*sin(t*1.27)+.41*exp(-8*charge*charge),w*.056)
      if (wind.power>.01&&wind.y<oy) glow(c,wind.x,min(oy,wind.y),w*.11,night?light:colours[Math.min(5,Math.floor(clamp(wind.x/w)*6))],wind.power*.20)
      c.restore()
      grass(c,t,wind,charge,figure)
      c.globalAlpha=1;c.globalCompositeOperation='source-over'
    }}
  }
  // Reuse this file as a dedicated renderer. The page supplies one frame at a
  // time, so an expensive draw can never build up a queue behind the scroll.
  if (typeof document==='undefined') {
    let c, model, key
    self.onmessage=({data})=>{
      if (data.surface) {
        c=data.surface.getContext('2d')
        if (!c) throw Error('No 2D surface')
        return
      }
      if (data.layout) {
        const {kind,width,height,transform}=data.layout
        if (key!==kind) { model=painter(kind,true,true);key=kind }
        if(c.canvas.width!==width)c.canvas.width=width
        if(c.canvas.height!==height)c.canvas.height=height
        c.setTransform(...transform)
        return
      }
      const start=performance.now()
      c.clearRect(-2,-2,model.w+4,model.h+4)
      model.draw(c,data.time,data.wind,data.phase)
      self.postMessage(performance.now()-start)
    }
    return
  }
  const rendererURL=document.currentScript?.src
  function attach(host,hero,signal) {
    if (!host) return
    let canvas=document.createElement('canvas')
    let c=hero?canvas.getContext('2d'):null
    if (hero&&!c) return
    canvas.className='caustics'
    canvas.setAttribute('aria-hidden','true')
    host.append(canvas)
    const wrap=host.parentElement
    const play=document.createElement('button')
    play.type='button'
    play.className=hero?'light-play':'light-play dusk-play'
    play.setAttribute('aria-label','Send a pulse through the light')
    play.innerHTML='<span>Play the light</span>'
    wrap.insertBefore(play,wrap.querySelector(hero?'.hero-copy':'.foot-row'))
    const brush={active:false,x:0,y:0,oldX:0,oldY:0,r:1}
    const wind={x:0,y:0,power:0,brush}
    let model,kind,w,h,dx,dy,scale,density,aimX=0,aimY=0,impulse=0,pulse=-5
    const cadence=1000/(hero?30:24)
    let time=0,frame=0,last=0,visible=false,elapsed=0,delay=cadence,dirty=true
    let renderer=null,busy=false,failed=false,scrollTimer=0,startTimer=0
    function rendered(cost) {
      busy=false
      if (!hero && !canvas.classList.contains('painted')) {
        clearTimeout(startTimer)
        canvas.classList.add('painted')
      }
      delay=mix(delay,min(85,max(cadence,cost*1.8)),.12)
    }
    function fallback() {
      clearTimeout(startTimer)
      renderer?.terminate()
      renderer=null
      if (failed||signal.aborted) return
      failed=true;busy=false
      // A transferred canvas can't be reclaimed. Swap in a local surface.
      const local=document.createElement('canvas')
      local.className='caustics'
      local.setAttribute('aria-hidden','true')
      canvas.replaceWith(local)
      canvas=local
      c=canvas.getContext('2d')
      kind=null
      if (c) refresh()
      else play.hidden=true
    }
    function setupRenderer() {
      if (hero||c||renderer||failed) return
      if (rendererURL && location.protocol!=='file:' && window.Worker && canvas.transferControlToOffscreen) {
        try {
          renderer=new Worker(rendererURL,{name:'White Light dusk'})
          renderer.onmessage=event=>rendered(event.data)
          renderer.onerror=renderer.onmessageerror=fallback
          const surface=canvas.transferControlToOffscreen()
          renderer.postMessage({surface},[surface])
          startTimer=setTimeout(fallback,3500)
          return
        } catch { fallback();return }
      }
      c=canvas.getContext('2d')
      if (!c) { failed=true;play.hidden=true }
    }
    const on=(target,event,callback)=>target.addEventListener(event,callback,{signal,passive:true})
    const portrait=matchMedia('(max-aspect-ratio:4/5)')
    const source=host.querySelector('img')
    let metered,photo
    const weather=hero&&window.WhiteLightWeather?.(host,source,signal)
    const hillside=hero&&window.WhiteLightHillside?.(host,source,signal)
    const sun=hero&&wrap.querySelector('.celestial.sun')
    const moon=hero&&wrap.querySelector('.celestial.moon')
    const swallows=hero&&window.WhiteLightFlock?.(wrap,signal)
    if(hero)time=wrap.sunlight?.resume?.landscape||0
    const light=hero?null:host.querySelector('.daybreak')
    function layout() {
      w=host.clientWidth;h=host.clientHeight
      if (!w || !h) return
      const next=hero?(portrait.matches?'mobile':'field'):(wrap.classList.contains('day')?'field':'dusk')
      setupRenderer()
      if (!c&&!renderer) return
      const compact=!hero || w<=720
      const useDay=!hero && next==='field'
      const align=useDay ? getComputedStyle(light).backgroundPosition : getComputedStyle(source).objectPosition
      const [xp,yp]=(align||'50% 50%').split(' ').map(parseFloat)
      if(hero&&source.complete&&source.naturalWidth&&photo!==source.currentSrc){
        photo=source.currentSrc
        metered=meter(source)
      }
      brush.active=false
      if(weather)weather.layout(scenes[next],w,h)
      if(hillside)hillside.layout(next==='mobile',w,h,xp,yp)
      if(swallows)swallows.layout()
      const sh=next+(compact?'small':'')
      if (kind!==sh) {
        model=renderer?scenes[next]:painter(next,compact,!hero)
        kind=sh
        aimX=wind.x=model.w*.5; aimY=wind.y=model.h*.43
        wind.power=0;impulse=0
      }
      scale=max(w/model.w,h/model.h)
      dx=(w-model.w*scale)*(Number.isFinite(xp)?xp:50)/100
      dy=(h-model.h*scale)*(Number.isFinite(yp)?yp:50)/100
      // The photographic base stays full size. Bound only the translucent light layer.
      density=hero?min(window.devicePixelRatio||1,compact?1.65:1.25,1600/w,1280/h)
        :min(window.devicePixelRatio||1,1.25,1100/w,580/h)
      const width=Math.round(w*density),height=Math.round(h*density)
      const transform=[scale*density,0,0,scale*density,dx*density,dy*density]
      if (renderer) renderer.postMessage({layout:{kind:next,width,height,transform}})
      else {
        if(canvas.width!==width)canvas.width=width
        if(canvas.height!==height)canvas.height=height
        c.setTransform(...transform)
      }
      dirty=false
    }
    // No idle animation clocks for hidden pages, off-screen art, or the folded hero.
    const eligible=()=>visible && !document.hidden && !signal.aborted && !scrollTimer &&
      !document.documentElement.classList.contains('nav-open') &&
      !(failed&&!c) && (!hero || window.scrollY<(h||host.clientHeight)*.37)
    function request() {
      if (!frame && eligible()) frame=requestAnimationFrame(loop)
    }
    function loop(timestamp) {
      frame=0
      if(!eligible()){last=0;return}
      request()
      const dt=last?min(70,timestamp-last):34
      last=timestamp
      elapsed+=dt
      if(busy || (elapsed+1<delay && !dirty)) return
      const begin=performance.now()
      if(dirty)layout()
      if(!model)return
      elapsed=max(0,elapsed-delay)
      if(elapsed>delay)elapsed=0
      const delta=lastDraw?min(.087,(timestamp-lastDraw)*.001):.033
      lastDraw=timestamp
      time+=delta
      if(hero)wrap.landscapeTime=time
      const follow=1-exp(-delta*3.5)
      wind.x+=(aimX-wind.x)*follow;wind.y+=(aimY-wind.y)*follow
      wind.power+=(impulse-wind.power)*follow
      impulse*=exp(-delta*1.3)
      if(brush.active){
        brush.oldX=brush.x;brush.oldY=brush.y
        brush.x=brush.toX;brush.y=brush.toY
      }
      const age=(time-pulse)/3.25,phase=age<1.35?(.12*age+.88*age*age*(3-2*min(age,1))):-1
      if (renderer) {
        busy=true
        renderer.postMessage({time,wind,phase})
      } else {
        c.clearRect(-2,-2,model.w+4,model.h+4)
        const sky=hero&&wrap.skyLight
        if(sky)Object.assign(sky,{dx,dy,scale,meter:metered})
        if(sky&&weather)weather.update(time,sky)
        model.draw(c,time,wind,phase,hillside?hillside.draw(time,sky):undefined,sky)
        if(sky){
          if(weather)weather.draw(c,time,sky)
          for(const [el,lamp] of [[sun,sky.sun],[moon,sky.moon]]){
            if(el.hidden)continue
            for(const k of ['transmission','bloom','scatter']){
              const value=lamp[k].toFixed(3)
              if(lamp[k+'CSS']===value)continue
              el.style.setProperty('--'+k,value)
              lamp[k+'CSS']=value
            }
          }
        }
        if(swallows)swallows.draw(time,sky)
        rendered(performance.now()-begin)
      }
    }
    let lastDraw=0
    const refresh=()=>{dirty=true;request()}
    const observeSize=new ResizeObserver(refresh)
    observeSize.observe(host)
    let observer,fade
    if (window.IntersectionObserver) {
      observer=new IntersectionObserver(entries=>{
        visible=entries[entries.length-1].isIntersecting
        if(visible) refresh()
      })
      observer.observe(host)
    } else {
      const check=()=>{
        const box=host.getBoundingClientRect()
        visible=box.bottom>0 && box.top<window.innerHeight
        request()
      }
      on(window,'scroll',check)
      check()
    }
    function respond(e,press) {
      if (!press && e.pointerType==='touch')return
      if (press && !hero) {
        clearTimeout(scrollTimer);scrollTimer=0
        if (!model && eligible()) layout()
      }
      if (!model || !eligible())return
      const box=host.getBoundingClientRect()
      const keyboard=press&&!e.detail
      aimX=keyboard?model.w*.61:(clamp((e.clientX-box.left)/box.width)*w-dx)/scale
      aimY=keyboard?model.h*.4:(clamp((e.clientY-box.top)/box.height)*h-dy)/scale
      impulse=press?1.04:brush.active?0:1
      if (press) pulse=time
      request()
    }
    const releaseGrass=()=>{brush.active=false}
    // A finger can comb the exposed grass. Never capture it or prevent
    // scrolling, text selection, a second finger or a time-dial gesture.
    function stroke(e){
      if(!model||!eligible()||e.target.closest('.sky-clock,.time-dial'))return releaseGrass()
      if(e.pointerType==='touch'&&(!e.isPrimary||!play.contains(e.target)))return releaseGrass()
      const box=host.getBoundingClientRect()
      const x=((e.clientX-box.left)*w/box.width-dx)/scale
      const y=((e.clientY-box.top)*h/box.height-dy)/scale
      const ridge=scenes[hero?(portrait.matches?'mobile':'field'):(wrap.classList.contains('day')?'field':'dusk')].origin[1]
      if(y<ridge-3||y>model.h+4||e.clientY>box.bottom)return releaseGrass()
      brush.r=min(108,max(58,112/scale))
      if(!brush.active){
        const l=max(1,Math.hypot(e.movementX,e.movementY))
        const f=min(1,l/24)*brush.r*.37/l
        brush.x=x-e.movementX*f;brush.y=y-e.movementY*f
      }
      brush.active=true;brush.toX=x;brush.toY=y
    }
    on(wrap,'pointerdown',e=>{if(e.pointerType==='touch')stroke(e)})
    on(wrap,'pointermove',stroke)
    on(wrap,'pointercancel',releaseGrass)
    on(wrap,'pointerleave',releaseGrass)
    on(window,'blur',releaseGrass)
    on(window,'scroll',releaseGrass)
    on(wrap,'pointermove',e=>{if(play.contains(e.target))respond(e,false)})
    on(play,'click',e=>respond(e,true))
    on(window,'resize',refresh)
    on(portrait,'change',refresh)
    on(source,'load',refresh)
    on(document,'visibilitychange',request)
    on(document,'white-light:menu',request)
    let swap
    if (hero) on(window,'scroll',request)
    else {
      // Keep the last frame while the compositor moves the landscape. Never
      // compete with scrolling, including the inertial tail of a wheel gesture.
      on(window,'scroll',()=>{
        if (!visible) return
        clearTimeout(scrollTimer)
        scrollTimer=setTimeout(()=>{scrollTimer=0;request()},135)
      })
      swap=new MutationObserver(()=>{
        canvas.classList.add('changing')
        clearTimeout(fade)
        fade=setTimeout(()=>{
          refresh()
          canvas.classList.remove('changing')
        },435)
      })
      swap.observe(wrap,{attributes:true,attributeFilter:['class']})
    }
    signal.addEventListener('abort',()=>{
      observer?.disconnect();observeSize.disconnect();swap?.disconnect()
      cancelAnimationFrame(frame);clearTimeout(fade)
      clearTimeout(startTimer);clearTimeout(scrollTimer)
      renderer?.terminate()
      canvas.remove();play.remove()
      if(hero)for(const el of [sun,moon])for(const k of ['transmission','bloom','scatter']){
        el.style.removeProperty('--'+k)
        const lamp=wrap.skyLight?.[el===sun?'sun':'moon']
        if(lamp)delete lamp[k+'CSS']
      }
    },{once:true})
  }
  window.WhiteLightPanels=phone=>scenes[phone?'mobile':'field']
  window.WhiteLightSky=(hero,signal)=>{
    if (hero) attach(hero.querySelector('picture'),true,signal)
    attach(document.querySelector('footer .horizon'),false,signal)
  }
})()
