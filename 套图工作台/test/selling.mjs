import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultState,shots,validate} from '../public/model.mjs'
import {pitch} from '../public/commercial.mjs'
import {salesNotes,theme,contrast,salesRecord} from '../public/selling.mjs'
import {split} from '../public/poster.mjs'
import {promptFor} from '../codex.mjs'
const cfg={...defaultState(),sequence:'commercial'}
const sales={buyer:'临出门找钥匙的人',need:'装随身小物',doubt:'袋口位置',reason:'左右两袋',alternate:'备选不外泄',paper:'#FCF3E2',ink:'#123544',accent:'#BC431E',type:'宋体'}
const board={style:'米白',sales,rows:Array.from({length:6},(_,i)=>({head:'标题'+i,scene:'场景'+i,question:'疑问'+i,proof:'依据'+i,sub:'副句'+i,tag:''}))}
test('策划记录购买理由和备选，逐格生图隔离其他标题与证据',()=>{
 assert.match(pitch(cfg,shots(cfg)),/购买动机/)
 const c=validate({...cfg,board})
 assert.deepEqual(c.board.sales,sales)
 assert.match(salesRecord(c.board),/备选不外泄/)
 assert.deepEqual(c.board.rows[5],{scene:'仅展示商品原貌',head:'',sub:'',tag:''})
 const p=promptFor(c,'generate',shots(c),1,false)
 for(const s of ['疑问1','依据1','标题1','宋体','#BC431E'])assert.ok(p.includes(s),s)
 assert.doesNotMatch(p,/备选不外泄|标题2|依据2|疑问3/)
 const w=promptFor(c,'generate',shots(c),5,false)
 assert.doesNotMatch(w,/标题1|疑问1|#BC431E|备选不外泄/)
})
test('白底首位不占营销图位，无字禁用备选与排字',()=>{
 const c=validate({...cfg,platform:'亚马逊',board})
 assert.match(promptFor(c,'generate',shots(c),1,false),/整体主视觉/)
 const blank=validate({...cfg,board,language:'无新增文字'})
 assert.equal(blank.board.sales.alternate,'')
 const p=promptFor(blank,'generate',shots(blank),0,false)
 assert.doesNotMatch(p,/标题0|副句0|备选不外泄|主标题粗/)
 assert.match(p,/不设计文字区/)
})
test('色板过滤不可信样式，校正文字对比，保留有效色值',()=>{
 for(const paper of ['#746922','#777777','#FAFAFA','#242423','red;background:url(bad)']){
  const t=theme({paper,ink:paper,accent:paper,type:'fake'})
  assert.ok(contrast(t.paper,t.ink)>=4.5)
  assert.ok(contrast(t.paper,t.accent)>=3)
  assert.equal(t.type,'黑体')
 }
})
test('避免重复主张与空泛标题，断行不拆 V 领和双袋',()=>{
 const r={head:'质感升级',sub:'质感升级',question:'袋口在哪？',proof:'袋口'}
 assert.equal(salesNotes([r,{...r,question:'袋口在哪'}]).length,7)
 assert.ok(split('深色门襟上不抢眼',7)[0].includes('门襟'))
 assert.deepEqual(split('配上白T，颜色刚好接上',7),['配上白T，','颜色刚好接上'])
 assert.deepEqual(split('V领衬出内搭',4),['V领','衬出内搭'])
 assert.deepEqual(split('V领双袋开衫',4),['V领','双袋开衫'])
})
