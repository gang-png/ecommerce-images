import test from 'node:test'
import assert from 'node:assert/strict'
import {shots,defaultState,validate,sceneOverview} from '../public/model.mjs'
import {copyNotes,pitch} from '../public/commercial.mjs'
import {promptFor} from '../codex.mjs'

const base={...defaultState(),sequence:'commercial',platform:'抖音电商'}
const board={style:'暖色',wear:true,rows:Array.from({length:6},()=>({scene:'核对原图',head:'上身效果'}))}
test('空商品名也选择服饰分镜，白底位可前置，普通图序保留',()=>{
 assert.match(pitch(base,shots(base)),/商品名留空/)
 assert.equal(shots(base)[0].title,'引流主图')
 const cfg=validate({...base,board})
 assert.deepEqual(shots(cfg).map(x=>x.title),['上身主图','穿着细节','分区结构','日常动作','开合细节','白底全貌'])
 assert.match(sceneOverview(cfg),/同一人/)
 assert.match(promptFor(cfg,'generate',shots(cfg),3,true),/沿用模特/)
 assert.equal(shots({...cfg,platform:'亚马逊'})[0].white,true)
 const silent=validate({...cfg,language:'无新增文字'})
 assert.doesNotMatch(sceneOverview(silent),/暖色短线|短标题/)
 assert.ok(silent.board.rows.every(r=>!r.head&&!r.tag&&!r.sub))
})
test('提示说明式文案、冗长副句与重复短标，不改写提交内容',()=>{
 const rows=[{head:'展示结构',sub:'一二三四五六七八九十一二三',tag:'细节'},{tag:'领口'},{tag:'内侧'}]
 assert.equal(copyNotes(rows).length,3)
 assert.equal(rows[0].head,'展示结构')
 assert.deepEqual(copyNotes([{head:'轻便马甲',sub:'口袋分区'}]),[])
})
test('未指定人群的平铺成衣用实物与手部动作，不要求沿用男模或女模',()=>{
 const cfg=validate({...base,board:{...board,neutral:true}})
 assert.deepEqual(shots(cfg).map(s=>s.title),['实物主图','穿着细节','分区结构','手部动作','开合细节','白底全貌'])
 assert.match(sceneOverview(cfg),/不出现模特/)
 assert.doesNotMatch(promptFor(cfg,'generate',shots(cfg),3,true),/沿用模特|同一人同一套/)
 assert.match(shots({...cfg,platform:'亚马逊'})[1].title,/实物主图/)
 assert.ok(!validate({...base,board:{...board,wear:false,neutral:true}}).board.neutral)
})
