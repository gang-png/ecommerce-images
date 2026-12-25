import assert from 'node:assert/strict'
import test from 'node:test'
import {defaultState}from'../public/model.mjs'
import {crop22,labelLayer22}from'../public/fidelity.mjs'
import {validateBuyer,eligible22,contactNeeded,reportedDamage,needsCaption,approved,setVerdict,validGuide,
 qualified,applyRound,pendingEvidence,needsGuide,selectBuyer} from '../buyer.mjs'

const plan={problem:'纸巾怎么抽',benefit:'前抽省空间',contact:'手指扶盒',protect:'木纹',occasion:'厨房',
 pages:['前抽纸巾盒','正面开口','木纹顶盖','抽出纸巾','从哪抽纸'].map(head=>({head,sub:'正面开口取纸',basis:'实物依据',box:[120,150,320,430]}))}
function sample(){
 const visual={studio:21,calibrate:20,noun:'纸巾盒',buyer:22}
 const board={campaign:{visual,concepts:[{},{},{}]},sales:{},rows:Array.from({length:6},(_,k)=>({head:'旧标题'+k}))}
 return {automatic:true,refs:['photo.jpg'],cfg:{...defaultState(),sequence:'commercial',board},release20:{first:{hashes:['src']}},
 card21:{action:0,total:38,hashes:['src',0,1,2,3,4,5]},items:board.rows.map((t,k)=>({cover:k===0,file:k+'.png',copy:t.head,final20:{state:'相符',sha:k}}))}
}
const d={file:'buyer22-3.png',slot:3,i:3,sha:'new',copy:'抽出纸巾／正面开口取纸'}
const v={slot:4,identity:true,visible:true,readable:true,improves:true,contact:true,result:true,why:'手扶纸巾盒，纸巾已抽出'}
const review={rows:Array.from({length:6},()=>({state:'相符',reason:'可见'})),hashes:['src',0,1,2,'new',4,5],core:true}
const before={score:[3,3,3,3],trueProduct:true,coherent:true,why:'原稿'},after={...before,score:[3,3,4,3]}
const trial={drafts:[d],rows:[v],review,vote:{before,after}}
test('新策划只接受有终审与文件摘要的自动商业六图',()=>{
 const j=sample()
 assert.ok(eligible22(j))
 delete j.cfg.board.campaign.visual.buyer
 assert.equal(eligible22(j),false)
 for(const change of [{parent:'old'},{redo:0},{refs:['x','y']},{automatic:false},{card21:{hold:true}}]){
  assert.equal(eligible22({...sample(),...change}),false)
 }
 const bad=sample()
 bad.items[3].final20.sha=12
 assert.equal(eligible22(bad),false)
})
test('策划校验原图取景、品名及独立的购买问题',()=>{
 assert.equal(validateBuyer(plan,'纸巾盒'),plan)
 assert.throws(()=>validateBuyer(plan,'纸杯'))
 for(const delta of [{box:[3,3,1,1]},{basis:''},{head:plan.pages[0].head}]){
  const p=structuredClone(plan)
  Object.assign(p.pages[2],delta)
  assert.throws(()=>validateBuyer(p,'纸巾盒'))
 }
})
test('原片裁切包含目标，覆盖极端长宽和画布边角',()=>{
 for(const shape of [0.5,1,1.4,3]){
  const q=crop22([0,510,870,1000],1700,800,shape)
  assert.ok(q.x===0&&q.w>=1479&&q.y<=408&&q.y+q.h>=800)
 }
 assert.equal(crop22([10,10,11,11],700,700,1),null)
})
test('手指与标识安全区重叠、变形、未确认无遮挡时拒绝原标映射',()=>{
 const p={source:[450,500,550,600],target:[210,415,300,505],hand:[500,500,900,900],uncovered:true}
 const ok=t=>labelLayer22(t,1200,1200,1000,1000)
 assert.ok(ok(p))
 for(const bad of [{uncovered:'yes'},{hand:[100,200,250,600]},{target:[0,0,300,45]},{hand:undefined}])assert.equal(ok({...p,...bad}),null)
})
test('已确认接触、无人需求和保护层不做重复摄影',()=>{
 const j=sample()
 assert.ok(contactNeeded(j))
 j.cfg.brief='不要人物';assert.equal(contactNeeded(j),false)
 j.cfg.brief='';j.card21.action=1;assert.equal(contactNeeded(j),false)
 j.card21.action=0;j.items[3].protectedLayer={verified:true};assert.equal(contactNeeded(j),false)
})
test('用途结果与商品身份等六个条件缺一不可',()=>{
 assert.ok(qualified(d,v))
 for(const field of ['identity','visible','readable','improves','contact','result'])assert.equal(qualified(d,{...v,[field]:false}),false)
 assert.deepEqual(approved([d],{...review,core:false}),[])
 assert.deepEqual(approved([d],{...review,hashes:[]}),[])
})
test('整套判断不以点击抵消退步，分值缺失或不可信时保留前稿',()=>{
 assert.ok(setVerdict(before,after).pass)
 for(const patch of [{score:[5,3,2,3]},{coherent:false},{trueProduct:false},before])assert.equal(setVerdict(before,{...after,...patch}).pass,false)
 assert.throws(()=>setVerdict(before,{score:[9]}))
})
test('按实际图位回填，不修改原任务与白底原件',()=>{
 const j=sample()
 const changed=applyRound(j,plan,trial)
 assert.deepEqual(changed.used,[3])
 assert.equal(changed.job.items[3].final20.sha,d.sha)
 assert.equal(changed.job.items[5].file,'5.png')
 assert.equal(j.items[3].file,'3.png')
 assert.deepEqual(applyRound(j,plan,{...trial,vote:null}).used,[])
 assert.deepEqual(selectBuyer(j,[{...d,copy:'旧标题0／重复'}],[v]),[])
})
test('未见结构错误与确有变形分开判断，重排仅进行一次',()=>{
 assert.equal(reportedDamage('未见明显结构错误或手部接触异常'),false)
 assert.equal(reportedDamage('未见明显结构错误。布标有偏差'),true)
 const j=sample()
 j.buyer22={first:trial,action:{},reg:{contact:true,result:true,reason:'未见明显结构错误'},used:[]}
 assert.ok(needsCaption(j))
 j.buyer22.caption={used:false,round:{...trial,review:{...review,core:false}}}
 assert.ok(!needsCaption(j)&&pendingEvidence(j))
 j.buyer22.caption.dispute={}
 assert.equal(pendingEvidence(j),false)
})
test('选购卡拒绝尺寸猜测、空框和无关大框，已经更换不重复制作',()=>{
 const q={head:'纸从哪抽',sub:'正面横向开口',fit:'习惯前抽可选这款',box:[0,0,500,440]}
 assert.ok(validGuide(q))
 for(const change of [{fit:'量杯口直径三厘米'},{box:[0,0,1000,1000]},{box:null}])assert.equal(validGuide({...q,...change}),false)
 const j=sample();j.buyer22={used:[]}
 assert.ok(needsGuide(j));j.buyer22.used.push(4);assert.equal(needsGuide(j),false)
})

import {preferSource} from '../buyer.mjs'
test('同款首图列表反序，旧稿由左换右，固定点左或固定点右不改变选片',()=>{
 const picks=(...votes)=>preferSource(votes.map(pick=>({pick,why:'看得清商品'})))
 assert.equal(picks(1,2),true)
 assert.equal(picks(2,1),false)
 assert.equal(picks(1,1),false)
 assert.equal(picks(2,2),false)
 assert.equal(picks(0,0),false)
 assert.equal(picks(1,0),true)
 assert.equal(picks(0,1),false)
})
test('不得依据单次判断、错误序号或空理由换回旧稿',()=>{
 assert.throws(()=>preferSource([{pick:1,why:'明显'}]))
 assert.throws(()=>preferSource([{pick:1,why:'明显'},{pick:3,why:'无'}]))
 assert.throws(()=>preferSource([{pick:1,why:'明显'},{pick:2,why:''}]))
})
