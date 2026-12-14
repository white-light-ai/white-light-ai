/* White Light AI / The same light, from one frame to the next.
   Lenis owns wheel inertia. Motion samples native scroll and springs.
   Everything is reversible. Page height and text flow never depend on animation. */
(() => {
  'use strict'
  const root = document.documentElement
  const M = window.Motion
  if (!M?.scroll || !window.Lenis || !window.ResizeObserver) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')
  const media = matchMedia('print')
  const mix = (a,b,t) => a + (b-a)*t
  const unit = n => Math.max(0,Math.min(1,n))
  const ramp = (a,b,x) => unit((x-a)/(b-a))
  const ease = (a,b,x) => {
    const t = ramp(a,b,x)
    return t*t*(3-2*t)
  }
  const move = (x,y,scale=1) => 'translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) scale('+scale.toFixed(5)+')'
  const all = (query,within=document) => [...within.querySelectorAll(query)]
  const find = query => document.querySelector(query)
  let paused = false
  try { paused = localStorage.getItem('wl.motion') === 'off' } catch {}
  let stop, page
  function connect() {
    page?.abort()
    page = new AbortController()
    const button = find('.motion-switch')
    function start() {
      stop?.()
      stop = null
      const active = !paused && !reduced.matches && !media.matches
      root.classList.toggle('kinetic',active)
      root.classList.toggle('still',!active)
      document.dispatchEvent(new CustomEvent('white-light:motion',{detail:active}))
      if (button) {
        button.hidden = reduced.matches || media.matches
        button.textContent = active ? 'Motion on' : 'Motion off'
        button.setAttribute('aria-pressed',String(active))
      }
      if (!active) return
      const lifetime = new AbortController()
      stop = () => lifetime.abort()
      try {
        mount(lifetime.signal)
      } catch (error) {
        stop()
        root.classList.remove('kinetic')
        if (button) button.hidden = true
        console.warn('Using native scroll.',error)
      }
    }
    button?.addEventListener('click',() => {
      paused = !paused
      try { localStorage.setItem('wl.motion',paused ? 'off' : 'on') } catch {}
      start()
    },{signal:page.signal})
    for (const q of [reduced,media,mouse]) q.addEventListener('change',start,{signal:page.signal})
    start()
  }

  function mount(signal) {
    const listen = (node,event,fn) => node.addEventListener(event,fn,{signal,passive:true})
    const cleanup = fn => signal.addEventListener('abort',fn,{once:true})
    const sheet = find('.sheet')
    // Direct touch and pinch-zoom stay under browser control.
    const wheel = new Lenis({
      autoRaf:true, lerp:.068, syncTouch:false, anchors:false, stopInertiaOnNavigate:true,
      virtualScroll:({event}) => !event.ctrlKey && !event.metaKey && !event.shiftKey
    })
    cleanup(() => wheel.destroy())
    const interrupt = () => {
      if (wheel.isScrolling === 'smooth') wheel.reset()
    }
    listen(document,'keydown',event => {
      if (['Tab','Home','End',' ','PageUp','PageDown','ArrowUp','ArrowDown'].includes(event.key)) interrupt()
    })
    listen(document,'focusin',interrupt)
    listen(window,'pagehide',interrupt)
    listen(window,'pageshow',event => { if (event.persisted) wheel.resize() })
    const scenes = [], watched = new Set([sheet]), saved = new Map()
    // Capture only styles owned by these scenes. Timelines can be detached mid-scroll.
    function style(node) {
      if (!saved.has(node)) saved.set(node,node.getAttribute('style'))
      return node.style
    }
    cleanup(() => {
      for (const [node,old] of saved) {
        if (old == null) node.removeAttribute('style')
        else node.setAttribute('style',old)
      }
    })
    const temp = (tag,cls,parent) => {
      const node = document.createElement(tag)
      node.className = cls
      node.setAttribute('aria-hidden','true')
      parent.append(node)
      cleanup(() => node.remove())
      return node
    }
    function spring(initial,update) {
      const value = M.springValue(initial,{stiffness:195,damping:25,mass:.68,restDelta:.001})
      const unbind = value.on('change',update)
      cleanup(() => { unbind(); value.destroy() })
      return value
    }
    function add(target,render,measure) {
      watched.add(target)
      scenes.push({target,render,measure})
    }

    // The landscape folds into the exact rectangle occupied by the palm in the sentence.
    // Crop instead of stretching either picture. The oblique cut follows the glass in the sky.
    const hero = find('.hero')
    if (hero) {
      const landscape = hero.querySelector('picture'), inset = find('.inset')
      const photo = style(landscape), copy = style(find('.hero-copy'))
      const heading = style(find('.statement h2')), small = style(inset.querySelector('img'))
      const dial=style(find('.time-dial'))
      const orb=style(find('.sky-clock'))
      const hand = temp('img','exposure',hero)
      hand.alt = ''
      hand.draggable = false
      hand.src = inset.querySelector('img').src
      hero.classList.add('exposing')
      cleanup(() => hero.classList.remove('exposing'))
      watched.add(inset)
      watched.add(find('.statement'))
      let w,h,end,iw,ih,ix,iy
      add(hero,(offset) => {
        const y = Math.max(0,offset)
        const p = unit(y/end)
        dial.opacity = 1-ease(.025,.14,p)
        dial.visibility = p>=.14?'hidden':'visible' 
        orb.opacity = 1-ease(.02,.14,p)
        orb.transform = move(0,y*.64)
        photo.setProperty('--orbit-visible',orb.opacity)
        orb.visibility = p>=.14?'hidden':'visible'
        if (p >= .945) {
          photo.visibility = hand.style.visibility = 'hidden'
          copy.opacity = '0'
          small.opacity = heading.opacity = '1'
          return
        }
        photo.visibility = 'visible'
        copy.opacity = 1-ease(.045,.234,p)
        copy.transform = move(0,-h*.088*ease(0,.29,p))
        const fold = ease(.155,.932,p)
        const dock = ease(.295,.932,p)
        // Keep a little more landscape in the phone frame until the photographic cut.
        const width = mix(w,iw, w<h ? fold*fold : fold)
        const targetHeight = width*ih/iw
        const heightNow = mix(h,targetHeight,ease(.15,.535,p))
        const x = mix(w/2,ix,dock)
        const cy = mix(h/2 + y*.64,iy,dock)
        const zoom = Math.max(width/w,heightNow/h)
        const cutX = Math.max(0, (w-width/zoom)/2)
        const cutY = Math.max(0, (h-heightNow/zoom)/2)
        // Preserve the horizon in the wide crop of a portrait display.
        const upper = cutY*1.34
        photo.transform = move(x-w*zoom/2,cy-heightNow/2-upper*zoom,zoom)
        photo.clipPath = 'inset('+upper+'px '+cutX+'px '+(2*cutY-upper)+'px)'
        const sweep = ease(.54,.793,p)
        hand.style.visibility = sweep ? 'visible' : 'hidden'
        if (sweep) {
          hand.style.height = w*ih/iw+'px'
          hand.style.transform = move(x-width/2,cy-targetHeight/2,width/w)
          const edge = 100-128*sweep
          hand.style.clipPath = 'polygon('+(edge+28)+'% 0,100% 0,100% 100%,'+edge+'% 100%)'
          if (sweep === 1) photo.visibility = 'hidden'
        }
        const settle = ease(.788,.945,p)
        heading.opacity = settle
        small.opacity = 0
      },(rect,scroll,view) => {
        const to = inset.getBoundingClientRect()
        w = rect.width; h = rect.height
        iw = to.width; ih = to.height
        ix = to.left-rect.left+iw/2; iy = to.top-rect.top+ih/2
        end = Math.max(h*.62,Math.min(h,iy-view*.285))
      })
    }

    window.WhiteLightSky?.(hero,signal)
    for (const figure of all('.studio-lead figure,.spectrum figure,.lead-figure,.opening')) {
      const img = style(figure.querySelector('img'))
      const planes = figure.closest('.spectrum')
      const surface = style(figure)
      add(figure,(y,h,v) => {
        const t = unit((y+v)/(v+h))
        img.transform = move(0,h*(t-.5)*.134,1.078)
        if (planes) {
          const inView = ease(.01,.44,t)
          surface.clipPath = inView===1 ? 'none' : paneMask(inView)
        }
      })
    }
    function paneMask(t) {
      const points = ['0% 100%']
      for (let i=0;i<7;i++) {
        const top = 95*(1-ease(i*.067,.59+i*.067,t))+'%'
        points.push((i*100/7)+'% '+top,((i+1)*100/7)+'% '+top)
      }
      return 'polygon('+points.join(',')+',100% 100%)'
    }

    // Give each Journal image the weight of a printed sleeve. Keep the list view flat.
    const gallery = find('.editions')
    const rows = all('.edition,.brief')
    for (const [index,row] of rows.entries()) {
      watched.add(row)
      const frame = row.querySelector('figure')
      const sleeve = style(frame)
      const face = style(frame.querySelector('img'))
      const sign = index%2 === 0 ? -1 : 1
      let rest = 0, rx = 0, ry = 0, list = false
      const draw = () => {
        const lift = 1-rest
        if (list || (lift===0 && !rx && !ry)) {
          sleeve.transform = ''
          face.translate = ''
          return
        }
        sleeve.transform = 'perspective(1200px) translateY('+(lift*6)+'%) rotateX('+(-ry*5+lift*5)+'deg) rotateY('+(rx*6)+'deg) rotateZ('+(sign*lift*3)+'deg)'
        face.translate = (rx*-.95)+'% '+(ry*-.95)+'%'
      }
      // Use the link's stable bounds. Its artwork is free to rotate inside them.
      add(row,(y,h,v) => {
        rest = ease(0,Math.min(v*.42,h*.9),v+y)
        draw()
      },() => { list = gallery?.dataset.view==='list' })
      if (!mouse.matches) continue
      const horizontal = spring(0,n => { rx=n; draw() })
      const vertical = spring(0,n => { ry=n; draw() })
      listen(row,'pointermove',e => {
        if (list || e.pointerType==='touch') return
        const b = row.getBoundingClientRect()
        horizontal.set(2*unit((e.clientX-b.left)/b.width)-1)
        vertical.set(2*unit((e.clientY-b.top)/b.height)-1)
      })
      const leave = () => { horizontal.set(0); vertical.set(0) }
      listen(row,'pointerleave',leave)
      listen(row,'pointercancel',leave)
    }

    // The hand-set mastheads roll into register, then yield individually under the pointer.
    for (const box of all('.end-mark,.journal-head h1')) {
      const letters = box.querySelector('text')
      const base = letters.getAttribute('y'), n = letters.textContent.length
      const foot = box.classList.contains('end-mark')
      const surface = foot ? style(box.querySelector('svg')) : null
      let scroll = 0, x = .5, pressure = 0, previous = -1, left = 0, width = 1
      let pointerFrame = 0
      const draw = () => {
        pointerFrame=0
        const line = []
        for (let i=0;i<n;i++) {
          const k = i/(n-1)
          const lane = foot ? 0 : ease(k*.24,.76+k*.24,scroll)
          const spring = Math.exp(-Math.pow((k-x)*6,2))*pressure
          const offset = -95*lane - 13*spring
          line.push((Number(base)+offset).toFixed(2))
        }
        const value=line.join(' ')
        if (letters.getAttribute('y')!==value) letters.setAttribute('y',value)
      }
      const schedule=()=>{ if(!pointerFrame) pointerFrame=requestAnimationFrame(draw) }
      add(box,(y,h,v) => {
        scroll = foot ? unit((y+v)/(h*.98)) : unit((y+1)/h)
        if (previous===scroll) return
        previous=scroll
        // Lift the entire imprint as one layer. Only actual pointer gestures
        // change glyph positions, and two springs share one write per frame.
        if (foot) {
          const rest=1-ease(.02,.96,scroll)
          surface.transform=rest?'translate3d(0,'+(100*rest).toFixed(2)+'%,0)':'none'
        } else schedule()
      },rect=>{left=rect.left;width=Math.max(1,rect.width)})
      cleanup(() => {cancelAnimationFrame(pointerFrame);letters.setAttribute('y',base)})
      if (!mouse.matches) continue
      const push = spring(0,n => { pressure=n; schedule() })
      const cursor = spring(.5,n => { x=n; schedule() })
      listen(box,'pointermove',e => {
        cursor.set(unit((e.clientX-left)/width))
        push.set(1)
      })
      listen(box,'pointerleave',() => push.set(0))
    }

    const horizon = find('.horizon')
    if (horizon) {
      const art = style(horizon)
      add(horizon.parentElement,(y,h,v)=>{
        const progress = ease(0,Math.min(h,v),y+v)
        art.transform = 'scale('+(1+.085*(1-progress))+')'
      })
    }

    const article = find('.prose')
    if (article) {
      const line = temp('div','reader-line',sheet)
      add(article,(y,h,v) => {
        line.style.transform = 'scaleX('+ramp(-.55*v,h-.72*v,y)+')'
      })
    }

    // All layout reads happen together on resize or content changes. One scroll clock
    // drives all writes, including jumps via the scrollbar, keyboard and native touch.
    let height, scheduled = 0
    const paint = y => {
      for (const scene of scenes) {
        const local = Math.max(-height,Math.min(scene.height,y-scene.top))
        if (scene.previous === local) continue
        scene.previous = local
        scene.render(local,scene.height,height)
      }
    }
    const measure = () => {
      scheduled = 0
      if (signal.aborted) return
      const y = window.scrollY
      height = document.documentElement.clientHeight || innerHeight
      for (const scene of scenes) {
        const rect = scene.target.getBoundingClientRect()
        const rawHeight = scene.target.offsetHeight || rect.height
        scene.top = rect.top+y+(rect.height-rawHeight)*.5
        scene.height = rawHeight
        scene.previous = null
        scene.measure?.(rect,y,height)
      }
      paint(y)
    }
    const refresh = () => {
      if (!scheduled && !signal.aborted) scheduled = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(refresh)
    for (const target of watched) observer.observe(target)
    listen(window,'resize',refresh)
    listen(window,'pageshow',refresh)
    sheet.addEventListener('toggle',refresh,{capture:true,signal})
    if (gallery) {
      const views = new MutationObserver(refresh)
      views.observe(gallery,{attributes:true,attributeFilter:['data-view']})
      cleanup(() => views.disconnect())
    }
    document.fonts?.ready.then(refresh)
    measure()
    // Lenis updates the frame immediately during wheel input. Motion also covers
    // drags of the scrollbar, anchors, keyboard scrolling and inertial touch.
    wheel.on('scroll',instance => {
      if (instance.isScrolling === 'smooth') paint(instance.actualScroll)
    })
    const unbind = M.scroll((progress,info) => {
      if (!signal.aborted && wheel.isScrolling !== 'smooth') paint(info.y.current)
    })
    cleanup(() => {
      cancelAnimationFrame(scheduled)
      observer.disconnect()
      unbind()
    })
  }

  connect()
  // Changes made on a later page must also apply to a restored document.
  function syncPreference(){
    let next=paused
    try { next=localStorage.getItem('wl.motion')==='off' } catch {}
    if(next===paused)return
    paused=next
    connect()
  }
  window.addEventListener('pagereveal',syncPreference)
  window.addEventListener('pageshow',e=>{if(e.persisted)syncPreference()})
  document.addEventListener('white-light:page',connect)
})()
