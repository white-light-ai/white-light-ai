import assert from 'node:assert/strict'
import {ribbons,contour,stretch} from '../src/scripts/selection-shape.js'
const line=(left,right,top=0,block='prose')=>({left,right,top,bottom:top+24,block})
for(const backwards of [false,true])for(const scale of [.8,1,2,5]){
  const row=line(38,310)
  const origin={x:backwards?310:38,y:10}
  let width=0
  for(const age of [0,17,42,75,113,145,210]){
    const {rows,padding,tip}=stretch([row],backwards,origin,null,scale,age,17)
    const b=contour(rows,padding)
    if(age===0){
      assert(Math.abs(b.width*scale-7)<.001)
      assert(Math.abs(b.height*scale-34)<.001)
      assert.equal(tip.x,origin.x)
    }
    assert(b.width>=width)
    width=b.width
    assert(!b.path.includes('NaN'))
  }
  const [lines]=ribbons([line(88,350),line(25,350,32),line(25,91,64)])
  const end=stretch(lines,backwards,origin,null,scale,300,16)
  assert.equal(end.rows.length,3)
  assert.equal(end.rows[0].bottom,end.rows[1].top)
  assert.equal(end.moving,false)
  const partial=stretch(lines,backwards,origin,null,scale,14,16)
  assert.equal(partial.rows[backwards?partial.rows.length-1:0].top,backwards?lines[2].top:lines[0].top)
  const smaller=stretch([line(110,160)],backwards,origin,{x:backwards?55:300,y:12,backwards},scale,270,18)
  assert(smaller.rows[0].right-smaller.rows[0].left<=50+6/scale+.01)
}
assert.equal(ribbons([line(0,100),line(0,100,32,'other')]).length,2)
assert.equal(ribbons([line(80,210),line(0,28,32)]).length,2)
console.log('Verified glass growth, reversal, wrapping, gaps and cursor scale.')
