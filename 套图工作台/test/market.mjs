import test from 'node:test'
import assert from 'node:assert/strict'
import {parts,photoBounds,coverRows} from '../public/covers.mjs'
import {cleanItem,reviewPoints,itemPrompt} from '../public/market.mjs'
import {cleanBoard,six} from '../public/commercial.mjs'
import {buyerPanel} from '../public/buyer.mjs'

const cfg={ratio:'1:1',language:'简体中文'}
const board={style:'暖色',sales:{alternate:'带提手的斜挎包'},rows:Array.from({length:6},(_,i)=>({scene:'核对拉头',head:i?'前袋收纳':'双拉头斜挎包',sub:'常用小物单放',question:'找钥匙方便吗'}))}
test('未知用途保留核对提示，商品信息不入图',()=>{
 const item=cleanItem({category:'  圆筒 ',unit:'单件',anchors:'盖沿',uncertain:'false',check:'缺用途'})
 assert.equal(item.uncertain,true)
 const b=cleanBoard(cfg,{...board,item},six(cfg,false))
 assert.deepEqual(b.item,item)
 assert.match(itemPrompt(b),/只展示可见外观/)
 assert.ok(!JSON.stringify(b.rows).includes('缺用途'))
 assert.match(buyerPanel({...board,item},x=>x||''),/品类待核/)
 assert.equal(cleanItem({category:''}),undefined)
})
test('保真单列，四项反馈保留末格重复提醒',()=>{
 const points=reviewPoints(board)
 assert.deepEqual(points.map(p=>p[0]),['保真','点击','理解','信任','决策'])
 assert.match(points.at(-1)[2],/重复/)
 assert.equal(cleanItem({category:'茶壶',uncertain:false}).uncertain,false)
})
test('标题对照跳过白底位、禁止无字和非方图',()=>{
 assert.deepEqual(coverRows(board,cfg).heads,['双拉头斜挎包','带提手的斜挎包'])
 for(const opts of [{platform:'亚马逊'},{brief:'首图必须是白底'}])assert.equal(coverRows(board,{...cfg,...opts}).index,1)
 for(const opts of [{language:'无新增文字'},{ratio:'3:4'}])assert.throws(()=>coverRows(board,{...cfg,...opts}))
 for(const alternate of ['双拉头斜挎包','新'.repeat(13),''])assert.throws(()=>coverRows({...board,sales:{alternate}},cfg))
})
test('白底原片仅裁外缘纯白，保留近白线和小物件',()=>{
 const data=new Uint8ClampedArray(100*100*4).fill(255)
 assert.throws(()=>photoBounds(data,100,100),/主体/)
 for(let y=20;y<80;y++)for(let x=20;x<80;x++)data[4*(y*100+x)]=160
 data[4*(9*100+3)]=254
 assert.deepEqual(photoBounds(data,100,100),{x:3,y:9,w:77,h:71})
 data[0]=254
 assert.throws(()=>photoBounds(data,100,100),/纯白/)
 data[0]=255;data[3]=0
 assert.throws(()=>photoBounds(data,100,100),/透明/)
})
test('窄栏标题不拆商品词，副句优先按标点换行',()=>{
 for(const phrase of ['大前袋卷口双肩包','细长款车载垃圾桶','等高线岩纹手机壳']){
  const lines=parts(phrase,5)
  assert.equal(lines.join(''),phrase)
  assert.equal(lines[0].length,3)
 }
 assert.deepEqual(parts('通勤小物，前袋侧袋分开放',7),['通勤小物，','前袋侧袋分开放'])
})
