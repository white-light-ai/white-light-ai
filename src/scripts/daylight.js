// This runs before the picture is parsed so the first frame uses local time.
// Leave the artwork untouched at midday and compose all other hours in sRGB.
(() => {
  const hero = document.currentScript.parentElement
  const curves = hero.querySelectorAll('feFuncR,feFuncG,feFuncB')
  const matrix = hero.querySelector('feColorMatrix')
  const style = hero.style
  const step = (a,b,h) => {
    const t = Math.max(0,Math.min(1,(h-a)/(b-a)))
    return t*t*(3-2*t)
  }
  // Sample the shadow, midtone and highlight response at nine stops per channel.
  // Midnight keeps the luminous glass while the green slopes fall into shadow.
  const night = [
    [1,3,7,12,21,41,86,157,228],
    [2,5,10,19,31,56,112,187,248],
    [11,17,28,48,72,118,178,237,255]
  ]
  const morning = [
    [11,34,81,144,197,230,246,252,255],
    [4,17,39,82,125,162,200,232,255],
    [15,43,89,139,171,190,201,222,246]
  ]
  const evening = [
    [10,31,82,158,209,236,250,254,255],
    [2,10,24,45,82,124,163,213,251],
    [9,24,52,87,112,128,147,178,222]
  ]
  const value = n => n.toFixed(5)
  let timer, previous, exploring=false
  // Restore before the photograph is parsed, even on a slow module load.
  // A fresh visit still begins at the visitor's current local time.
  let resume
  try {
    const visit=window.navigation?.activation?.navigationType||performance.getEntriesByType?.('navigation')[0]?.type
    if(visit==='reload'||visit==='traverse'||visit==='back_forward'){
      const saved=JSON.parse(sessionStorage.getItem('wl.hillside'))
      if(saved && Number.isInteger(saved.minute) && saved.minute>=240 && saved.minute<=1680 &&
        Number.isFinite(saved.position) && saved.position>=0 &&
        Number.isFinite(saved.landscape) && saved.landscape>=0 &&
        ((!saved.running && saved.open) ||
          (localStorage.getItem('wl.motion')!=='off'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)))
        resume=saved
    }
  } catch {}
  function update(){
    clearTimeout(timer)
    if(exploring || (document.hidden && previous!==undefined))return
    const now=new Date()
    if(!document.hidden)timer=setTimeout(update,60025-now.getSeconds()*1000-now.getMilliseconds())
    paint(now.getHours()*60+now.getMinutes())
  }
  hero.sunlight={
    resume,
    get minute(){return previous},
    preview(minute){
      if(!exploring){exploring=true;clearTimeout(timer)}
      paint(minute)
    },
    live(){exploring=false;previous=undefined;update()}
  }
  function paint(minute) {
    if (previous === minute) return
    previous = minute
    const hour = minute/60
    const rise = step(4.75,6.25,hour)
    const daylight = step(6.25,8.5,hour)
    const gold = step(16,18,hour)
    const blue = step(18,20,hour)
    const n = 1-rise+blue, m = rise-daylight, e = gold-blue
    const d = daylight-gold
    const phase = d===1?'day':n>=.8?'night':hour<12?'dawn':'dusk'
    hero.sunlight.tick?.(minute)
    if (hero.dataset.time==='day' && d===1) return
    hero.dataset.time=phase
    style.setProperty('--night',value(n))
    style.setProperty('--morning',value(m))
    style.setProperty('--evening',value(e))
    if (d===1) {
      style.removeProperty('--exposure')
      return
    }
    curves.forEach((channel,i)=>{
      const table = night[i].map((x,j)=>value(d*j/8+(n*x+m*morning[i][j]+e*evening[i][j])/255))
      channel.setAttribute('tableValues',table.join(' '))
    })
    // Add cold reflected light to the meadow and warm atmospheric light at dusk.
    const warmth = .27*m+.51*e
    const sky = .26*n
    matrix.setAttribute('values',[
      1-.08*n,.055*n,warmth,0,0,
      .045*n,1-.07*n,.12*m+.08*e,0,0,
      .07*n,sky,1-.17*n,0,0,
      0,0,0,1,0
    ].map(value).join(' '))
    style.setProperty('--exposure','url("#landscape-exposure")')
  }
  if(resume)hero.sunlight.preview(resume.minute%1440)
  else update()
  window.addEventListener('pageshow',update)
  window.addEventListener('focus',update)
  document.addEventListener('visibilitychange',update)
  window.addEventListener('pagehide',()=>clearTimeout(timer))
})()
