import assert from 'node:assert/strict'
import {viewportScale} from '../src/scripts/cursor-zoom.js'

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.001,actual+' != '+expected)
const metrics=(zoom,density,pinch=1,width=1920)=>({
  outer:width+12,inner:Math.round(width/zoom),height:Math.round(900/zoom),ratio:zoom*density,pinch
})
for(const density of [1,1.25,1.5,2]){
  let previous
  for(const zoom of [1,.8,1.1,1.25,1.5,2,3,4,5,1]){
    const sample=metrics(zoom,density)
    const current=viewportScale(sample,previous)
    near(current.scale,zoom)
    near(viewportScale(sample).scale,zoom)
    near(viewportScale(metrics(zoom,density,2),current).scale,zoom*2)
    near(viewportScale(metrics(zoom,density,1,1260),current).scale,zoom)
    previous=current
  }
}
near(viewportScale(metrics(1,2),viewportScale(metrics(1,1))).scale,1)
console.log('Checked cursor scaling across page zoom, display density, window resizing and pinch.')
