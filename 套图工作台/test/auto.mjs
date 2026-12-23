import test from 'node:test'
import assert from 'node:assert/strict'
import {commitRecord} from '../server.mjs'
import {detailWindow,nearDuplicate,sideLines,distinctWindow} from '../public/auto.mjs'

test('原子替换只重试临时占用，不吞掉持久故障',()=>{
 let n=0
 commitRecord('temp','dest',(a,b)=>{
  assert.deepEqual([a,b],['temp','dest'])
  if(!n++)throw Object.assign(new Error('busy'),{code:'EPERM'})
 })
 assert.equal(n,2)
 assert.throws(()=>commitRecord('tmp','dest',()=>{throw Error('missing')}),/missing/)
})
test('原图框越界、过小、方向错误或无法留出文字空间时不用该裁切',()=>{
 for(const box of [null,[],[0,0,1001,400],[200,200,235,220],[250,300,200,600],[0,0,800,900],[NaN,0,420,700]]){
  assert.equal(detailWindow(box,800,800),undefined)
 }
 const a=detailWindow([470,395,719,720],800,800)
 assert.ok(a.span>=1254/3.4)
 assert.ok(nearDuplicate(a,a))
 assert.ok(!nearDuplicate(a,{...a,x:a.x+a.span}))
})
test('侧栏短句不落单字，重复取景优先平移并保留目标',()=>{
 assert.deepEqual(sideLines('上下翻盖中间拉链'),['上下翻盖中间拉链'])
 assert.deepEqual(sideLines('一二三四五六七八九').map(x=>x.length),[5,4])
 const box=[740,430,900,690],first=detailWindow([490,500,840,840],800,800)
 const next=distinctWindow(box,800,800,[first])
 assert.ok(next&&!nearDuplicate(first,next))
 assert.ok(next.y<=344&&next.y+next.span>=552)
 assert.equal(distinctWindow(box,800,800,[detailWindow(box,800,800)]),undefined)
})
