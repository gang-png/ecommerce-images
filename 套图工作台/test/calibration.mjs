import test from 'node:test'
import assert from 'node:assert/strict'
import {featherBoundary} from '../public/studio-light.mjs'
import {crossCheck,calibrate} from '../calibration.mjs'
import {defaultState} from '../public/model.mjs'

const row=(rank,score=[3,3,3,3])=>({rank,score,identity:true,legible:true,grounded:true,evidence:true,coherent:true,why:'实拍对照'})
const keys=['original','proposal']
const better=row(1,[4,3,3,3])
function result(last=better,first=better){
 return crossCheck(keys,[{order:keys,rows:[row(2),first]},{order:[...keys].reverse(),rows:[last,row(2)]}],{proposal:true})
}
test('两轮交换顺序后重新映射同一候选，任一轮证据或信任退步即阻止替换',()=>{
 assert.equal(result().winner,'proposal')
 for(const key of ['grounded','identity','coherent','legible','evidence']){
  assert.equal(result({...better,[key]:false}).winner,'original')
 }
 assert.equal(result(row(1,[5,5,2,5])).winner,'original')
 assert.equal(result(row(2,[4,4,4,4]),row(2,[5,5,5,5])).winner,'original')
 assert.equal(result(row(1),row(1)).winner,'original')
 assert.throws(()=>result(row(3)))
 assert.throws(()=>result(row(1,[4,4,4,8])))
})
test('位置反转未执行或记录缺失时拒绝选片',()=>{
 assert.throws(()=>crossCheck(keys,[{order:keys},{order:keys}],{}))
 assert.throws(()=>crossCheck(keys,[{order:keys,rows:[row(1)]},{order:[...keys].reverse()}],{}))
})
test('保留首图的选购改进可独立胜出，首图名次反转不得被其他分数覆盖',()=>{
 const a=[...keys,'other'],rows=[row(2),better,row(2,[3,3,3,4])]
 const b=[rows[2],{...better,rank:3},row(1)]
 assert.equal(crossCheck(a,[{order:a,rows},{order:[...a].reverse(),rows:b}],{proposal:true,other:false}).winner,'other')
})
test('白底边缘只在狭窄过渡区去除白色污染，保留实心商标和浅色商品',()=>{
 const p=new Uint8ClampedArray(12*10*4)
 for(let y=0;y<10;y++)for(let x=2;x<12;x++){
  const tone=x===2?150:x===7?255:45
  p.set([tone,tone,tone,255],(y*12+x)*4)
 }
 const before=p.slice()
 assert.ok(featherBoundary(p,12,10)>0)
 const m=(12*5+2)*4
 assert.ok(p[m]<60&&p[m+3]>90&&p[m+3]<160)
 assert.deepEqual(p.slice(m+4,m+36),before.slice(m+4,m+36))
 const pale=before.map((v,i)=>i%4===3?v:246)
 assert.equal(featherBoundary(pale,12,10),0)
})
test('原片缺失导致双向终验异常时同时复原图片和策划，保留候选记录',async()=>{
 const job={items:[{file:'changed.png'}],refs:['absent.jpg'],commerce:{},cfg:{...defaultState(),sequence:'commercial',board:{campaign:{visual:{calibrate:20}},rows:[{head:'新'}]}}}
 const control=structuredClone(job)
 control.items[0].file='prior.png';control.cfg.board.rows[0].head='旧'
 await assert.rejects(calibrate({job,base:'.',signal:new AbortController().signal},control))
 assert.deepEqual(job.items,control.items)
 assert.equal(job.cfg.board.rows[0].head,'旧')
 assert.ok(job.commerce.calibration.error)
 assert.deepEqual(job.commerce.calibration.files,['changed.png'])
})

import {nextAction,enabled,evidenceGain,releaseSet} from '../assurance.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
function sample(){
 const visual={story:17,calibrate:20,touch:'指尖',moment:'早餐',result:'夹起了水果'}
 const board={campaign:{visual},rows:Array.from({length:6},()=>({head:'标题'}))}
 const cfg={...defaultState(),sequence:'commercial',board}
 const items=Array.from({length:6},(_,i)=>({file:'image-'+i+'.png',size:'1080 × 1080',inspection:{},review:'相符 · 实物',problems:[]}))
 return {automatic:true,cfg,items,refs:['ref.png']}
}
test('人物结果补拍限制在前两张中景未通过且没有真实使用结果的自动任务',()=>{
 const job=sample(),it=job.items[3]
 it.scene='scene.png';it.lifeProofs=[{use:false},{use:false}]
 assert.ok(enabled(job));assert.ok(nextAction(job))
 it.live={use:true};assert.equal(nextAction(job),false)
 it.live.use=false;job.cfg.brief='不要人物';assert.equal(nextAction(job),false)
 job.cfg.brief='';it.protectedLayer={verified:true};assert.equal(nextAction(job),false)
 job.parent='old';assert.equal(enabled(job),false)
 job.parent=null;job.cfg.board.campaign.visual.calibrate=undefined;assert.equal(enabled(job),false)
})
test('动作结果也需要完整六图复核，虚假提高、同分与证据退步都不能替换',()=>{
 const prior=row(1),next={...row(1,[3,3,4,4]),noLoss:true}
 assert.ok(evidenceGain(prior,next))
 for(const v of [{noLoss:false},{score:[3,2,4,5]},{score:[3,3,3,3]},{score:[4,4,4]},{score:[3,4,4,6]}])assert.equal(evidenceGain(prior,{...next,...v}),false)
})
test('交付前按原片与实际六文件复验，初审疑点不能被终审一键消除',async()=>{
 const job=sample(),base=fs.mkdtempSync(path.join(os.tmpdir(),'proof20-'))
 try{
  job.items[1].review='待核 · 触点'
  const rows=job.items.map(()=>({state:'相符',reason:'核对数量'}))
  rows[3]={state:'重做',reason:'多了配件'}
  for(const f of [job.refs[0],...job.items.map(v=>v.file)])fs.writeFileSync(path.join(base,f),f)
  const run=async({files})=>{
   assert.deepEqual(files.map(f=>path.basename(f)),['ref.png',...job.items.map(v=>v.file)])
   return {answer:JSON.stringify({rows})}
  }
  await releaseSet({job,base,signal:new AbortController().signal,run})
  assert.equal(job.release20.first.hashes.length,7)
  assert.deepEqual(job.items.map(v=>v.final20.state),['相符','待核','相符','需重做','相符','相符'])
 }finally{fs.rmSync(base,{force:true,recursive:true})}
})

test('终审请求异常不会损坏当前选片，可原样继续复核',async()=>{
 const job=sample(),base=fs.mkdtempSync(path.join(os.tmpdir(),'retry20-')),old=structuredClone(job)
 try{
  for(const f of [job.refs[0],...job.items.map(v=>v.file)])fs.writeFileSync(path.join(base,f),f)
  await assert.rejects(releaseSet({job,base,signal:new AbortController().signal,run:async()=>{throw Error('本张处理超时')}}),/超时/)
  assert.deepEqual(job,old)
 }finally{fs.rmSync(base,{force:true,recursive:true})}
})
test('曝光不足时不以文字相同替代原片检查，拒绝复核途中文件变化',async()=>{
 const job=sample(),base=fs.mkdtempSync(path.join(os.tmpdir(),'stale20-'))
 try{
  for(const f of [job.refs[0],...job.items.map(v=>v.file)])fs.writeFileSync(path.join(base,f),f)
  const run=async({files})=>{fs.writeFileSync(files[2],'changed');return {answer:'{}'}}
  await assert.rejects(releaseSet({job,base,signal:new AbortController().signal,run}),/文件已改变/)
  assert.equal(job.release20,undefined)
 }finally{fs.rmSync(base,{force:true,recursive:true})}
})

import {needsTitle,titleValid,namedClaim} from '../benefit.mjs'
import {liftBackdrop} from '../public/studio-light.mjs'
test('终审回退丢了品名时重验购买利益，不能用空泛形容填补',()=>{
 const j=sample();j.release20={};j.cfg.board.campaign.visual.noun='纸巾盒'
 j.items[0].final20={state:'相符'};j.items[0].copy='木纹顶板／与黑色盒身分界清晰';j.items[3].scene='scene.png'
 assert.equal(needsTitle(j),true)
 assert.equal(titleValid('前抽纸巾盒','与黑色盒身分界清晰','纸巾盒'),false)
 assert.equal(titleValid('木纹顶板','朝前抽纸不用掀盖','纸巾盒'),false)
 assert.ok(titleValid('前抽纸巾盒','抽纸不占上方空间','纸巾盒'))
 j.items[0].copy='前抽纸巾盒／抽纸不占上方空间'
 assert.equal(needsTitle(j),false)
 j.items[0].final20.replaced=true;assert.equal(needsTitle(j),true)
 j.release20.title={used:true};assert.equal(needsTitle(j),false)
})
test('挂带两端镂空须成对，保留中间原标与单独的浅色零件',()=>{
 const w=161,h=30
 function fixture(both){
  const p=new Uint8ClampedArray(w*h*4)
  for(let y=5;y<25;y++)for(let x=3;x<158;x++){
   const white=(x>7&&x<17||x>77&&x<83||both&&x>143&&x<153)&&y>10&&y<20
   p.set(white?[245,245,245,255]:x<27||x>133?[33,33,33,255]:[232,105,30,255],4*(y*w+x))
  }
  assert.ok(liftBackdrop(p,w,h,new Uint32Array(w*h)))
  return x=>p[4*(15*w+x)+3]
 }
 const paired=fixture(true)
 assert.equal(paired(12),0);assert.equal(paired(148),0);assert.equal(paired(80),255)
 assert.equal(fixture(false)(12),255)
})

test('只给原句补一次品名，重合字不重复，疑问句不硬拼',()=>{
 assert.deepEqual(namedClaim('窄底宽口／杯口比杯底宽','漱口杯'),{head:'窄底宽口漱口杯',sub:'杯口比杯底宽'})
 assert.equal(namedClaim('分区收纳／小物各有位置','收纳盒').head,'分区收纳盒')
 for(const s of ['朝前抽纸巾盒／抽纸不占上方空间','放得下？／先量台面','上下两层可以放／摆放更整齐','原句'])assert.equal(namedClaim(s,'纸巾盒'),undefined)
})

import {settleDoubts} from '../assurance.mjs'
test('终审后文件被换过，存疑图不能沿用历史证据',async()=>{
 const job=sample(),base=fs.mkdtempSync(path.join(os.tmpdir(),'different20-'))
 try{
  for(const f of [job.refs[0],...job.items.map(v=>v.file)])fs.writeFileSync(path.join(base,f),f)
  job.items.forEach(t=>t.final20={state:'待核',sha:'0'})
  job.release20={first:{hashes:['0']}}
  await assert.rejects(settleDoubts({job,base,signal:new AbortController().signal}),/存档与当前文件不符/)
  assert.equal(job.release20.doubts,undefined)
 }finally{fs.rmSync(base,{force:true,recursive:true})}
})

test('静物补救有上限，连续两次没有可核验的替代时保留疑点和文件',async()=>{
 const job=sample(),base=fs.mkdtempSync(path.join(os.tmpdir(),'limits20-'))
 try{
  for(const f of [job.refs[0],...job.items.map(v=>v.file)])fs.writeFileSync(path.join(base,f),f)
  const rows=job.items.map((_,i)=>i===3?{state:'待核',reason:'间距待核'}:{state:'相符',reason:'原片相符'})
  const prompts=[]
  const opts={job,base,signal:new AbortController().signal,run:async({prompt})=>{
   prompts.push(prompt)
   return {answer:JSON.stringify({rows})}
  }}
  await releaseSet(opts)
  const snapshot=structuredClone(job.items)
  await settleDoubts(opts)
  await settleDoubts(opts)
  assert.equal(prompts.length,3)
  assert.match(prompts.at(-1),/禁止效果/)
  assert.deepEqual(job.items,snapshot)
  assert.deepEqual(job.release20.facts.replaced,[])
 }finally{fs.rmSync(base,{force:true,recursive:true})}
})

import {stagingOnly,strengthenUse} from '../assurance.mjs'
test('摆放、选购与核心用途分开判断，手动限制、实物风险和复试次数优先',()=>{
 const j=sample(),it=j.items[3]
 j.release20={}
 j.items.forEach(v=>v.final20={state:'相符'})
 it.copy='茶壶就位／短嘴正朝着茶杯';it.live={file:it.file,use:true}
 assert.ok(stagingOnly(j))
 it.copy='纸面留出来／大小夹子各占一格';assert.equal(stagingOnly(j),false)
 it.file=it.live.file='buyer-touch.png';assert.ok(stagingOnly(j))
 j.cfg.brief='不要人物';assert.equal(stagingOnly(j),false);j.cfg.brief=''
 it.final20.state='待核';assert.equal(stagingOnly(j),false);it.final20.state='相符'
 it.protectedLayer={verified:true};assert.equal(stagingOnly(j),false);delete it.protectedLayer
 it.usage20={use:false};assert.equal(stagingOnly(j),false);delete it.usage20
 j.release20.core={use:false};assert.equal(stagingOnly(j),false)
})
test('用途补拍不能覆盖已通过的接触稿，输出规格不合格只留一次记录',async()=>{
 const job=sample(),base=fs.mkdtempSync(path.join(os.tmpdir(),'core20-'))
 try{
  for(const f of [job.refs[0],...job.items.map(v=>v.file)])fs.writeFileSync(path.join(base,f),f)
  const it=job.items[3];it.copy='茶壶就位／短嘴正朝着茶杯';it.live={file:it.file,use:true}
  const rows=job.items.map(()=>({state:'相符',reason:'原片相符'}))
  const opts={job,base,signal:new AbortController().signal,run:async()=>({answer:JSON.stringify({rows})})}
  await releaseSet(opts)
  const snapshot=structuredClone(job.items)
  let calls=0
  opts.run=async()=>{calls++;return {image:path.join(base,job.refs[0])}}
  opts.check=()=>({unknown:true})
  await strengthenUse(opts);await strengthenUse(opts)
  assert.equal(calls,1);assert.equal(job.release20.core.use,false)
  assert.match(job.release20.core.reason,/规格/)
  assert.deepEqual(job.items,snapshot)
 }finally{fs.rmSync(base,{force:true,recursive:true})}
})

import {disputedUse,settleUse} from '../assurance.mjs'
import {createHash} from 'node:crypto'
test('只解决用途冲突，两次换序均须指向新图，否决保真或评分退步不可进入',async()=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'results20-'))
 try{
  const job=sample(),file='core-use.png',digest=s=>createHash('sha256').update(s).digest('hex')
  for(const f of [job.refs[0],file,...job.items.map(v=>v.file)])fs.writeFileSync(path.join(base,f),f)
  const it=job.items[3]
  job.items.forEach(t=>{t.final20={state:'相符',sha:digest(t.file)};t.copy='原片实拍／原片可见'})
  const verify={core:false,hashes:[job.refs[0],...job.items.map((t,i)=>i===3?file:t.file)].map(digest),rows:job.items.map(()=>({state:'相符'}))}
  const core={prior:it.file,file,sha:digest(file),verify,before:{score:[3,3,3,3]},after:{score:[3,3,4,3],coherent:true,noLoss:true},
   verdict:{use:true,contact:true,identity:true,outcome:true,head:'纸巾已抽出',sub:'一张白纸巾捏在手中'}}
  job.release20={core,replaced:[]}
  const opts={base,signal:new AbortController().signal,check:()=>({size:'1080 × 1080',problems:[]})}
  assert.ok(disputedUse(job))
  verify.rows[0].state='待核';assert.equal(disputedUse(job),false);verify.rows[0].state='相符'
  core.after.score[1]=2;assert.equal(disputedUse(job),false);core.after.score[1]=3
  for(const both of [false,true]){
   const trial=structuredClone(job),passing={identity:true,contact:true,result:true,truthful:true,why:'抽出纸巾'}
   let count=0
   await settleUse({...opts,job:trial,run:async({files})=>{
    const reverse=count++===1
    assert.equal(path.basename(files[reverse?1:2]),file)
    return {answer:JSON.stringify({rows:reverse&&both?[passing,{}]:[{},passing]})}
   }})
   assert.equal(count,2);assert.equal(trial.items[3].file,both?file:it.file)
   assert.equal(disputedUse(trial),false)
  }
 }finally{fs.rmSync(base,{force:true,recursive:true})}
})
