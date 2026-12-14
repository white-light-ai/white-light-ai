/* Shared navigation, lighting controls and reading preferences. */
(() => {
  const root = document.documentElement
  root.classList.add('js')
  const mobile = window.matchMedia('(max-width:680px)')
  let oldEvents
  let day = false
  let saved = new Set()
  function readSaved() {
    try {
      const value = JSON.parse(localStorage.getItem('wl.reading')||'[]')
      if (Array.isArray(value)) saved = new Set(value)
    } catch {}
  }
  readSaved()
  function setup() {
    oldEvents?.abort()
    const {signal} = oldEvents = new AbortController()
    const on = (target, type, fn) => target?.addEventListener(type, fn, {signal})
    const nav = document.querySelector('#primary')
    const menu = document.querySelector('.toggle')
    const header = menu.closest('header')
    // Use one link, in reading order, at both breakpoints. On a phone it
    // stays in the masthead even while the rest of the navigation is closed.
    const ideas=header.querySelector('.idea-link')
    const join=header.querySelector('.join-link')
    const name=header.querySelector('.name')
    function placeIdeas(){
      if(mobile.matches){
        name.before(menu)
        nav.before(ideas,join)
      }else{
        name.after(menu)
        nav.append(ideas,join)
      }
    }
    placeIdeas()
    const opened = () => menu.getAttribute('aria-expanded') === 'true'
    const behind = new Set()
    // Keep the existing top row in place. Only the artwork and links overlay the page.
    function show(open,restore=false){
      const wasOpen=opened()
      if(open && (!mobile.matches || wasOpen))return
      root.classList.toggle('nav-open',open)
      if(wasOpen!==open)document.dispatchEvent(new Event('white-light:menu'))
      header.classList.toggle('menu-open',open)
      nav.classList.toggle('visible',open)
      nav.inert=mobile.matches && !open
      menu.setAttribute('aria-expanded',String(open))
      menu.setAttribute('aria-label',open?'Close menu':'Menu')
      if(open){
        window.Lenis?.get?.(root)?.reset()
        header.setAttribute('data-lenis-prevent','')
        header.setAttribute('role','dialog')
        header.setAttribute('aria-modal','true')
        header.setAttribute('aria-label','Site navigation')
        for(let node=header;node && node!==document.body;node=node.parentElement){
          for(const el of node.parentElement.children){
            if(el!==node && el instanceof HTMLElement && !el.inert && !el.matches('script,style,.page-fold,.light-cursor')){
              behind.add(el)
              el.inert=true
            }
          }
        }
        menu.focus({preventScroll:true})
      }else if(wasOpen){
        header.removeAttribute('data-lenis-prevent')
        header.removeAttribute('role')
        header.removeAttribute('aria-modal')
        header.removeAttribute('aria-label')
        for(const el of behind)el.inert=false
        behind.clear()
        if(restore && mobile.matches)menu.focus({preventScroll:true})
      }
    }
    on(menu,'click',()=>show(!opened(),true))
    on(header,'click',e=>{
      if(!opened())return
      const link=e.target.closest('a')
      if(!link){
        if(!e.target.closest('.toggle'))show(false,true)
        return
      }
      // Hold the scene during the page fold so the old page never flashes through.
      if(link.hash==='#top' || link.origin!==location.origin || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)show(false)
    })
    on(document,'keydown',e=>{
      if(!opened())return
      if(e.key==='Escape'){
        e.preventDefault()
        e.stopImmediatePropagation()
        show(false,true)
      }
      if(e.key==='Tab'){
        const first=menu, last=nav.lastElementChild
        if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus()}
      }
    })
    on(mobile,'change',()=>{placeIdeas();show(false)})
    on(window,'pageshow',e=>{if(e.persisted)show(false)})
    show(false)
    const sky = document.querySelector('.sky-swap')
    const footer = document.querySelector('footer')
    if (sky) {
      const setLight = () => {
        if (day) footer.classList.add('has-day')
        footer.classList.toggle('day',day)
        sky.querySelector('span').textContent = day ? 'Switch to dusk' : 'Switch to daylight'
      }
      sky.hidden=false
      setLight()
      on(sky,'click',()=>{day=!day;setLight()})
    }
    const shelf = document.querySelector('.editions')
    const saves = [...document.querySelectorAll('[data-save]')]
    let filter = 'all'
    const filterButtons = [...document.querySelectorAll('[data-shelf]')]
    const empty = document.querySelector('.empty-shelf')
    const storyRows = [...document.querySelectorAll('[data-essay]')]
    const notice = document.querySelector('[data-save-status]')
    const refresh = () => {
      for (const button of saves) {
        const selected = saved.has(button.dataset.save)
        button.hidden = false
        button.setAttribute('aria-pressed',String(selected))
        button.querySelector('span').textContent = selected ? 'Saved' : 'Save'
      }
      if (!shelf) return
      const count = storyRows.filter(row=>saved.has(row.dataset.essay)).length
      document.getElementById('save-count').textContent = count
      for (const button of filterButtons) button.setAttribute('aria-pressed',String(button.dataset.shelf===filter))
      for (const row of storyRows) row.hidden = filter==='saved' && !saved.has(row.dataset.essay)
      empty.hidden = filter==='all' || count>0
      shelf.hidden = !empty.hidden
    }
    const change = fn => {
      if (document.startViewTransition && root.classList.contains('kinetic')) document.startViewTransition(fn)
      else fn()
    }
    for (const button of saves) on(button,'click',()=>{
      const name = button.dataset.save
      const removing = saved.has(name)
      if (removing) saved.delete(name)
      else saved.add(name)
      let message = removing ? 'Removed from your reading list.' : 'Saved in this browser.'
      try { localStorage.setItem('wl.reading', JSON.stringify([...saved])) }
      catch { if (!removing) message = 'Saved for this visit.' }
      refresh()
      if (removing && filter === 'saved') {
        const focus = empty.hidden ? shelf.querySelector('article:not([hidden]) button') : empty.querySelector('button')
        focus?.focus({preventScroll:true})
      }
      notice.textContent = message
    })
    if (shelf) {
      document.querySelector('.shelf-actions').hidden = false
      document.querySelector('.views').hidden = false
      const options = [...document.querySelectorAll('[data-display]')]
      function choose(mode) {
        shelf.dataset.view = mode
        for (const button of options) button.setAttribute('aria-pressed',String(button.dataset.display===mode))
      }
      try { if (sessionStorage.getItem('wl.journal') === 'list') choose('list') } catch {}
      options.forEach(button=>on(button,'click',()=>{
        const mode = button.dataset.display
        if (mode === shelf.dataset.view) return
        change(()=>choose(mode))
        try { sessionStorage.setItem('wl.journal',mode) } catch {}
      }))
      filterButtons.forEach(button=>on(button,'click',()=>{
        if (filter===button.dataset.shelf) return
        change(()=>{ filter = button.dataset.shelf; refresh() })
      }))
      on(empty.querySelector('button'),'click',()=>{
        filter='all'; refresh(); filterButtons[0].focus()
      })
    }
    if (saves.length) {
      refresh()
      const reread = () => { readSaved();refresh() }
      on(window,'pageshow',reread)
      on(window,'storage',e=>{if (e.key==='wl.reading') reread()})
    }
  }
  setup()
  document.addEventListener('white-light:page',setup)
})()
