import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {defaultState} from '../public/model.mjs'
import {assess25,chooseSeries25,selectPrevious,historical25,sameBrief25} from '../series.mjs'
import {options25,safe25,actionPrompt25} from '../retail25.mjs'
import {lastClose} from '../placement.mjs'
import {lens} from '../photography.mjs'

const grade=()=>({points:[2,2,2,2],note:'材质与选购事实齐全',variety:2,light:2,level:2,conflict:false})
const hash=s=>createHash('sha256').update(s).digest('hex')
function candidate(id='current'){
 const files=Array.from({length:6},(_,i)=>i+'.png'),hashes=files.map(hash),source=hash('source')
 const audit={hashes:[source,...hashes],rows:files.map(()=>({risk:0,reason:'结构一致'})),single:true,touch:true,result:true,evidence:'夹起面包'}
 return {id,version:id,files,hashes,source,audit,verified:true,grade:grade()}
}
function fixture(white=false){
 const c=candidate(),h=Number(white)
 const visual={buyer:22,photo:23,studio:21,place:24,calibrate:20,series:25,story:17,alternate:'托底',touch:'握柄',moment:'早餐'}
 const board={campaign:{visual,concepts:[{},{},{}]},rows:[],sales:{}}
 const items=c.files.map((file,i)=>({file,cover:i===h,review:'相符 · 原片一致',final20:{state:'相符',sha:c.hashes[i]}}))
 return {id:'current',when:2,state:'running',cfg:{...defaultState(),board,sequence:'commercial',platform:white?'亚马逊':'淘宝'},refs:['img.jpg'],automatic:true,
  items,release20:{},card21:{hashes:c.audit.hashes,total:80,action:2,points:[4,4,4,4,4,4,4]},choice23:{close:c.audit}}
}
test('整套门槛先于商业评分，缺图、重复、来源异常、缺证据或待核都不得拼选',()=>{
 for(const change of [
  c=>c.files.pop(),c=>c.hashes[1]=c.hashes[2],c=>c.audit.rows[0].risk=1,c=>c.audit.rows[3].risk=2,
  c=>c.grade.conflict=true,c=>c.grade.points[2]=0,c=>delete c.grade.conflict,c=>c.source='',
  c=>c.audit.hashes.reverse(),c=>c.verified=false,c=>delete c.audit.single,c=>c.grade.light=5
 ]){
  const c=candidate()
  change(c)
  assert.equal(assess25(c).eligible,false)
  const result=chooseSeries25([c],0)
  assert.equal(result.winner,null)
  assert.deepEqual(result.files,[])
 }
 const wrong=candidate()
 wrong.audit.hashes[0]=wrong.source=hash('other')
 assert.equal(chooseSeries25([candidate(),wrong],0).rows[1].eligible,false)
})
test('原片、六图、原尺寸证据及同场评价绑定，保留可见使用，持平选本轮',()=>{
 const c=candidate(),p=candidate('past')
 assert.equal(assess25(c).score,100)
 assert.equal(chooseSeries25([p,c],1).winner,1)
 c.audit.touch=false
 p.grade.light=1
 p.grade.variety=0
 p.grade.points[1]=1
 const pick=chooseSeries25([c,p],0)
 assert.equal(pick.winner,1)
 assert.equal(pick.rows[0].action,0)
 assert.deepEqual(pick.files,p.files)
 p.grade.level=1
 assert.equal(chooseSeries25([c,p],0).winner,0)
})
test('真实接触未展示用途才补拍，白底不受影响，使用升级不能靠消除证据或放任疑点',()=>{
 for(const white of [true,false]){
  const j=fixture(white),q=lastClose(j),p={possible:true}
  assert.deepEqual(options25(j,q,p),[])
  const weaker=structuredClone(q)
  weaker.result=false
  assert.deepEqual(options25(j,weaker,p),[3])
  assert.equal(safe25(q,weaker,[0],+white),false)
  assert.equal(safe25(weaker,q,[3],+white),true)
  q.rows[+white+2].risk=1
  assert.deepEqual(options25(j,q,p),[2])
  assert.equal(safe25(weaker,q,[3],+white),false)
  j.cfg.brief='不要真人'
  assert.deepEqual(options25(j,weaker,{...p,flat:true}),[0])
  assert.match(lens(j.cfg.board,'cover'),/生活杂志/)
  assert.match(actionPrompt25(j,{action:'夹起吐司'}),/夹起吐司/)
 }
})
test('仅查找在本次之前、同原片、同交付要求的完整任务',()=>{
 const j=fixture(),p={...fixture(),id:'prior',when:1,state:'done'}
 assert(sameBrief25(j,p))
 for(const edit of [p=>p.cfg.brief='静物',p=>p.when=3,p=>p.parent='other',p=>p.card21.hashes[0]='bad',p=>p.cfg.checks[2]=false,p=>p.state='running']){
  const old=structuredClone(p)
  edit(old)
  assert.equal(sameBrief25(j,old),false)
 }
})

import {sharp} from '../direction.mjs'
test('对早期六图在当前目录重新核验，轮换盲排，文件被替换时停止推荐',async t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'series25-'))
 t.after(()=>fs.rmSync(folder,{recursive:true,force:true}))
 const j=fixture(),p=fixture(),base=path.join(folder,'new'),location=path.join(folder,'old')
 fs.mkdirSync(base);fs.mkdirSync(location)
 const png=sharp()
 for(const [i,file] of [...j.refs,...j.items.map(t=>t.file)].entries()){
  const bytes=await png({create:{width:42,height:42,channels:3,background:{r:i*31,g:25,b:77}}}).png().toBuffer()
  for(const dir of [base,location])fs.writeFileSync(path.join(dir,file),bytes)
  j.card21.hashes[i]=hash(bytes)
  if(i)j.items[i-1].final20.sha=hash(bytes)
 }
 p.cfg.board.campaign.visual={story:17}
 Object.assign(p,{state:'done',when:1,id:'prior'})
 delete p.card21;delete p.choice23
 const opts={base,job:j,signal:new AbortController().signal,run:async({files,copy})=>{
  assert.equal(copy,true)
  if(files.length===7)return {answer:JSON.stringify(candidate().audit)}
  return {answer:JSON.stringify({sets:files.slice(1).map(grade)})}
 }}
 const before=fs.readdirSync(location)
 assert.equal((await historical25(opts,p,location)).verified,true)
 const items=structuredClone(j.items)
 await selectPrevious(opts,[{prior:p,location}])
 assert.deepEqual(j.items,items)
 assert.equal(j.selection25.rows[1].eligible,true)
 assert.equal(j.selection25.winner,0)
 assert.deepEqual(fs.readdirSync(location),before)
 delete j.selection25
 const run=opts.run
 opts.run=async req=>{
  const ans=await run(req)
  if(req.files.length===3)fs.writeFileSync(path.join(location,p.items[0].file),'modified')
  return ans
 }
 await assert.rejects(selectPrevious(opts,[{prior:p,location}]),/交付文件发生变化/)
 assert.equal(j.selection25,undefined)
})

import {renderLayer} from '../scene.mjs'
test('真人摄影先恢复未遮挡的原标再写文案，手与标识重叠时拒绝覆盖',async t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'mark25-'))
 t.after(()=>fs.rmSync(folder,{recursive:true,force:true}))
 const engine=sharp()
 const src=path.join(folder,'real.png'),raw=path.join(folder,'scene.png')
 for(const [file,background] of [[src,'#c12a24'],[raw,'#196677']]){
  const size=file===src?360:480
  const pic=engine({create:{width:size,height:size,channels:3,background}})
  if(file===src)pic.extend({left:60,top:60,bottom:60,right:60,background:'#fff'})
  await pic.png().toFile(file)
 }
 const patch={uncovered:true,source:[400,400,530,520],target:[310,390,440,510],hand:[610,380,790,690]}
 const board={rows:[{head:'拉链前袋'}],sales:{},campaign:{proof19:{patch}}}
 const photo=await renderLayer(src,raw,board,0,'label25')
 const rgb=async (left,top)=>[...await engine(photo).extract({left,top,width:1,height:1}).removeAlpha().raw().toBuffer()]
 assert.deepEqual(await rgb(179,214),[193,42,36])
 assert.deepEqual(await rgb(320,220),[25,102,119])
 patch.hand=[330,415,470,600]
 await assert.rejects(renderLayer(src,raw,board,0,'label25'),/原标与手部重叠/)
})

import {claimSlots25,factual25} from '../retail25.mjs'
test('原片说明限制在被点名的图位，白底首位换算正确，木纹不能推断实木，疑点与文件须一致',()=>{
 for(const white of [false,true]){
  const j=fixture(white),a=lastClose(j),q=structuredClone(a)
  q.rows[+white+2].risk=1
  q.rows[+white+4].risk=1
  q.rows[+white].risk=2
  assert.deepEqual(claimSlots25(j,[a,q]),[2,4])
  q.hashes[2]='changed'
  assert.deepEqual(claimSlots25(j,[a,q]),[])
 }
 const row={head:'端面看形状',sub:'一端呈圆形轮廓',basis:'原图可见端面',box:[260,250,410,510]}
 assert.equal(factual25(row,2),true)
 assert.equal(factual25({...row,head:'实木握把'},2),false)
 assert.equal(factual25({...row,fit:'量量宽度就能放得下'},4),false)
 assert.equal(factual25(row,3),false)
})

import {smoothWhiteEdge25} from '../public/studio-light.mjs'
test('浅色边缘只平滑透明度，保留原色、深色标志和实心区域',()=>{
 const side=640,p=new Uint8ClampedArray(side*side*4)
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const i=(y*side+x)*4
  p[i]=248;p[i+1]=245;p[i+2]=239;p[i+3]=x<320+y%2*2?255:0
 }
 const mark=4*(319*side+321)
 p[mark]=39
 const saved=p.slice()
 assert(smoothWhiteEdge25(p,side,side)>0)
 assert.equal(p[mark+3],255)
 for(let i=0;i<p.length;i++)if(i%4!==3||Math.abs((i>>2)%side-320)>4)assert.equal(p[i],saved[i])
})

import {readSelection25,reviewHold25} from '../series.mjs'
test('回读入选任务核对原片与成图，人工待补证、文件调序或删除时撤下推荐',t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'series-review-'))
 t.after(()=>fs.rmSync(folder,{recursive:true,force:true}))
 const job=fixture(),lookup=()=>({prior:job,location:folder})
 job.state='done'
 job.selection25=chooseSeries25([candidate()],0)
 fs.writeFileSync(path.join(folder,job.refs[0]),'source')
 for(const t of job.items)fs.writeFileSync(path.join(folder,t.file),t.file)
 const record=path.join(folder,'复核.json')
 const show=()=>readSelection25(job,lookup).winner
 assert.equal(show(),0)
 for(const result of ['待补证','重做','仅示意','保留']){
  fs.writeFileSync(record,JSON.stringify({1:{file:job.items[1].file,result}}))
  assert.equal(reviewHold25(job,folder),result!=='保留')
  assert.equal(show(),result==='保留'?0:null)
 }
 job.items.reverse()
 assert.equal(show(),null)
 job.items.reverse()
 fs.writeFileSync(path.join(folder,job.refs[0]),'changed')
 assert.equal(show(),null)
 fs.writeFileSync(path.join(folder,job.refs[0]),'source')
 fs.unlinkSync(path.join(folder,job.items[1].file))
 assert.equal(show(),null)
 assert.equal(job.selection25.winner,0)
})
test('早期记录缺失时沿用本次未换图的大图复核',()=>{
 const j=fixture(),close=j.choice23.close
 delete j.choice23
 j.place24={used:false,close}
 assert.equal(lastClose(j),close)
 j.retail25={used:false,close:structuredClone(close)}
 assert.equal(lastClose(j),j.retail25.close)
})

import {combine25} from '../retail25.mjs'
test('原尺寸双重复核逐张取较谨慎的结论，单一评次不能清除疑点或提升动作等级',()=>{
 const j=fixture(),a=lastClose(j),b=structuredClone(a)
 a.rows[2].risk=1
 b.rows[1].risk=2
 b.touch=false
 const q=combine25(j,a,b)
 assert.equal(q.touch,false)
 assert.match(q.evidence,/分歧/)
 assert.deepEqual(q.rows.map(r=>r.risk),[0,2,1,0,0,0])
 assert.equal(b.rows[2].risk,0)
 b.hashes.reverse()
 assert.throws(()=>combine25(j,a,b),/不一致/)
})
