// Sample beyond the visible lens, then clip the refracted result. Each
// channel has its own ray path, including near the middle of the aperture.
const NS='http://www.w3.org/2000/svg'
function svg(tag,attrs={}){
  const node=document.createElementNS(NS,tag)
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v))
  return node
}
function map(width,height,pad,band,bar){
  const c=document.createElement('canvas')
  const w=c.width=(width+2*pad)*3,h=c.height=(height+2*pad)*3
  const ctx=c.getContext('2d')
  const pixels=ctx.createImageData(w,h)
  const data=pixels.data
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(2*x+1-w)/(width*3),v=(2*y+1-h)/(width*3)
    const cap=Math.sign(v)*Math.max(0,Math.abs(v)+1-height/width)
    const radius=Math.min(1,Math.hypot(u,cap))
    // A magnifying centre transitions to a compressed shoulder. The
    // shoulder sees outside the silhouette, so letters enter gradually.
    const q=Math.min(1,Math.max(0,(radius-.25)/.7))
    const curve=q*q*(3-2*q)
    const k=-.41+.79*curve
    const separation=(bar?.18:.088)*band
    const offsetX=u*(k+separation*.72)+separation
    const offsetY=cap*(k+separation*.72)-.61*separation+(bar?-.16*Math.sin(2.1*v):0)
    const i=4*(w*y+x)
    data[i]=127.5*(1+offsetX)
    data[i+1]=127.5*(1+offsetY)
    data[i+2]=128
    data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  return c.toDataURL('image/png')
}
async function lens(defs,id,width,height,pad,bar){
  const region={x:0,y:0,width:width+2*pad,height:height+2*pad}
  const filter=svg('filter',{id,...region,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'})
  const maps=await Promise.all([-1,0,1].map(async band=>{
    const buffer=new Image()
    buffer.src=map(width,height,pad,band,bar)
    await buffer.decode()
    return buffer.src
  }))
  for(const [i,source] of maps.entries()){
    filter.append(svg('feImage',{...region,preserveAspectRatio:'none',href:source,result:'shape'+i}))
    filter.append(svg('feDisplacementMap',{in:'SourceGraphic',in2:'shape'+i,xChannelSelector:'R',yChannelSelector:'G',scale:width}))
    const m=Array(20).fill(0)
    m[i*6]=1
    m[18]=1
    filter.append(svg('feColorMatrix',{type:'matrix',values:m.join(' '),result:'band'+i}))
  }
  filter.append(svg('feBlend',{in:'band0',in2:'band1',mode:'screen',result:'rg'}),
    svg('feBlend',{in:'rg',in2:'band2',mode:'screen'}))
  defs.append(filter)
}
export async function installGlass(pointer){
  if(!CSS.supports('backdrop-filter','url("#wl-glass")'))return
  const host=svg('svg',{width:0,height:0,'aria-hidden':true,focusable:false})
  host.style.position='absolute'
  const defs=svg('defs')
  host.append(defs)
  await Promise.all([
    lens(defs,'wl-glass',48,48,16,false),
    lens(defs,'wl-caret',7,34,4,true)
  ])
  document.body.append(host)
  requestAnimationFrame(()=>{pointer.classList.add('refracting')})
}
