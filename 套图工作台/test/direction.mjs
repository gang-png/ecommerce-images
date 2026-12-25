import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {defaultState} from '../public/model.mjs'
import {contrast} from '../public/selling.mjs'
import {composition21,titleTones} from '../public/fidelity.mjs'
import {clearFrameWindows,softenRim} from '../public/studio-light.mjs'
import {directionPrompt,takes,eligible21,select21,digest,scoreCard21,needsScene21,recoverScene,rateDelivery,shoot,weights21} from '../direction.mjs'

function job(){
 const visual={studio:21,calibrate:20,noun:'纸巾盒'}
 const concepts=['前抽纸巾盒','横口纸巾盒','厨房纸巾盒'].map(s=>({plan:[[s,'不用留出上方空间']]}))
 const board={campaign:{visual,concepts},sales:{},rows:[]}
 return {automatic:true,refs:['photo.jpg'],cfg:{...defaultState(),board,sequence:'commercial'},
  items:Array.from({length:6},(_,i)=>({file:i+'.png',cover:i===0}))}
}
test('新策划只接管自动中文方图，有多图、服饰、手工重做或禁字时不改变原有流程',()=>{
 const j=job()
 assert.ok(eligible21(j))
 for(const change of [{parent:'old'},{proof:true},{refs:['a','b']},{automatic:false},{redo:0}])assert.equal(eligible21({...j,...change}),false)
 for(const change of [{language:'英语'},{ratio:'2:3'},{checks:[true,true,false]},{sequence:'standard'}])assert.equal(eligible21({...j,cfg:{...j.cfg,...change}}),false)
 j.cfg.board.wear=true;assert.equal(eligible21(j),false);j.cfg.board.wear=false
 j.cfg.platform='亚马逊';j.items[0].cover=false;j.items[1].cover=true;assert.ok(eligible21(j))
 delete j.cfg.board.campaign.visual.studio
 assert.equal(eligible21(j),false)
})
test('生活与品牌各有不同策划，原片台面对照文字保持一致，环境明确排除商品',()=>{
 const b=job().cfg.board,choices=takes(b)
 assert.equal(choices[1].copy,choices[2].copy)
 assert.equal(new Set(choices.map(t=>t.head)).size,3)
 assert.match(directionPrompt(b,'A'),/厨房纸巾盒/)
 assert.match(directionPrompt(b,'B'),/横口纸巾盒/)
 assert.match(directionPrompt(b,'plate'),/严禁出现本品/)
})
test('窄高走侧栏，分离配件保留原底，渐变两端均有合格字色对比',()=>{
 assert.ok(composition21(.5,'high','floor').rail)
 assert.equal(composition21(1.25,'front','desk').rail,false)
 assert.equal(composition21(.6,'separate','none').supported,false)
 for(const paper of ['#183B3C','#ffffff',undefined])
  for(const tone of titleTones('#FFF8EB','#F5C362',paper))assert.ok(contrast(tone,'#ffefd8')>=4.5)
})
test('细框开孔要求明确大孔和成组小孔，不去除独立浅色标识',()=>{
 const p=new Uint8ClampedArray(32).fill(255)
 const regions=[{pixels:[1,2],fraction:.85},{pixels:[3],fraction:.73},{pixels:[4],fraction:.51}]
 assert.equal(clearFrameWindows(p,regions),0)
 assert.equal(clearFrameWindows(p,[{large:true,pixels:[5],fraction:.98},...regions]),4)
 assert.equal(p[4*4+3],255)
})
test('边缘过渡不能改写原标颜色、内部高光或透明背景',()=>{
 const a=new Uint8ClampedArray(7*7*4).fill(255)
 const center=24*4,edge=center-4
 a[edge-1]=0;a[edge-4-7*4+3]=0;a[edge-7*4]=30
 softenRim(a,7,7)
 assert.ok(a[edge+3]<255);assert.equal(a[edge-1],0)
 assert.equal(a[edge-7*4+3],255);assert.equal(a[center+3],255)
})
test('商业首图必须双向排名不下降且四项有净增益，品牌有疑点一票否决',()=>{
 const keys=['original','B','A']
 const item=(rank,score)=>({rank,score,why:'可核查',identity:true,legible:true,grounded:true,evidence:true,coherent:true})
 const p={size:144,order:keys,rows:[item(3,[3,4,4,4]),item(2,[4,4,4,4]),item(1,[5,5,5,5])]}
 const q=structuredClone(p);q.size=216;q.order.reverse();q.rows.reverse()
 q.rows[0].identity=false
 assert.equal(select21(keys,[p,q]).winner,'B')
 p.rows[1].score[3]=3
 assert.equal(select21(keys,[p,q]).winner,'original')
 q.size=144;assert.throws(()=>select21(keys,[p,q]))
})
test('七项百分制与历史四项评分分开，功效及缺失项不可猜测',()=>{
 const score=points=>scoreCard21({points,why:'说明',action:1,proof:'人物在摆放'})
 assert.equal(weights21.reduce((n,v)=>n+v,0),100)
 assert.equal(score(Array(7).fill(5)).total,100)
 assert.equal(score([5,0,0,0,0,0,0]).total,25)
 assert.throws(()=>score([1,2,3]));assert.throws(()=>score([1,2,3,4,5,6,1]))
})
test('成品有疑点不发布商业分，评分途中被替换不能沿用旧结论',async()=>{
 const j=job(),base=fs.mkdtempSync(path.join(os.tmpdir(),'market21-'))
 try{
  for(const f of [...j.refs,...j.items.map(t=>t.file)])fs.writeFileSync(path.join(base,f),f)
  j.release20={first:{hashes:[digest(path.join(base,j.refs[0]))]}}
  const opts={job:j,base,signal:new AbortController().signal}
  await rateDelivery(opts);assert.ok(j.card21.hold);delete j.card21
  for(const t of j.items)t.final20={state:'相符',sha:digest(path.join(base,t.file))}
  await assert.rejects(rateDelivery({...opts,run:async({files})=>{fs.writeFileSync(files[6],'changed');return {answer:'{}'}}}),/评分期间/)
  assert.equal(j.card21,undefined)
 }finally{fs.rmSync(base,{recursive:true,force:true})}
})
test('空场景只拍一次，禁用任意文件名，不能覆盖已存在候选',async()=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'stage21-'))
 try{
  const photo=path.join(base,'ref.jpg');fs.writeFileSync(photo,'source')
  let calls=0
  const opts={base,photo,board:job().cfg.board,signal:new AbortController().signal,run:async()=>{calls++;return {image:photo}}}
  await shoot(opts,'plate');await shoot(opts,'plate')
  await assert.rejects(shoot(opts,'../out'),/无效/)
  assert.equal(calls,1)
 }finally{fs.rmSync(base,{recursive:true,force:true})}
})
test('实景通过后不重拍，静物复试只允许一次且不能改动已评分任务',()=>{
 const j=job()
 j.art21={};j.release20={}
 const t=j.items[0]
 t.file='stage21-B.png';t.final20={state:'相符'}
 assert.equal(needsScene21(j),false)
 t.final20.state='待核'
 assert.equal(needsScene21(j),true)
 t.file='safe20-0.png';t.final20.state='相符'
 assert.equal(needsScene21(j),true)
 j.art21.recovery={used:false}
 assert.equal(needsScene21(j),false)
 delete j.art21.recovery;j.card21={total:81}
 assert.equal(needsScene21(j),false)
})
test('复试拒绝无品名的提案，缺失摘要时先拦截，交付文件保持原状',async()=>{
 const j=job(),base=fs.mkdtempSync(path.join(os.tmpdir(),'recover21-'))
 try{
  j.art21={};j.release20={first:{rows:[{reason:'未见操作'}],hashes:[]}}
  const hashes=j.release20.first.hashes
  for(const f of [...j.refs,...j.items.map(t=>t.file)]){
   fs.writeFileSync(path.join(base,f),f);hashes.push(digest(path.join(base,f)))
  }
  j.items.forEach((t,i)=>t.final20={state:'相符',sha:hashes[i+1]})
  let calls=0
  const opts={job:j,base,signal:new AbortController().signal,run:async()=>{calls++;return {answer:'{"ideas":[{"head":"看这里","sub":"特别好看"}]}'}}}
  const saved=structuredClone(j.items)
  await recoverScene(opts);assert.equal(calls,1);assert.deepEqual(j.items,saved)
  delete j.art21.recovery
  fs.writeFileSync(path.join(base,j.items[2].file),'changed')
  await assert.rejects(recoverScene(opts),/文件已变化/);assert.equal(calls,1)
 }finally{fs.rmSync(base,{recursive:true,force:true})}
})
import {staticUse,stillPrompt,useVeto}from'../assurance.mjs'
test('第四格静物只补一次，尊重无人要求，复杂纹样和疑点图不进入补拍',()=>{
 const j=job(),b=j.cfg.board
 Object.assign(b.campaign.visual,{story:17,moment:'早餐',touch:'手按盒盖',result:'纸巾露出'})
 j.art21={};j.release20={first:{rows:j.items.map(()=>({reason:'只见分栏'}))}}
 j.items.forEach(t=>Object.assign(t,{inspection:{},final20:{state:'相符'}}))
 Object.assign(j.items[3],{scene:'scene.png',file:'safe20-3.png'})
 assert.equal(staticUse(j),true)
 assert.match(stillPrompt(j),/只见分栏/)
 j.cfg.brief='不要人物'
 assert.equal(staticUse(j),false)
 j.cfg.brief=''
 b.item={anchors:'复杂纹样'}
 assert.equal(staticUse(j),false)
 delete b.item;j.items[1].final20.state='待核'
 assert.equal(staticUse(j),false)
 j.items[1].final20.state='相符';j.release20.core={use:false}
 assert.equal(staticUse(j),false)
 delete j.release20.core;j.items[3].file='life-story.png'
 assert.equal(staticUse(j),false)
})
test('补拍通过但其他格被否决时显示实际阻塞图位',()=>{
 const rows=Array.from({length:6},()=>({state:'相符',reason:'手扶纸巾盒，纸巾已抽出'}))
 assert.equal(useVeto({rows,core:true},false),'')
 assert.match(useVeto({rows,core:false},true),/用途结果。候选文案/)
 rows[2]={state:'待核',reason:'弧带处未见握持'}
 assert.equal(useVeto({rows,core:true},false),'图 3 待核 · 弧带处未见握持')
})
