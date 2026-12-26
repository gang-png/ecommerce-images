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
 assert.equal(images,2)
 assert.equal(r.files[4],'05-v1.png')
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

import {sceneWinner,readChoice} from '../in-context.mjs'
import {intersection} from '../public/fidelity.mjs'
import {parseInspection} from '../inspect-set.mjs'
import {actionMode} from '../finish-set.mjs'
test('三种生活场景按证据选择，图案密集不接受重绘，身份不明不采用',()=>{
 const pass={identity:true,contact:true,benefit:true,copy:true,better:true,head:'分区摆放',sub:'长短用具分开放',reason:'分格可见'}
 const b=asBoard({...raw,edition:3,context:'书桌前写字',checkFocus:[80,130,455,520]})
 assert.deepEqual(b.campaign.checkFocus,[80,130,455,520])
 const choice=readChoice(JSON.stringify(pass))
 assert.equal(sceneWinner(b,null,choice),'generated')
 for(const k of ['identity','contact','benefit','copy','better'])assert.equal(readChoice(JSON.stringify({...pass,[k]:false})).use,false)
 b.item={anchors:'锅底雪花浮雕'}
 assert.equal(sceneWinner(b,null,choice),'layout')
 assert.equal(sceneWinner(b,choice,choice),'anchor')
 assert.throws(()=>readChoice('{}'))
})
test('选购局部过大、在商品外或越界时不重复贴全貌',()=>{
 const ref={x:50,y:50,w:900,h:900}
 assert.equal(intersection([0,0,1000,1000],ref,1000,1000),null)
 assert.equal(intersection([50,50,1050,230],ref,1000,1000),null)
 assert.ok(intersection([180,100,720,240],ref,1000,1000))
})
test('复核须逐张返回，不能用补边修复结构变化或用虚假数字放行',()=>{
 const a={state:'待核',reason:'无法确认',fix:{head:'实测容量',sub:'可放10件'}}
 assert.throws(()=>parseInspection(JSON.stringify({rows:[a]})))
 assert.equal(parseInspection(JSON.stringify({rows:Array(6).fill(a)}))[0].fix,null)
 const it={inspection:{final:'重做',prior:{review:'文字位置偏左，留白待核'},first:a}}
 assert.equal(actionMode(it),'margin')
 it.inspection.prior.review+='手柄变形'
 assert.equal(actionMode(it),'still')
})
test('V5.15 自动六图先保护实拍，合成入景复验通过后停止生成',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'campaign-15-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const photo=path.join(tmp,'src.png'),dest=path.join(tmp,'run')
 const sharp=createRequire(import.meta.url)('sharp')
 await sharp({create:{width:440,height:380,channels:3,background:'#3D6333'}}).extend({left:100,right:100,top:130,bottom:130,background:'white'}).png().toFile(photo)
 const plan={...raw,context:'进站前检查票卡',checkFocus:[220,195,510,590]}
 let calls=0
 const run=async({files,copy,prompt})=>{
  if(!copy){calls++;return {image:photo,answer:'已检查\n画面记录｜检查位置／核实方向｜手持'}}
  const answer=files.length===1?plan:files.length===4?{reviews}:files.length===7?{rows:Array(6).fill({state:'相符',reason:'一致'})}:{identity:true,contact:true,benefit:true,copy:true,better:true,head:'通勤斜挎包',sub:'小物放前袋',reason:'实物有支撑'}
  return {answer:JSON.stringify(answer)}
 }
 const x=await commercialRun({photo,name:'斜挎包',dest,run,getStatus:()=>({ready:true})})
 const job=JSON.parse(fs.readFileSync(path.join(x.directory,'任务.json')))
 assert.equal(job.checkNotes,undefined)
 assert.equal(calls,2)
 assert.equal(job.items[3].file,'placed.png')
 assert.equal(job.items[4].purchase,true)
 assert.ok(job.items.every(v=>v.inspection?.final==='相符'))
})

import {needsUse} from '../demonstration.mjs'
test('未完成动作可复拍，原标差异不能被边距覆盖',()=>{
 assert.equal(needsUse({frame:'纸巾靠近圆口'},raw),true)
 assert.equal(needsUse({frame:'纸巾从圆口抽出'},raw),false)
 assert.equal(needsUse({frame:'手指轻搭'},{item:{anchors:'浮雕'}}),false)
 const s={inspection:{final:'重做',prior:{review:'白纹与原图有差异，具体边距待核'},first:{state:'待核'}}}
 assert.equal(actionMode(s),'still')
})

import {lightOnSet} from '../public/fidelity.mjs'
import {framing,headlineLines} from '../public/studio-light.mjs'
import {featureChoice,safeLine} from '../finish-cover.mjs'
test('首图按商品宽高分配位置，主体名不断开，光向从承托面读取',()=>{
 assert.equal(framing(.48,0,6).side,true)
 assert.equal(framing(1.4,0,6).side,false)
 assert.deepEqual(headlineLines('车载迷你垃圾桶'),['车载迷你','垃圾桶'])
 assert.deepEqual(headlineLines('长柄带耳煎锅'),['长柄带耳','煎锅'])
 assert.equal(lightOnSet(170,209,'left'),'right')
 assert.equal(lightOnSet(185,181,'soft'),'soft')
})
test('首图复验每项均需明确通过，风险营销词和空评语不能放行',()=>{
 const vote={product:true,light:true,copy:true,clear:true,stronger:true,reason:'品牌清晰，支撑可靠'}
 for(const k of ['product','light','copy','clear','stronger']){
  assert.equal(featureChoice(JSON.stringify({...vote,[k]:false})).use,false)
  assert.throws(()=>featureChoice(JSON.stringify({...vote,[k]:'true'})))
 }
 assert.throws(()=>featureChoice('{}'))
 assert.equal(safeLine('全网第一保证好用'),false)
 assert.equal(safeLine('前袋侧袋分开放'),true)
})
test('无支撑证据的分解示意图不作落地合成',()=>{
 const c=asBoard({...raw,edition:3,visual:{view:'separate',support:'bad',light:'bad'}}).campaign
 assert.deepEqual([c.visual.support,c.visual.light],['none','soft'])
 assert.equal(asBoard({...raw,edition:3}).campaign.visual,undefined)
})
test('V5.16 实景首图复验与场景共用背景，保留原稿',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'campaign-16-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const photo=path.join(tmp,'src.png'),dest=path.join(tmp,'run')
 const sharp=createRequire(import.meta.url)('sharp')
 await sharp({create:{width:440,height:380,channels:3,background:'#3D6333'}}).extend({left:100,right:100,top:130,bottom:130,background:'white'}).png().toFile(photo)
 const plan={...raw,visual:{view:'high',light:'left',support:'desk',surface:'木桌',angle:'俯视'},context:'进站前检查票卡',checkFocus:[220,195,510,590]}
 let calls=0
 const run=async({files,copy,prompt})=>{
  if(!copy){calls++;return {image:photo,answer:'已检查\n画面记录｜检查位置／核实方向｜手持'}}
  const answer=files.length===1?plan:files.length===4?prompt.includes('第3张首图候选')?{product:true,light:true,copy:true,clear:true,stronger:true,reason:'轮廓更清楚'}:{reviews}:files.length===7?{rows:Array(6).fill({state:'相符',reason:'一致'})}:{identity:true,contact:true,benefit:true,copy:true,better:true,head:'通勤斜挎包',sub:'小物放前袋',reason:'实物有支撑'}
  return {answer:JSON.stringify(answer)}
 }
 const x=await commercialRun({photo,name:'斜挎包',dest,run,getStatus:()=>({ready:true})})
 const job=JSON.parse(fs.readFileSync(path.join(x.directory,'任务.json')))
 assert.equal(job.checkNotes,undefined)
 assert.equal(calls,2)
 assert.equal(job.items[0].file,'cover-proof.png')
 assert.equal(job.items[0].previous,job.items[0].inspection.prior.file)
 assert.equal(job.cfg.board.campaign.visual.angle,'俯视')
 assert.match(campaignPanel(job.cfg.board.campaign,String),/木桌/)
 assert.equal(job.items[3].file,'placed.png')
 assert.equal(job.items[4].purchase,true)
 assert.ok(job.items.every(v=>v.inspection?.final==='相符'))
})

import {canRetake} from '../scene-action.mjs'
import {preferVerified} from '../finish-cover.mjs'
import {needsRepair} from '../demonstration.mjs'
test('原片保底只替换确有疑点的文案，商品与光影任一失败均不替换',()=>{
 const it={copy:'主图／原句',review:'待核 · 未展示',paper:{product:true,light:true,clear:true,copy:true,stronger:false,wording:'主图／新句'}}
 assert.equal(preferVerified(it),true)
 assert.equal(preferVerified({...it,review:'相符'}),false)
 assert.equal(preferVerified({...it,copy:it.paper.wording}),false)
 for(const key of ['product','light','copy','clear'])assert.equal(preferVerified({...it,paper:{...it.paper,[key]:false}}),false)
})
test('场景动作只在两案落选后补拍一次，分解示意及浮雕禁用',()=>{
 const b={campaign:{visual:{view:'high',support:'desk'}}}
 const a={scene:'scene.png',choice:{use:false},placement:{use:false}}
 assert.equal(canRetake(b,a),true)
 for(const alt of [{choice:{use:true}},{placement:{use:true}},{retake:{use:false}}])assert.equal(canRetake(b,{...a,...alt}),false)
 assert.equal(canRetake({...b,item:{anchors:'浮雕'}},a),false)
 assert.equal(canRetake({campaign:{visual:{view:'separate'}}},a),false)
 assert.equal(needsRepair({review:'待核 · 手指悬空'},b),true)
 assert.equal(needsRepair({review:'待核',layout:true},b),false)
 assert.equal(needsRepair({review:'待核',demo:{use:false}},b),false)
})

import {renderLayer} from '../scene.mjs'
test('自然明暗稿保留原片中央颜色，选购图层及旧版不依赖新字段',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'natural-16-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const sharp=createRequire(import.meta.url)('sharp')
 const photo=path.join(tmp,'sample.png')
 await sharp({create:{width:450,height:380,channels:3,background:'#433A32'}}).extend({left:95,right:95,top:130,bottom:130,background:'white'}).png().toFile(photo)
 const b=asBoard({...raw,edition:3,visual:{view:'high',support:'desk'}})
 for(const mode of ['native','paper','retail','detail']){
  const result=await renderLayer(photo,null,b,0,mode)
  const rgb=await sharp(result).extract({left:630,top:800,width:1,height:1}).removeAlpha().raw().toBuffer()
  assert.deepEqual([...rgb],[67,58,50])
 }
})

import {withReviewRetry} from '../codex.mjs'
import {writeProof} from '../finish-cover.mjs'
import {needsContact} from '../verify-remaining.mjs'
test('仅复核超时允许一次重试，取消、其他故障和生图均不重发',async()=>{
 for(const [copy,aborted,message,expected] of [[true,false,'本张处理超时',2],[false,false,'本张处理超时',1],[true,true,'本张处理超时',1],[true,false,'资料错误',1]]){
  let n=0
  const controller=new AbortController()
  await assert.rejects(withReviewRetry(async()=>{
   n++
   if(aborted)controller.abort()
   throw Error(message)
  })({copy,signal:controller.signal}))
  assert.equal(n,expected)
 }
})
test('只复用完全一样的首图证明，不覆盖已存版本',t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cover-proof-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const file=path.join(tmp,'proof'),bytes=Buffer.from('first')
 writeProof(file,bytes);writeProof(file,bytes)
 assert.throws(()=>writeProof(file,Buffer.from('next')))
 assert.deepEqual(fs.readFileSync(file),bytes)
})
test('待核动作只有在原物身份已核对且接触失败时才针对性再拍一次',()=>{
 const it={review:'待核 · 悬空',demo:{use:false,identity:true,contact:false}}
 assert.equal(needsContact(it),true)
 assert.equal(needsContact({...it,contactProof:{use:false}}),false)
 assert.equal(needsContact({...it,demo:{...it.demo,identity:false}}),false)
 assert.equal(needsContact({...it,review:'相符'}),false)
})

import {sceneSpread} from '../verify-remaining.mjs'
test('承托面不合格时分栏隔开，整套复验通过才采用',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'spread-16-'))
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}))
 const sharp=createRequire(import.meta.url)('sharp')
 const picture=path.join(tmp,'ref.png')
 await sharp({create:{width:450,height:380,channels:3,background:'#433A32'}}).extend({left:95,right:95,top:130,bottom:130,background:'white'}).png().toFile(picture)
 const board=asBoard({...raw,edition:3,visual:{view:'high',support:'desk'}})
 const items=Array.from({length:6},()=>({file:'ref.png'}))
 Object.assign(items[3],{scene:'ref.png',inspection:{},review:'需重做 · 承托面留白不足'})
 const job={automatic:true,refs:['ref.png'],items,cfg:{...cfg,board}}
 const run=async({files})=>{
  assert.equal(files.length,7)
  return {answer:JSON.stringify({rows:Array(6).fill({state:'相符',reason:'环境与原片明确分开'})})}
 }
 await sceneSpread({job,base:tmp,signal:new AbortController().signal,run,check:()=>({size:'1254 × 1254',problems:[]})})
 assert.equal(items[3].file,'scene-spread.png')
 assert.equal(items[3].previous,'ref.png')
})

import {edgeChoice} from '../finish-cover.mjs'
test('边缘技术修复须定位原稿缺陷，接受修复不等于点击提升',()=>{
 const verdict={product:true,light:true,clear:true,copy:true,stronger:false,oldDefect:true,reason:'杯沿缺口已消除'}
 const choose=changes=>edgeChoice(JSON.stringify({...verdict,...changes}))
 assert.equal(choose({}).corrected,true)
 assert.equal(choose({}).stronger,false)
 assert.equal(choose({oldDefect:false}).use,false)
 for(const key of ['product','light','clear','copy'])assert.equal(choose({[key]:false}).use,false)
 assert.throws(()=>choose({oldDefect:undefined}))
})

import {protectEvidence} from '../finish-cover.mjs'
test('已确认边缘有错且没有可信原底版本时转为待核，不能沿用相符',()=>{
 const it={file:'01-v1.png',inspection:{prior:{file:'01-v1.png'}},review:'相符',edge:{use:false,oldDefect:true,reason:'边缘缺损'}}
 protectEvidence({job:{cfg,items:[it],automatic:true},signal:new AbortController().signal})
 assert.match(it.review,/待核/)
})

import {supportsStory,interactionVerdict,directLife,confirmSetPhoto,storyPrompt} from '../life-story.mjs'
import {retailTitle} from '../public/studio-light.mjs'
const act={story:17,moment:'通勤出门',touch:'手心握把',result:'提起包',avoid:'扣数不变',support:'desk',view:'front'}
const liveBoard=()=>asBoard({...raw,edition:3,visual:act})
const evidence={identity:true,contact:true,benefit:true,copy:true,better:true,person:true,grounded:true,outcome:true,distinct:true,reason:'手指穿过提手，包已提离台面',head:'单手提起',sub:'腾出手去开门'}
test('商业首图先突出差异，真人使用需完整策划，服饰不走静物流程',()=>{
 assert.deepEqual(retailTitle('窄平头厨房夹'),['窄平头','厨房夹'])
 assert.equal(retailTitle('组合器具').join(''),'组合器具')
 const b=liveBoard()
 assert.ok(supportsStory(b))
 assert.ok(!supportsStory({...b,wear:true}))
 assert.ok(!supportsStory(asBoard(raw)))
 const item=validate({...cfg,board:b})
 assert.equal(item.board.campaign.visual.result,act.result)
 assert.match(storyPrompt(item,3),/手心握把/)
 assert.match(campaignPanel(item.board.campaign,x=>x),/手心握把/)
})
test('真人中景需全部证据，接触、人物、落地和镜头各自独立',()=>{
 const verdict=v=>interactionVerdict(JSON.stringify({...evidence,...v}))
 assert.equal(verdict({}).use,true)
 for(const key of Object.keys(evidence).slice(0,9)){
  assert.equal(verdict({[key]:false}).use,false)
  assert.throws(()=>verdict({[key]:undefined}))
 }
 assert.equal(verdict({head:'全网第一名'}).use,false)
})
test('多件原片需白边与画面都通过，不能从件数推断同售',async()=>{
 const board=liveBoard()
 board.item={category:'出行套组'}
 const a={white:true,related:true,complete:true,clean:true,reason:'两个关联收纳袋，白底完整'}
 const opts={board,cfg,check:()=>({size:'1254',problems:[]}),run:async()=>({answer:JSON.stringify(a)}),signal:new AbortController().signal}
 assert.equal(await confirmSetPhoto(opts),true)
 a.related=false
 assert.equal(await confirmSetPhoto(opts),false)
 a.related=true
 assert.equal(await confirmSetPhoto({...opts,check:()=>({size:'123',problems:['非白']})}),false)
})
test('中景首轮失败只定向补拍一次，全程保留原稿并防止重复执行',async t=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'live17-'))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const candidate=path.join(base,'test.png')
 fs.writeFileSync(candidate,'test')
 const items=Array.from({length:6},()=>({file:'ref.png',copy:''}))
 const it=items[3]
 Object.assign(it,{scene:'scene.png',inspection:{}})
 const job={automatic:true,refs:['ref.png'],items,cfg:{...cfg,board:liveBoard()}}
 let tries=0
 const run=async({copy,files,prompt})=>{
  if(!copy){
   if(tries)assert.match(prompt,/悬空/)
   tries++
   return {image:candidate}
  }
  assert.equal(files.length,4)
  return {answer:JSON.stringify(tries===1?{...evidence,contact:false,reason:'悬空'}:evidence)}
 }
 const options={job,base,run,signal:new AbortController().signal,check:()=>({size:'1254',problems:[]})}
 await directLife(options);await directLife(options)
 assert.equal(tries,2)
 assert.equal(it.file,'life-repair.png')
 assert.equal(it.previous,'ref.png')
 assert.equal(it.lifeProofs.length,2)
 assert.equal(job.cfg.board.rows[3].head,evidence.head)
})

import {inspectionPrompt} from '../inspect-set.mjs'
import {twoHandClaim,evidencePrompt,needsFitCheck,factualVerdict,allowsPeople,polishEvidence,fitScene} from '../life-story.mjs'
test('未验证真人接触才比较选购示意，不能把生活道具写成使用结果',()=>{
 const it={scene:'scene.png',inspection:{}}
 assert.ok(needsFitCheck(it))
 assert.match(inspectionPrompt({cfg:{...cfg,board:liveBoard()},items:[]}),/把手内空/)
 assert.equal(twoHandClaim('左手接住，右手放下'),true)
 assert.equal(twoHandClaim('两指握侧把'),false)
 for(const field of ['live','placement','choice','retake','fitCheck']){
  assert.equal(needsFitCheck({...it,[field]:{use:true}}),false)
 }
 assert.equal(needsFitCheck({...it,fitCheck:{use:false}}),false)
 assert.equal(allowsPeople({brief:'只要静物，不要出现人物'}),false)
 assert.equal(allowsPeople({brief:'真人接触展示'}),true)
 assert.match(evidencePrompt('首图',0,'','',''),/必须有准确品名/)
 assert.match(evidencePrompt('结构',2,'','',''),/不强求重复整件品名/)
 const pass={source:true,legible:true,claim:true,distinct:true,better:true,reason:'实拍原件和选购位置都能看到'}
 const verify=v=>factualVerdict(JSON.stringify({...pass,...v}))
 assert.equal(verify({}).use,true)
 for(const k of ['claim','legible','source','better','distinct'])assert.equal(verify({[k]:false}).use,false)
 assert.throws(()=>verify({source:'true'}))
})
test('旧任务和关闭自动的任务不触发新候选',async()=>{
 const items=Array.from({length:6},()=>({file:'v.png',scene:'scene.png',review:'待核',inspection:{}}))
 for(const opt of [{automatic:false},{automatic:true,parent:'prev'},{automatic:true,cfg:{...cfg,board:asBoard(raw)}}]){
  const job={cfg:{...cfg,board:liveBoard()},items,...opt}
  for(const fn of [directLife,polishEvidence,fitScene])await fn({job,signal:new AbortController().signal,run:()=>assert.fail('不应生成')})
 }
})

import {commercialVerdict,onlyMargins,offerAllowed,retryPerson,reviewOffer,buyerHandling} from '../conversion.mjs'
import {namePair} from '../public/studio-light.mjs'
const salesBoard=(first=false)=>asBoard({...raw,edition:3,visual:{...act,retail:18,noun:'斜挎包',choice:'对比扣数，双扣再选',backup:'握住顶部提手'}},first)
test('原片三案保留完整品名和现场选购依据，旧策划不补新字段',()=>{
 assert.deepEqual(namePair('四轮洗衣篮推车架','推车架'),['四轮洗衣篮','推车架'])
 const board=selectBoard(salesBoard(),reviews,false)
 const saved=validate({...cfg,board}).board
 assert.equal(saved.campaign.visual.retail,18)
 assert.match(campaignPanel(saved.campaign,String),/对比扣数/)
 assert.match(storyPrompt({...cfg,board},3,'遮挡'),/握住顶部提手/)
 assert.equal(liveBoard().campaign.visual.retail,undefined)
})
test('仅文字边距问题可以转交排版检查，存在结构或方向风险必须保留返工',()=>{
 assert.equal(onlyMargins('需重做，文字边距不足'),true)
 for(const issue of ['拉片偏宽','浮雕方向翻转','商品错位','文字有误','比例不符','原标模糊','手指穿模']){
  assert.equal(onlyMargins('文字偏低，'+issue),false)
 }
})
test('首图和选购卡五项各自否决，禁用虚构承诺、重复标题和劝退式收尾',()=>{
 const p={identity:true,clear:true,evidence:true,useful:true,better:true,reason:'部件和取舍清晰'}
 assert.ok(commercialVerdict(p).use)
 for(const k of Object.keys(p).slice(0,5)){
  assert.equal(commercialVerdict({...p,[k]:false}).use,false)
  assert.throws(()=>commercialVerdict({...p,[k]:null}))
 }
 const job={cfg:{...cfg,board:salesBoard()},items:[]}
 assert.equal(offerAllowed(job,4,{head:'看看双扣',sub:'想用单扣就另选'},true),false)
 assert.equal(offerAllowed(job,4,{head:'先看扣数',sub:'习惯双扣可以选这款'},true),true)
 assert.equal(offerAllowed(job,4,{head:job.cfg.board.rows[0].head,sub:'习惯双扣可以选这款'},true),false)
})
test('仅两次中景落选才拍现场检查，手与商品接触证据不明即回退',async t=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'buyer18-'))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const ref=path.join(base,'test.png')
 fs.writeFileSync(ref,'test')
 const items=Array.from({length:6},()=>({file:'test.png',inspection:{}}))
 const job={automatic:true,refs:['test.png'],cfg:{...cfg,board:salesBoard()},items}
 const it=items[3]
 Object.assign(it,{scene:'scene.png',lifeProofs:[{reason:'遮挡'},{reason:'悬空'}]})
 assert.ok(retryPerson(job,it))
 assert.equal(retryPerson({...job,parent:'old'},it),false)
 assert.equal(retryPerson(job,{...it,live:{use:true}}),false)
 const run=async({copy})=>copy?{answer:JSON.stringify({...evidence,contact:false})}:{image:ref}
 await buyerHandling({job,base,run,signal:new AbortController().signal,check:()=>({size:'1254',problems:[]})})
 assert.equal(it.file,'test.png')
 assert.equal(it.handling.use,false)
 assert.ok(!retryPerson(job,it))
})
test('白底前置时保留第一个图位，实际渲染首图和选购卡后独立选片',async t=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'offer18-'))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const sharp=createRequire(import.meta.url)('sharp')
 await sharp({create:{width:390,height:540,channels:3,background:'#433A32'}}).extend({left:125,right:125,top:50,bottom:50,background:'white'}).png().toFile(path.join(base,'ref.png'))
 const items=Array.from({length:6},()=>({file:'ref.png',inspection:{}}))
 const job={automatic:true,refs:['ref.png'],cfg:{...cfg,platform:'亚马逊',board:salesBoard(true)},items}
 const proof={identity:true,clear:true,evidence:true,useful:true,better:true,reason:'原件和对照部位清楚'}
 const run=async({files})=>({answer:JSON.stringify(files.length===3?{cover:{head:'前袋斜挎包',sub:'小物放在前袋里'},buy:{head:'先比扣数',sub:'偏好双扣可选这款',box:[250,330,640,650]}}:{cover:{...proof,better:false},buy:proof})})
 await reviewOffer({job,base,run,signal:new AbortController().signal,check:()=>({size:'1254',problems:[]})})
 assert.equal(items[0].file,'ref.png')
 assert.equal(items[1].offer.use,false)
 assert.equal(items[5].file,'buying-proof.png')
 assert.equal((await sharp(path.join(base,items[5].file)).metadata()).width,1254)
})

import {needsResult,verifyVisibility} from '../conversion.mjs'
test('结果复拍只对入选且动作含糊的中景尝试一次，光影复排保留历史版本',async()=>{
 const a={live:{use:true},copy:'轻抬夹身／对准水果'}
 assert.equal(needsResult(a),true)
 for(const other of [{handling:{}},{outcome:{use:false}},{live:{use:false}},{copy:'抹布擦过台面'}])assert.equal(needsResult({...a,...other}),false)
 const job={automatic:true,cfg:{board:{campaign:{visual:{story:17}}}}}
 await verifyVisibility({job,signal:new AbortController().signal,run:()=>assert.fail()})
})

import {railLines} from '../public/fidelity.mjs'
import {closingNeeded,compareWindow} from '../conversion.mjs'
test('窄列避免标点起行，选购条件不武断承诺，窗光候选不替换未通过的实物',async t=>{
 const line='洗衣篮推着走，省得一路提'
 const lines=railLines(line)
 assert.equal(lines.join(''),line)
 assert.ok(lines.every(s=>!s.startsWith('，')))
 const it={inspection:{},copy:'看尺寸／一样就合用',review:'相符 · 已核验'}
 assert.ok(closingNeeded(it,true))
 assert.equal(closingNeeded({...it,closing:{use:false}},true),false)
 assert.equal(closingNeeded({...it,copy:'对照侧袋开口'},true),false)
 assert.ok(closingNeeded({...it,visibility:{use:false}},false))
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'window18-'))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const sharp=createRequire(import.meta.url)('sharp')
 await sharp({create:{width:390,height:540,channels:3,background:'#D3D5D2'}}).extend({left:125,right:125,top:50,bottom:50,background:'white'}).png().toFile(path.join(base,'ref.png'))
 const board=salesBoard(),row=board.rows[0]
 const items=[{...it,review:'待核 · 对照明暗',file:'ref.png',copy:row.head+'／'+row.sub}]
 const job={automatic:true,refs:['ref.png'],cfg:{...cfg,board},items}
 const run=async()=>({answer:JSON.stringify({identity:false,clear:true,evidence:true,useful:true,better:true,reason:'原标改变'})})
 await compareWindow({job,base,run,signal:new AbortController().signal,check:()=>({size:'1254',problems:[]})})
 assert.equal(items[0].windowProof.use,false)
 assert.equal(items[0].file,'ref.png')
})

import {protectContext,auditContext,labelContact} from '../conversion.mjs'
test('场景再审发现原标风险，只允许回退到已通过的原片分栏，不能覆盖新选片',async()=>{
 const signal=new AbortController().signal
 const board=salesBoard(),items=Array.from({length:6},()=>({}))
 const job={automatic:true,cfg:{...cfg,board},items}
 const it=items[3]
 Object.assign(it,{file:'placed.png',contextProof:{file:'scene-action.png',identity:false,reason:'图案有异'},
  inspection:{candidate:'04-review.png',mode:'scene',used:true,recheck:{state:'待核'},first:{fix:{head:'侧袋分放',sub:'看清侧袋位置'}}}})
 const opts={job,signal,base:'test',check:()=>({size:'1254',problems:[]})}
 protectContext(opts)
 assert.equal(it.contextFallback,undefined)
 it.file=it.contextProof.file
 protectContext(opts)
 assert.equal(it.contextFallback.use,false)
 assert.match(it.review,/待核/)
 it.inspection.recheck={state:'相符',reason:'侧袋清楚'}
 protectContext(opts)
 assert.equal(it.contextFallback.use,true)
 assert.equal(it.file,'04-review.png')
 assert.equal(it.previous,'scene-action.png')
 for(const fn of [auditContext,labelContact])await fn({...opts,job:{...job,parent:'id'},run:()=>assert.fail()})
})

import {chooseSet,approved,canReviewSet,reviewSet,prepareProofs,wholeSet,identifyBaseline,standards,commerceNotes} from '../whole-set.mjs'
import {patchBounds} from '../public/fidelity.mjs'
import {createHash} from 'node:crypto'
const verified={identity:true,readable:true,evidence:true,useful:true,stronger:true,reason:'对照位置明确'}
const rose={key:'room',modes:['room'],score:[5,4,4,4],why:'利益更清楚',coherent:true,noLoss:true}
test('整套商业复核逐项否决，单图高分不能抵消信任或决策退步',()=>{
 for(let i=0;i<4;i++){
  const p=[5,5,5,5];p[i]=3
  assert.equal(chooseSet([{...rose,score:p}],[4,4,4,4],{room:true}),undefined)
 }
 for(const candidate of [{score:[4,4,4,4]},{noLoss:false},{coherent:false}]){
  assert.equal(chooseSet([{...rose,...candidate}],[4,4,4,4],{room:true}),undefined)
 }
 assert.throws(()=>chooseSet([{...rose,score:[5,6,4,4]}],[4,4,4,4],{room:true}))
 const all={...rose,key:'room-answer',modes:['room','answer'],score:[5,5,5,5]}
 assert.equal(chooseSet([all,{...rose}],[4,4,4,4],{room:true,answer:false}).key,'room')
 assert.equal(chooseSet([{...all,score:rose.score},{...rose}],[4,4,4,4],{room:true,answer:true}).key,'room')
 assert.equal(approved({mode:'room'},{...verified,identity:'false'}),false)
 const actor={...verified,person:true,grounded:true,contact:true,result:true,distinct:true}
 assert.ok(approved({mode:'label'},actor))
 for(const k of ['identity','person','grounded','contact','result','distinct'])assert.equal(approved({mode:'label'},{...actor,[k]:false}),false)
})
test('三基准按原图哈希绑定，旧任务、禁字和未通过保真核对的套图不再叠加',async()=>{
 const pins=JSON.parse(fs.readFileSync(new URL('../benchmarks.json',import.meta.url)))
 assert.deepEqual(standards,{commercial:'V5.12',interaction:'V5.17',fidelity:'V5.18'})
 assert.equal(pins.items.filter(p=>p.direct).length,10)
 assert.equal(pins.items.filter(p=>p.historic).length,5)
 assert.equal(new Set(pins.items.flatMap(p=>p.fidelity)).size,120)
 assert.equal(identifyBaseline(pins.items[2].source),'03')
 assert.equal(identifyBaseline('unknown'),null)
 const board=salesBoard()
 const items=Array.from({length:6},()=>({file:'photo.png',review:'相符 · 已核对',inspection:{},scene:'desk.png'}))
 const job={cfg:{...cfg,checks:[true,true,true],board},automatic:true,items}
 assert.equal(canReviewSet(job),false)
 board.campaign.visual.whole=19
 assert.equal(validate({...cfg,board}).board.campaign.visual.whole,19)
 assert.ok(canReviewSet(job))
 for(const change of [{parent:'earlier'},{redo:0},{automatic:false},{cfg:{...job.cfg,language:'无新增文字'}},{cfg:{...job.cfg,checks:[true,true,false]}}]){
  await wholeSet({job:{...job,...change},signal:new AbortController().signal,run:()=>assert.fail()})
 }
 items[4].review='待核 · 没有证据'
 assert.equal(canReviewSet(job),false)
})
test('原标合成保留宽高关系，拒绝超出边界、错位比例和过大区域',()=>{
 const p={source:[100,100,240,180],target:[230,370,370,450]}
 assert.deepEqual(patchBounds(p,1000,1000,1000,1000).d,[230,370,140,80])
 for(const target of [[0,0,600,600],[0,0,140,30],[30,34,42,41],[3,7,131,1012]])assert.equal(patchBounds({...p,target},1000,1000,1000,1000),null)
})
test('真实合成与整套选片，保留白底前置、未改图位、哈希校验和原片标识',async t=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'proof19-'))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const png=createRequire(import.meta.url)('sharp')
 const file=path.join(base,'photo.png')
 await png({create:{width:600,height:380,channels:3,background:'#28597A'}}).extend({left:60,right:60,top:170,bottom:170,background:'white'}).png().toFile(file)
 await png({create:{width:720,height:720,channels:3,background:'#C7AC8A'}}).png().toFile(path.join(base,'label-touch.png'))
 const board=salesBoard(true)
 board.campaign.visual.whole=19
 const items=Array.from({length:6},()=>({file:'photo.png',review:'相符 · 已核对',inspection:{},scene:'photo.png'}))
 const job={cfg:{...cfg,checks:[true,true,true],platform:'亚马逊',board},automatic:true,items,refs:['photo.png']}
 const actor={file:'label-touch.png',person:true,grounded:true,contact:true,copy:true,outcome:true,distinct:true,head:'收拾桌面',sub:'一手扶包整理图纸'}
 items[4].labelTouch=actor
 const opts={job,base,signal:new AbortController().signal,check:()=>({size:'1254',problems:[]})}
 const plan={tone:'warm',cover:{head:'双扣随行包',sub:'上班拿包不费事'},buy:{head:'拉片在哪边',sub:'正对包身在左侧',check:'先比常用包的拉片位置',box:[180,310,450,600]},actor,patch:{source:[300,310,450,390],target:[400,400,550,480]}}
 const p=await prepareProofs(opts,plan)
 assert.deepEqual(p.drafts.map(v=>v.i),[1,5,4])
 const pixels=await png(path.join(base,'set-label.png')).removeAlpha().raw().toBuffer()
 assert.deepEqual([...pixels.subarray((312*720+332)*3,(312*720+332)*3+3)],[40,89,122])
 assert.equal(p.baseline[0],createHash('sha256').update(fs.readFileSync(file)).digest('hex'))
 const fake=structuredClone(p);fake.baseline[0]='corrupt'
 await assert.rejects(reviewSet(opts,fake),/对照源/)
 const offset=parseInt(p.ref.slice(0,4),16)%6
 const scores=[[3,4,4,3],[5,4,4,3],[3,4,4,5],[3,5,5,5],[5,5,5,5],[5,5,5,5]].map(score=>({...rose,score}))
 let calls=0
 await reviewSet({...opts,run:async()=>({answer:JSON.stringify(calls++?{sets:scores.slice(offset).concat(scores.slice(0,offset))}:{room:{...verified,identity:false},answer:verified,label:verified})})},p)
 assert.deepEqual(job.commerce.chosen,['answer'])
 assert.equal(items[5].file,'set-answer.png')
 assert.equal(items[0].file,'photo.png')
 assert.equal(items[1].file,'photo.png')
 assert.equal(items[4].file,'photo.png')
 assert.match(commerceNotes(job.commerce),/单图证据不足/)
})
import {shelfDecision} from '../whole-set.mjs'
test('缩略图落后、原标不明或没有可用备选均保留对照首图',()=>{
 const base={...rose,key:'control',score:[3,4,4,3],rank:1}
 const alt={...rose,key:'sweep',rank:2,identity:true,evidence:true,clear:true}
 assert.equal(shelfDecision([base,alt]).key,'control')
 assert.equal(shelfDecision([base,{...alt,rank:1,identity:false}]).key,'control')
 assert.equal(shelfDecision([base,{...alt,rank:1}]).key,'sweep')
 assert.equal(shelfDecision([base,{...alt,rank:1,score:[5,4,3,5]}]).key,'control')
 assert.throws(()=>shelfDecision([base,{...alt,rank:0}]))
})

import {photoDecision} from '../whole-set.mjs'
test('实景比选须同时超过已审稿和改版前首图，原标不明禁止换图',()=>{
 const board=salesBoard()
 const job={cfg:{...cfg,board},items:board.rows.map(r=>({copy:r.head}))}
 const previous={...rose,rank:2,score:[3,3,3,3]}
 const fresh={...rose,identity:true,clear:true,evidence:true,rank:1}
 const checks={...verified,mark:true,shape:true,hardware:true,shadow:true,quantity:true,legible:true}
 const data={head:'双扣翻盖包',sub:'拉片就在翻盖上',rows:[previous,fresh,{...previous,rank:3}],checks}
 const check=v=>photoDecision(job,0,{...data,...v},['kept','photo','original']).use
 assert.ok(check({}))
 for(const key of ['mark','shape','hardware','shadow','quantity','legible'])assert.equal(check({checks:{...checks,[key]:false}}),false)
 assert.equal(check({rows:[previous,fresh,{...previous,score:[4,4,5,3]}]}),false)
 assert.equal(check({rows:[previous,{...fresh,rank:3},previous]}),false)
 assert.equal(check({sub:'绝对不会拉坏'}),false)
})
