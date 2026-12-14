// Browser zoom and physical display density both affect devicePixelRatio.
// Use the unzoomed window width to seed the estimate for already-zoomed
// tabs. Keep the same display density across subsequent page zoom changes.
export function viewportScale({outer,inner,height,ratio,pinch=1},previous){
  const frame=outer>0&&inner>0?outer/inner:1
  let page=1
  if(previous){
    const change=ratio/previous.ratio
    const widthChange=frame/previous.frame
    const sameScreen=Math.abs(change/widthChange-1)<.06
    const bothAxes=outer===previous.outer&&Math.abs(widthChange*height/previous.height-1)<.035
    page=previous.page
    if(change!==1&&sameScreen)page*=change
    else if(bothAxes&&Math.abs(widthChange-1)>.055)page*=widthChange
  }else if(Math.abs(frame-1)>.05){
    // Window borders add a few pixels. Prefer the exact resolution when
    // it agrees with the width estimate at a common system scaling factor.
    const density=Math.max(1,Math.round(ratio/frame*4)/4)
    const candidate=ratio/density
    page=Math.abs(candidate/frame-1)<.06?candidate:Math.min(frame,ratio)
  }
  page=Math.min(5,Math.max(.25,page))
  return {frame,outer,height,ratio,page,scale:page*pinch}
}

export function readViewport(previous){
  const view=window.visualViewport
  const state=viewportScale({
    outer:window.outerWidth,inner:window.innerWidth,height:window.innerHeight,
    ratio:window.devicePixelRatio||1,pinch:view?.scale||1
  },previous)
  return {...state,left:view?.offsetLeft||0,top:view?.offsetTop||0}
}
