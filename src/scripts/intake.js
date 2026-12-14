import {review} from '../data/intake.js'
const form=document.querySelector('.intake form')
if(form){
  const fields=[...form.querySelectorAll('.field input,.field textarea')]
  const status=form.querySelector('.send-status')
  const button=form.querySelector('button[type=submit]')
  const label=button.firstElementChild
  const normal=label.textContent
  const kind=form.dataset.kind
  const result=document.querySelector('.received')
  let busy=false,token=''
  function display(field,message){
    const error=document.getElementById(field.id+'-error')
    field.setAttribute('aria-invalid',String(!!message))
    error.textContent=message||''
    error.hidden=!message
  }
  function invalid(errors){
    for(const field of fields)display(field,errors[field.name])
    const first=fields.find(f=>errors[f.name])
    if(first){
      first.focus()
      return true
    }
    return false
  }
  for(const field of fields){
    const count=field.closest('.field').querySelector('b')
    field.addEventListener('input',()=>{
      if(count)count.textContent=field.value.length
      display(field,'')
      token=''
      status.textContent=''
    })
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault()
    if(busy)return
    const params=new URLSearchParams(new FormData(form))
    const {errors}=review(kind,Object.fromEntries(params))
    if(invalid(errors))return
    if(!token && crypto.randomUUID)token=crypto.randomUUID()
    if(token)params.set('token',token)
    busy=true
    fields.forEach(f=>f.readOnly=true)
    status.textContent=''
    button.disabled=true
    label.textContent='Sending…'
    form.setAttribute('aria-busy','true')
    const task=new AbortController()
    const timer=setTimeout(()=>task.abort(),18000)
    try{
      const response=await fetch(form.action,{method:'POST',body:params,signal:task.signal,headers:{Accept:'application/json'}})
      const body=await response.json()
      if(!response.ok||!body.reference){
        if(body.errors && invalid(body.errors))return
        status.textContent=body.message||'Couldn’t confirm delivery. Your answers are still here. Please try again.'
        return
      }
      result.querySelector('[data-receipt]').textContent=body.reference
      form.reset()
      form.hidden=true
      result.hidden=false
      result.focus({preventScroll:true})
      result.scrollIntoView({block:'center',behavior:'instant'})
    }catch{
      status.textContent='Couldn’t confirm delivery. Check your connection and try again. Your answers are still here.'
    }finally{
      clearTimeout(timer)
      busy=false
      fields.forEach(f=>f.readOnly=false)
      button.disabled=false
      label.textContent=normal
      form.removeAttribute('aria-busy')
    }
  })
  form.noValidate=true
}
