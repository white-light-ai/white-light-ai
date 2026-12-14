import {intake,review} from '../src/data/intake.js'

async function submission(request,env,kind){
  const wantsJSON=(request.headers.get('Accept')||'').includes('application/json')
  const answer=(status,payload)=>{
    if(wantsJSON)return Response.json(payload,{status,headers:{'Cache-Control':'no-store'}})
    const message=payload.reference?'Saved privately for review. Reference '+payload.reference+'.':
      (payload.message||'Please check the form.')+' '+Object.values(payload.errors||{}).join(' ')
    return plain(status,message+' Use Back to return to White Light AI.')
  }
  const fail=(status,message)=>answer(status,{message})
  if(request.method!=='POST')return plain(405,'Method not allowed',{Allow:'POST'})
  const url=new URL(request.url)
  if(request.headers.get('Origin')!==url.origin)return fail(403,'Please send this form from White Light AI.')
  if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('Content-Type')||''))return fail(415,'Unsupported format.')
  const limit=32768
  if(Number(request.headers.get('Content-Length'))>limit)return fail(413,'Please shorten the submission.')
  if(!request.body)return fail(400,'Missing form data.')
  const reader=request.body.getReader()
  const decoder=new TextDecoder()
  let raw='',n=0
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    n+=value.byteLength
    if(n>limit){reader.cancel().catch(()=>{});return fail(413,'Please shorten the submission.')}
    raw+=decoder.decode(value,{stream:true})
  }
  const fields=Object.fromEntries(new URLSearchParams(raw+decoder.decode()))
  if(fields.homepage)return fail(400,'Please leave the verification field blank.')
  const {errors,data}=review(kind,fields)
  if(Object.keys(errors).length)return answer(422,{errors})
  if(!env.INBOX)return fail(503,'The inbox is temporarily unavailable. Please try again later.')
  const sha=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),v=>v.toString(16).padStart(2,'0')).join('')
  const now=new Date()
  const token=/^[0-9a-f-]{36}$/i.test(fields.token||'')?fields.token:crypto.randomUUID()
  const id=await sha(JSON.stringify([kind,token,data]))
  const reference=id.slice(0,12).toUpperCase()
  const key=kind+'/'+now.toISOString().slice(0,10)+'/'+id
  try{
    // A client retry keeps the same receipt and writes the same answers.
    // Throttle bursts at the edge. No IP or browser details enter the inbox.
    const ip=request.headers.get('CF-Connecting-IP')
    let rate,used=0
    if(ip && globalThis.caches?.default){
      const bucket=Math.floor(now.getTime()/600000)
      rate=new Request(url.origin+'/__intake/'+await sha(bucket+'|'+ip))
      used=Number(await (await caches.default.match(rate))?.text())||0
      if(used>=5)return fail(429,'Several submissions arrived from this network. Please wait ten minutes and try again.')
    }
    await env.INBOX.put(key,JSON.stringify({reference,kind,received:now.toISOString(),...data},null,2))
    if(rate)await caches.default.put(rate,new Response(String(used+1),{headers:{'Cache-Control':'public,max-age=600'}})).catch(()=>{})
    return answer(201,{reference})
  }catch{
    return fail(503,'The inbox is temporarily unavailable. Your answers are still here. Please try again later.')
  }
}

// The packager replaces the two empty maps with the Astro build at release time.
const files = {}
const local = {}

const types = {
  html:'text/html; charset=utf-8', css:'text/css; charset=utf-8',
  js:'text/javascript; charset=utf-8', txt:'text/plain; charset=utf-8',
  svg:'image/svg+xml', webp:'image/webp', ttf:'font/ttf', otf:'font/otf'
}
const plain = (code,body,extra={})=>new Response(body,{status:code,headers:{
  'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',...extra
}})
export default {
  async fetch(request,env,ctx) {
    const api=/^\/api\/(join|ideas)$/.exec(new URL(request.url).pathname)
    if(api)return submission(request,env,api[1])
    const {method}=request
    if (method!=='GET' && method!=='HEAD') return plain(405,'Method not allowed',{Allow:'GET, HEAD'})
    const url=new URL(request.url)
    let path=url.pathname
    // Keep bookmarks to retired sections useful.
    const old=path.replace(/(\.html|\/)+$/,'')
    if (old==='/studio' || old==='/lab') {
      url.pathname=old==='/studio'?'/about':'/'
      return Response.redirect(url.href,302)
    }
    if(path==='/') path='/index.html' 
    if(path==='/favicon.ico') path='/assets/mark.svg'
    if(/^\/[a-z-]+\/$/.test(path) && files[path.slice(0,-1)+'.html']) {
      url.pathname=path.slice(0,-1)
      return Response.redirect(url.href,308)
    }
    if(!files[path] && files[path+'.html']) path+='.html'
    if(!Object.hasOwn(files,path))return plain(404,method==='HEAD'?null:'Page not found.')
    const [hash,length]=files[path]
    const extension=path.slice(path.lastIndexOf('.')+1)
    const tag='"'+hash+'"'
    const headers=new Headers({
      'Content-Type':types[extension],
      'Cache-Control': path.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' :
        path.startsWith('/assets/') || path.startsWith('/fonts/') ?
        'public, max-age=86400' : 'public, max-age=0, must-revalidate',
      'ETag':tag, 'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'strict-origin-when-cross-origin'
    })
    if(request.headers.get('if-none-match')===tag) return new Response(null,{status:304,headers})
    if(Object.hasOwn(local,path))return new Response(method==='HEAD'?null:local[path],{headers})
    const cache=caches.default
    const key=new Request(url.origin+'/wl-static/'+hash)
    const hit=await cache.match(key)
    if(hit)return new Response(method==='HEAD'?null:hit.body,{headers})
    const data=await env.SITE.get(hash,{type:'arrayBuffer',cacheTtl:86400})
    if(!data || data.byteLength!==length)return plain(503,'Please try again shortly.',{'Retry-After':'30'})
    ctx.waitUntil(cache.put(key,new Response(data,{headers:{
      'Content-Type':types[extension],'Cache-Control':'public, max-age=604800'
    }})).catch(()=>{}))
    return new Response(method==='HEAD'?null:data,{headers})
  }
}

