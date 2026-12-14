// Group adjoining lines into one continuous contour. Build both edges
// independently so a selection can start and finish midway through a line.
export function ribbons(rects){
  const groups=[]
  for(const r of rects){
    const group=groups.at(-1),last=group?.at(-1)
    if(last && last.block===r.block && last.night===r.night){
      const h=Math.min(last.bottom-last.top,r.bottom-r.top)
      const overlap=Math.min(last.right,r.right)-Math.max(last.left,r.left)
      const gap=r.top-last.bottom
      if(Math.abs((r.top+r.bottom-last.top-last.bottom)/2)<h*.42 && overlap>=-h*.23){
        last.left=Math.min(last.left,r.left);last.right=Math.max(last.right,r.right)
        last.top=Math.min(last.top,r.top);last.bottom=Math.max(last.bottom,r.bottom)
        continue
      }
      if(gap<h*.62 && gap>=-h*.42 && overlap>2){
        last.bottom=r.top=(last.bottom+r.top)*.5
        group.push(r)
        continue
      }
    }
    groups.push([r])
  }
  return groups
}
export function contour(group,padding){
  const first=group[0],last=group.at(-1)
  const pad=padding??Math.min(3.5,(first.bottom-first.top)*.075)
  const left=Math.min(...group.map(r=>r.left))-pad
  const right=Math.max(...group.map(r=>r.right))+pad
  const top=first.top-pad,bottom=last.bottom+pad
  const corners=[]
  function edge(line,x){
    const a=line.top===first.top?0:line.top-top
    const b=line.bottom===last.bottom?bottom-top:line.bottom-top
    if(x==='right')corners.push([line.right-left+pad,a],[line.right-left+pad,b])
    else corners.push([line.left-left-pad,b],[line.left-left-pad,a])
  }
  for(const line of group)edge(line,'right')
  for(let i=group.length-1;i>=0;i--)edge(group[i],'left')
  const radius=Math.min(13,Math.max(3,(first.bottom-first.top)*.245))
  const toward=(a,b)=>a+Math.sign(b-a)*Math.min(radius,Math.abs(a-b)*.5)
  let path=''
  for(let i=0;i<corners.length;i++){
    const [x,y]=corners[i],[px,py]=corners.at(i-1),[nx,ny]=corners[(i+1)%corners.length]
    path+=(i?' L':'M')+toward(x,px)+' '+toward(y,py)+' Q'+x+' '+y+' '+toward(x,nx)+' '+toward(y,ny)
  }
  return {left,top,width:right-left,height:bottom-top,path:path+' Z'}
}

// Grow from the 7 × 34 insertion point along the reading direction. A
// fast initial sweep can cross several lines in one pointer event.
export function stretch(group,backwards,origin,previous,scale,age,dt){
  const first=backwards?group.at(-1):group[0]
  const height=first.bottom-first.top
  const gutter=Math.min(3.5,height*.075)
  const mix=(a,b,u)=>a+(b-a)*u
  const progress=1-Math.max(0,1-age/145)**3
  const near=(group.length===1||age===0)&&Math.abs(origin.x-(backwards?first.right:first.left))<height&&
    Math.abs(origin.y-(first.top+first.bottom)/2)<height
  const padding=near?mix(3.5/scale,gutter,progress):gutter
  let rows=group,moving=progress<1
  if(progress<1){
    if(near){
      const half=17/scale-padding
      rows=[{...first,
        left:mix(origin.x,first.left,progress),right:mix(origin.x,first.right,progress),
        top:mix(origin.y-half,first.top,progress),bottom:mix(origin.y+half,first.bottom,progress)}]
    }else{
      const order=backwards?[...group].reverse():group
      let budget=order.reduce((sum,r)=>sum+r.right-r.left,0)*progress
      rows=[]
      for(const r of order){
        const n=Math.min(budget,r.right-r.left)
        rows.push(backwards?{...r,left:r.right-n}:{...r,right:r.left+n})
        budget-=n
        if(budget<=0)break
      }
      if(backwards)rows.reverse()
    }
  }
  const index=backwards?0:rows.length-1
  const edge=rows[index],side=backwards?'left':'right',dir=backwards?-1:1
  const y=(edge.top+edge.bottom)/2
  const target=edge[side]+dir*(padding-3.5/scale)
  let x=target
  if(progress===1&&previous&&previous.backwards===backwards&&Math.abs(previous.y-y)<height*.35){
    // Ease character-sized steps. Never let the highlight fall a whole
    // word behind the pointer, or trail across a line break.
    const lag=(previous.x-target)*Math.exp(-Math.max(1,dt)/28)
    if(Math.abs(lag)>.09){
      const offset=Math.min(6/scale,Math.max(-6/scale,lag))
      const delta=dir*Math.max(first===edge?0:1,edge.right-edge.left+dir*offset)
      const next=(backwards?edge.right:edge.left)+delta
      x+=next-edge[side]
      rows=[...rows]
      rows[index]={...edge,[side]:next}
      moving=true
    }
  }
  return {rows,padding,tip:{x,y,backwards},moving}
}
