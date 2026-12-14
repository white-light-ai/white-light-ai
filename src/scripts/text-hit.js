// A caret lookup snaps to the nearest insertion point, even in a margin.
// Check the two neighbouring characters against their actual rendered boxes.
const probe=document.createRange()
function inBox(r,x,y){
  return r.width>0 && x>=r.left && x<r.right && y>=r.top && y<r.bottom
}
// The typeface can reserve much more vertical space than its ink needs,
// especially in a large serif headline. Trim that extra leading per word.
let ruler
function overInk(node,index,rect,y){
  ruler??=document.createElement('canvas').getContext('2d')
  if(!ruler)return true
  let start=index,end=index+1
  while(start>0&&/\S/u.test(node.data[start-1]))start--
  while(end<node.length&&/\S/u.test(node.data[end]))end++
  const style=getComputedStyle(node.parentElement)
  ruler.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily
  const m=ruler.measureText(node.data.slice(start,end))
  const height=m.fontBoundingBoxAscent+m.fontBoundingBoxDescent
  if(!height||!(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))return true
  const scale=rect.height/height
  const baseline=rect.top+scale*m.fontBoundingBoxAscent
  return y>=baseline-scale*m.actualBoundingBoxAscent-1.5&&y<=baseline+scale*m.actualBoundingBoxDescent+1.5
}
function hitsCharacter(node,offset,x,y){
  if(!node || node.nodeType!==Node.TEXT_NODE)return false
  for(const i of [offset,offset-1]){
    if(i<0||i>=node.length||/\s/u.test(node.data[i]))continue
    probe.setStart(node,i)
    probe.setEnd(node,i+1)
    for(const rect of probe.getClientRects())if(inBox(rect,x,y)&&overInk(node,i,rect,y))return true
  }
  return false
}

export function overText(node,x,y){
  if(node.matches('input,textarea'))return inField(node,x,y)
  const block=node.closest('p,h1,h2,h3,blockquote,li,dt,dd,figcaption,.strap,.credits,.signoff,.lead-title .mono,[contenteditable=true]')
  if(!block || node.closest('.sr,img,picture,button,a[href],.inset'))return false
  const selection=getComputedStyle(node)
  if(selection.userSelect==='none'||selection.webkitUserSelect==='none')return false
  const svg=node.closest('text')
  if(svg?.getCharNumAtPosition){
    const transform=svg.getScreenCTM()
    if(!transform)return false
    const i=svg.getCharNumAtPosition(new DOMPoint(x,y).matrixTransform(transform.inverse()))
    return i>=0 && /\S/u.test(svg.textContent[i])
  }
  const pos=document.caretPositionFromPoint?.(x,y)
  const range=pos?null:document.caretRangeFromPoint?.(x,y)
  const text=pos?.offsetNode??range?.startContainer
  return !!text && block.contains(text) && hitsCharacter(text,pos?.offset??range?.startOffset,x,y)
}

// Form controls don't expose DOM ranges. Measure a temporary, hidden copy
// on edits or reflow and retain only word coordinates, never answer strings.
let measures=new WeakMap()
const invalidate=()=>{measures=new WeakMap()}
document.fonts?.addEventListener('loadingdone',invalidate)
document.addEventListener('input',e=>measures.delete(e.target),true)
document.addEventListener('reset',invalidate,true)
function inField(field,x,y){
  if(!field.value.trim()||field.disabled||field.type==='password')return false
  const b=field.getBoundingClientRect()
  const style=getComputedStyle(field)
  const px=k=>parseFloat(style[k])||0
  const box=field.tagName==='TEXTAREA'?field.clientWidth:b.width-px('borderLeftWidth')-px('borderRightWidth')
  const width=box-px('paddingLeft')-px('paddingRight')
  const left=b.left+px('borderLeftWidth')+px('paddingLeft')
  const top=b.top+px('borderTopWidth')+px('paddingTop')
  if(x<left||x>=left+width||y<top||y>b.bottom-px('paddingBottom'))return false
  let m=measures.get(field)
  const key=[field.value.length,width,style.font,style.letterSpacing,style.lineHeight].join('/')
  if(m?.key!==key){
    const copy=document.createElement('div')
    const multi=field.tagName==='TEXTAREA'
    Object.assign(copy.style,{position:'fixed',visibility:'hidden',pointerEvents:'none',margin:0,
      left:0,top:0,width:width+'px',font:style.font,lineHeight:style.lineHeight,
      letterSpacing:style.letterSpacing,direction:style.direction,textAlign:style.textAlign,
      whiteSpace:multi?'pre-wrap':'pre',overflowWrap:multi?'break-word':'normal'})
    copy.setAttribute('aria-hidden','true')
    const text=document.createTextNode(field.value)
    copy.append(text)
    document.body.append(copy)
    const run=document.createRange(),boxes=[]
    try{
      for(const {index,0:word} of text.data.matchAll(/\S+/gu)){
        run.setStart(text,index)
        run.setEnd(text,index+word.length)
        boxes.push(...run.getClientRects())
      }
    }finally{copy.remove()}
    m={key,boxes}
    measures.set(field,m)
  }
  return m.boxes.some(r=>inBox(r,x-left+field.scrollLeft,y-top+field.scrollTop))
}
