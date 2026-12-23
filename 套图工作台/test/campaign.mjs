import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createRequire} from 'node:module'
import {commercialRun} from '../campaign-run.mjs'
import {applyReview,asBoard,canCompare,selectBoard} from '../public/campaign.mjs'
import {validate,defaultState} from '../public/model.mjs'
import {campaignPanel} from '../public/buyer.mjs'

const cfg={...defaultState(),sequence:'commercial'}
const raw={
 item:{category:'斜挎包',uncertain:false,check:'非承重展示'},facts:'原片有前扣',unknown:'尺寸',style:'柔光',
 sales:{buyer:'日常通勤',reason:'前袋',alternate:'黑色斜挎包'},cleanWhite:true,focus:[200,200,700,650],
 concepts:['翻盖斜挎包','双扣斜挎包','通勤斜挎包'].map((name,k)=>({motive:'日常'+k,
  plan:Array.from({length:5},(_,i)=>[i?'标题'+k+i:name,'小物放前袋','疑问'+i,'前袋'+i,'拿出钥匙'+i])}))
}
const reviews=[28,21,25].map((n,i)=>({metrics:[n,18,19,13],reason:'理由'+i,risk:i?'':'虚构配件'}))
test('三案独立选优，排除风险且保留对应后续文案，适用白底前置',()=>{
 const b=asBoard(raw,true)
 const reviewed=selectBoard(b,reviews,true)
 assert.equal(reviewed.campaign.winner,2)
 assert.equal(reviewed.rows[0].head,'')
 assert.equal(reviewed.rows[1].head,'通勤斜挎包')
 assert.equal(reviewed.rows[5].head,'标题24')
 assert.equal(reviewed.sales.reason,'日常2')
 const saved=validate({...cfg,platform:'亚马逊',board:reviewed})
 assert.equal(saved.board.campaign.winner,2)
 assert.equal(saved.board.rows[1].sub,'小物放前袋')
 assert.ok(!canCompare({...cfg,language:'无新增文字'}))
 assert.ok(!canCompare({...cfg,ratio:'3:4'}))
})
test('候选数、事实冲突、越界分值和重复标题均不允许静默通过',()=>{
 const c=asBoard(raw).campaign
 assert.throws(()=>applyReview(c,reviews.slice(1)))
 assert.throws(()=>applyReview(c,reviews.map(v=>({...v,risk:'结构错误'}))))
 assert.throws(()=>applyReview(c,reviews.map(v=>({...v,metrics:[31,23,24,11]}))))
 assert.throws(()=>asBoard({...raw,concepts:Array(3).fill(raw.concepts[0])}))
 assert.throws(()=>asBoard({...raw,concepts:raw.concepts.map(c=>({...c,plan:[]}))}))
 const html=campaignPanel({...c,unknown:'<script>'},s=>s.replaceAll('<','&lt;'))
 assert.ok(!html.includes('<script>'))
})
test('独立技能复用工坊选图，保存候选、锁定成图、白底和原片哈希，复排不调用生成',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'campaign-test-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const sharp=createRequire(import.meta.url)('sharp')
 const photo=path.join(tmp,'input.png'),dest=path.join(tmp,'run')
 await sharp({create:{width:460,height:380,channels:3,background:'#17223c'}}).extend({left:90,right:90,top:130,bottom:130,background:'white'}).png().toFile(photo)
 let images=0
 const run=async({copy,files,prompt})=>{
  if(copy&&files.length===1)return {answer:JSON.stringify(raw)}
  if(copy){assert.equal(files.length,4);return {answer:JSON.stringify({reviews})}}
  assert.ok(!prompt.includes('标题14'))
  images++
  return {image:photo,answer:'核对完整\n画面记录｜文字'+images+'｜商品动作'+images}
 }
 const r=await commercialRun({photo,dest,name:'斜挎包',run,getStatus:()=>({ready:true})})
 assert.equal(images,3)
 const read=f=>fs.readFileSync(path.join(r.directory,f))
 assert.deepEqual(read('choice-3.png'),read(r.files[0]))
 assert.deepEqual(read(r.files[5]),fs.readFileSync(photo))
 const replay=JSON.parse(fs.readFileSync(path.join(dest,'campaign.json')))
 const out=path.join(tmp,'replay')
 await commercialRun({photo,dest:out,replay})
 assert.deepEqual(fs.readFileSync(path.join(out,'01.png')),read(r.files[0]))
 await assert.rejects(commercialRun({photo,dest:out,replay:{...replay,sha256:'wrong'}}),/哈希/)
})

import {eligibleStill} from '../reserve.mjs'
import {composition} from '../public/creative.mjs'
test('版式轮换可复现，三案安排不同构图，保留历史版式',()=>{
 const c={facts:'两只扣件',edition:2}
 assert.equal(new Set([0,1,2].map(i=>composition(c,i))).size,3)
 assert.equal(composition(c,1),composition({...c},1))
 assert.equal(composition({edition:1},2),2)
})
test('仅装饰或赠礼语境允许纹样返工后用原片全貌',()=>{
 const review='需重做，浮雕线条有偏差'
 assert.equal(eligibleStill({head:'周末去朋友家',sub:'给爱下厨的人挑份心意'},review),true)
 assert.equal(eligibleStill({head:'提起双柄',sub:'图案朝外'},review),false)
 assert.equal(eligibleStill({head:'礼物'},'文字距边太近'),false)
})
test('两端定位和收纳核对仅回退到静物可支持的文案',()=>{
 const label='需重做，左端原标有偏差'
 assert.equal(eligibleStill({head:'一头留在包里',sub:'另一头连着钥匙圈'},label),true)
 assert.equal(eligibleStill({head:'一头扣上包',sub:'另一头扣上钥匙'},label),false)
 assert.equal(eligibleStill({head:'柜子够深吗',sub:'别漏量伸出去的锅柄'},'需重做，底部留白不足'),true)
 assert.equal(eligibleStill({head:'柜子够深吗',sub:'实测放入后深度'},'需重做，底部留白不足'),false)
})

import {evidenceGuide,itemPrompt,reviewPoints} from '../public/market.mjs'
test('按本款证据保护隔板与支撑，区分核对提醒和具体方法',()=>{
 const b=asBoard(raw)
 b.item={category:'分格收纳盒',anchors:'左侧纵隔板',uncertain:false}
 assert.match(itemPrompt(b),/每道隔板/)
 assert.doesNotMatch(evidenceGuide(b),/下方支撑/)
 b.item.category='手柄支架'
 assert.match(evidenceGuide(b),/下方支撑/)
 assert.equal(evidenceGuide({...b,campaign:null}),'')
 b.rows[4].sub='先核对清单'
 assert.match(reviewPoints(b).at(-1)[2],/核对方法/)
 b.rows[4].sub='对照手机型号核对款式'
 assert.doesNotMatch(reviewPoints(b).at(-1)[2],/核对方法/)
})
