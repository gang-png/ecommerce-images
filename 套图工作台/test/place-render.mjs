import test from 'node:test'
import assert from 'node:assert/strict'
import {locationPlan24,floorMatte24} from '../public/fidelity.mjs'
import {placement} from '../public/studio-light.mjs'

test('原片入景与杂志分栏限定在营销首图和情境位',()=>{
 for(const slot of [1,2,4,5])assert.throws(()=>locationPlan24(1,slot,'place24'))
 for(const aspect of [0,NaN,Infinity,-1])assert.throws(()=>locationPlan24(aspect,0,'spread24'))
 assert.throws(()=>locationPlan24(1,0,'scene'))
})

test('不同原片比例均能保持原比例、不重叠文案区或跨越分栏',()=>{
 for(const aspect of [.21,.75,.8,.9,1,1.6,4.6]){
  for(const slot of [0,3])for(const silent of [true,false]){
   const {area,rail}=locationPlan24(aspect,slot,'place24',silent)
   const {x,y,w,h}=placement({width:300*aspect,height:300},area)
   assert.ok(x>=0&&x+w<=1254&&y>=0&&y+h<=1254)
   assert.ok(Math.abs(w/h-aspect)<1e-8)
   if(silent)assert.equal(rail,false)
   else if(slot===3)assert.ok(y+h<=917)
   else if(rail)assert.ok(x>=510)
   else assert.ok(y>=340)
   const {area:[a,b,c,d],photo:[px,py,pw,ph]}=locationPlan24(aspect,slot,'spread24',silent)
   assert.ok((a>px+pw||b>py+ph||a+c<px||b+d<py)&&a+c<=1254&&b+d<=1254)
  }
 }
})

test('首图与情境图有独立景别，无字模式释放文案位置',()=>{
 for(const aspect of [.65,1.23]){
  const hero=locationPlan24(aspect,0,'place24'),story=locationPlan24(aspect,3,'place24')
  assert.notDeepEqual(hero.area,story.area)
  assert.notDeepEqual(hero.area,locationPlan24(aspect,0,'place24',true).area)
  assert.notDeepEqual(story.area,locationPlan24(aspect,3,'place24',true).area)
  assert.notDeepEqual(locationPlan24(aspect,0,'spread24').photo,locationPlan24(aspect,3,'spread24').photo)
 }
})

test('只处理连接深色接触面的影调过渡，保留浅色实体与标识',()=>{
 const w=90,h=120,raw=new Uint8ClampedArray(w*h*4)
 const row=(y,v,width=w)=>{
  for(let x=0;x<width;x++)raw.set([v,v,v,255],4*(y*w+x))
 }
 row(65,255)
 for(let y=72;y<118;y++)row(y,239)
 const pale=raw.slice()
 assert.equal(floorMatte24(raw,w,h),0)
 assert.deepEqual(raw,pale)
 row(110,44)
 for(const width of [5,w]){
  for(const [i,v] of [156,176,199,216,228,236,243].entries())row(111+i,v,width)
  const copy=raw.slice()
  const changed=floorMatte24(raw,w,h)
  if(width===5){
   assert.equal(changed,0)
   assert.deepEqual(raw,copy)
  }else{
   assert.equal(changed,w*7)
   assert.deepEqual(raw.slice(0,111*w*4),copy.slice(0,111*w*4))
   assert.ok(raw[4*111*w+3]>raw[4*117*w+3]&&raw[4*117*w+3]>0)
  }
 }
})

test('局部投影不能清除相邻浅色底座或夹在投影中的白色窄边',()=>{
 const w=100,h=120,shadow=[128,164,190,201,206,214,221,229,238,245]
 for(const brightness of [80,200])for(const split of [false,true]){
  const ramp=x=>x<20||split&&x>22&&x<50
  const p=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const v=y<110?42:ramp(x)?shadow[y-110]:232
   p.set([v,v,v,255],4*(y*w+x))
  }
  const original=p.slice()
  assert.ok(floorMatte24(p,w,h,brightness)>0)
  assert.deepEqual(p.slice(0,110*w*4),original.slice(0,110*w*4))
  for(let x=0;x<w;x++){
   if(ramp(x))assert.ok(p[4*(115*w+x)+3]<255)
   else for(let y=110;y<h;y++){
    const k=4*(y*w+x)
    assert.deepEqual(p.slice(k,k+4),original.slice(k,k+4))
   }
  }
 }
})
