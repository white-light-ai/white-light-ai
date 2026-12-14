(() => {
  const html = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const ready = () => html.classList.contains('kinetic') && !reduced.matches && !!Element.prototype.animate
  const swatches=JSON.parse(document.getElementById('fold-colours').textContent)
  const keyFor = path => path.split('/').pop().replace(/\.html$/,'')||'index'
  // Same-page links are scroll gestures. Start at the current position even
  // if another scroll is in flight, and move keyboard focus only on arrival.
  function glide(anchor='top') {
    const target=document.getElementById(anchor)
    if (!target) return
    const top=anchor==='top' ? 0 : Math.max(0,window.scrollY+target.getBoundingClientRect().top)
    const distance=Math.abs(top-window.scrollY)
    const focus=()=>{
      if (!target.isConnected) return
      const node=anchor==='top' ? document.querySelector('header .name') : target
      node?.focus({preventScroll:true})
    }
    const wheel=window.Lenis?.get?.(html)
    const moving=html.classList.contains('kinetic') && !reduced.matches && distance>1
    wheel?.reset()
    if (!moving || !wheel) {
      window.scrollTo({top,behavior:moving?'smooth':'instant'})
      focus()
      return
    }
    const screens=distance/Math.max(1,window.innerHeight)
    const duration=Math.min(2.5,.84+.60*Math.sqrt(screens))
    wheel.scrollTo(top,{
      duration,
      easing:t=>(1-Math.cos(Math.PI*t))/2,
      onComplete:focus
    })
  }
  window.whiteLightScroll=glide

  // Let the fold settle on the mark before revealing the new page.
  const timing={cover:480,stagger:90,hold:250,reveal:660}
  let serial=0, current=null, timeout=0
  function clear() {
    clearTimeout(timeout)
    if (current) {
      current.remove()
      current=null
    }
  }
  function leaf(key) {
    clear()
    const el=document.createElement('div')
    el.setAttribute('aria-hidden','true')
    el.className='page-fold'
    const [bg,ink]=swatches[key]||swatches.index
    el.style.setProperty('--sheet',bg)
    el.style.setProperty('--print',ink)
    el.innerHTML='<div class="fold-edge"></div><div class="fold-ink"></div><svg viewBox="0 0 54 38"><use href="#light"/></svg>'
    document.body.append(el)
    current=el
    timeout=setTimeout(clear,3800)
    return el
  }
  async function play(el,enter,back=false) {
    const pieces=[...el.children]
    const ease=enter?'cubic-bezier(.46,.04,.31,1)':'cubic-bezier(.48,0,.25,1)'
    const flight=enter?['translateY(104%)','translateY(0%)']:['translateY(0%)',back?'translateY(104%)':'translateY(-104%)']
    const main=enter?timing.cover:timing.reveal
    const pause=enter?0:timing.hold
    const jobs=pieces.slice(0,2).map((node,i)=>node.animate({transform:flight},
      {duration:main,delay:pause+(enter?i:1-i)*timing.stagger,easing:ease,fill:'both'}))
    jobs.push(pieces[2].animate(enter?
      [{transform:'translateY(65px) scale(.7)',opacity:0},{transform:'none',opacity:1}]:
      [{transform:'none',opacity:1},{transform:'translateY('+(back?64:-64)+'px) scale(.94)',opacity:0}],
      {duration:enter?325:310,delay:enter?245:pause,easing:'cubic-bezier(.22,.64,.27,1)',fill:'both'}))
    await Promise.all(jobs.map(job=>job.finished)).catch(()=>{})
  }
  async function through(key,commit) {
    const id=++serial
    if (!ready()) { clear();commit();return }
    window.Lenis?.get?.(html)?.reset()
    let el
    try {
      el=leaf(key)
      await play(el,true)
    } catch { clear() }
    if (id!==serial) return
    commit()
  }
  const reset=()=>{ ++serial;clear() }
  async function reveal(el,traversal=false){
    current=el
    clearTimeout(timeout)
    timeout=setTimeout(clear,3800)
    const visit=window.navigation?.activation
    const back=traversal&&visit?.from?.index>visit?.entry?.index
    try{
      if(traversal){
        // Let the browser keep the outgoing frame over the covered page.
        // On engines without snapshots, play the same reveal directly.
        await new Promise(resolve=>requestAnimationFrame(resolve))
        await window.wlHistoryTransition?.finished?.catch(()=>{})
      }
      if(current===el&&ready())await play(el,false,back)
    }finally{
      if(current===el)clear()
    }
  }
  // Link clicks already have an exit animation. Only give the outgoing
  // snapshot to the browser when its own Back or Forward action is used.
  window.addEventListener('pageswap',e=>{
    e.viewTransition?.ready.catch(()=>{})
    if(!ready()||e.activation?.navigationType!=='traverse')e.viewTransition?.skipTransition()
  })
  let suspended=false
  function restore(){
    if(!suspended)return
    suspended=false
    reset()
    if(ready())reveal(leaf(keyFor(location.pathname)),true).catch(()=>{})
  }
  window.addEventListener('pagereveal',restore)
  window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
  window.addEventListener('pagehide',()=>{
    suspended=true
    ++serial
    clearTimeout(timeout)
  })
  document.addEventListener('white-light:motion',e=>{if(!e.detail)clear()})
  const memory='wl.page'
  // The incoming document painted this layer before parsing the page. Keep the
  // same DOM nodes on screen until the reveal finishes, even with a cold cache.
  const incoming=document.getElementById('wl-arrival')
  if (incoming && !incoming.dataset.history && location.hash) {
    const target=document.getElementById(location.hash.slice(1))
    if (target) {
      const settle=()=>{
        const wheel=window.Lenis?.get?.(html)
        if (wheel) wheel.scrollTo(target,{immediate:true})
        else target.scrollIntoView({behavior:'instant'})
      }
      settle()
      document.fonts?.ready.then(()=>{if(incoming.isConnected) settle()})
    }
  }
  if (incoming) {
    clearTimeout(window.wlArrivalFallback)
    if (!ready()) incoming.remove()
    else reveal(incoming,!!incoming.dataset.history).catch(()=>{})
  }
  document.addEventListener('click',e=>{
    if (e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const link=e.target.closest('a[href]')
    if (!link || link.hasAttribute('download') || (link.target && link.target!=='_self')) return
    const url=new URL(link.href,location.href)
    if (url.origin===location.origin && url.pathname===location.pathname &&
        url.search===location.search && url.hash && document.getElementById(url.hash.slice(1))) {
      e.preventDefault()
      reset()
      if (url.hash!==location.hash) {
        try { history.pushState(null,'',url.hash) } catch {}
      }
      glide(url.hash.slice(1))
      return
    }
    if (!ready()) return
    if (url.protocol!==location.protocol || url.origin!==location.origin ||
        url.pathname===location.pathname ||
        new URL('.',url).href!==new URL('.',location.href).href) return
    const key=keyFor(url.pathname)
    if (!Object.hasOwn(swatches,key)) return
    e.preventDefault()
    through(key,()=>{
      try { sessionStorage.setItem(memory,JSON.stringify({key,time:Date.now()})) } catch {}
      location.assign(url.href)
    })
  })
})()
