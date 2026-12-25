import assert from 'node:assert/strict'
import test from 'node:test'
import {lens} from '../photography.mjs'
import {frameOperation,marginOnly,supportBrief,auditCheck,compareSet,finishPhoto,freshPrompt,releasePhoto,retakePlan,safeCrop,sceneEvidence} from '../photo-audit.mjs'
import {defaultState} from '../public/model.mjs'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {sharp,digest} from '../direction.mjs'

const info={frames:['环境近景','操作特写','结构微距','人物中景','选购对照'],scores:[2,2,2],repeat:[],action:'结果',single:true,feasible:true,contact:'握住实物，物品离开盘面',why:'完整生活场景'}
const visual={photo:23,studio:21,calibrate:20,buyer:22,story:17,noun:'厨房夹',moment:'备餐台，侧窗光',touch:'握住夹臂',result:'食材离盘',avoid:'保留限位凸点'}
const board={campaign:{visual,concepts:[{},{},{}]},rows:Array.from({length:6},(_,i)=>({head:'图位'+i})),sales:{}}
test('仅新策划改变摄影说明，原任务和缺失策划不变',()=>{
 assert.equal(lens(undefined,'cover'),'')
 assert.equal(lens({campaign:{visual:{buyer:22}}},'cover'),'')
 assert.match(lens(board,'cover'),/备餐台/)
 assert.match(lens(board,'retry'),/握住夹臂/)
 assert.match(lens(board,'macro'),/近景/)
 assert.equal(lens(board,'other'),'')
})
test('对照小窗和手持空物不能计为连续实景结果',()=>{
 assert.deepEqual(retakePlan(info,true,2),[])
 assert.deepEqual(retakePlan({...info,single:false},true,2),[3])
 assert.deepEqual(retakePlan({...info,action:'接触'},true,2),[3])
 assert.deepEqual(retakePlan(info,true,1),[3])
 const a={single:true,loaded:true,contact:true,result:true}
 assert.ok(sceneEvidence(a))
 for(const k of Object.keys(a))assert.equal(sceneEvidence({...a,[k]:false}),false)
})
test('无人物要求或无法证明的开合结构不触发人物补拍',()=>{
 assert.deepEqual(retakePlan(info,false,0),[])
 assert.deepEqual(retakePlan({...info,feasible:false},true,0),[])
})
test('只补缺失的镜头，正面重复才需要替换结构格',()=>{
 const frames=['正面全貌','操作特写','正面全貌','人物中景','选购对照']
 assert.deepEqual(retakePlan({...info,frames,scores:[1,1,1]},true,2),[0,2])
 assert.deepEqual(retakePlan({...info,repeat:[2,3]},true,2),[2])
 assert.deepEqual(retakePlan({...info,scores:[1,1,2]},true,2),[])
})
test('摄影复核必须提供五个有效景别及接触依据',()=>{
 for(const bad of [{scores:[2,3,1]},{single:'是'},{repeat:[0]},{frames:['微距']},{why:''},{contact:null},{action:'大概'}])assert.throws(()=>auditCheck({...info,...bad}))
})
test('原片放大排除整幅、超界、微小或颠倒的坐标',()=>{
 assert.ok(safeCrop([120,160,410,505]))
 for(const b of [null,[0,0,1000,1000],[20,80,30,90],[0,1,1001,8],[5,8,3,4]])assert.equal(safeCrop(b),false)
})
test('首图与人像分别使用独立的用光和取景约束',()=>{
 const r={head:'平头厨房夹',sub:'给水果分盘'}
 const j={cfg:{board}}
 assert.match(freshPrompt(j,0,r,info),/不要出现人物或手/)
 assert.match(freshPrompt(j,3,r,info),/食材离盘/)
 assert.match(freshPrompt(j,3,r,info),/保留限位凸点/)
})
test('商业提升不能抵消光线或景别退步',()=>{
 const before={score:[3,4,3,4],light:2,variety:1,trueProduct:true,coherent:true,why:'可用'}
 const after={...before,score:[4,4,3,4]}
 assert.ok(compareSet({before,after}))
 for(const patch of [{light:1},{variety:0},{trueProduct:false},{coherent:false},{score:[4,3,4,4]},{score:before.score}])assert.equal(compareSet({before,after:{...after,...patch}}),false)
})
test('交付分不得退步，换人像还要求独立确认用途',()=>{
 const a={total:70,action:1}
 assert.ok(releasePhoto(a,a,false))
 assert.ok(!releasePhoto(a,a,true))
 assert.ok(!releasePhoto(a,{action:2,total:69},true))
 assert.ok(!releasePhoto(a,{action:0,total:80},false))
 assert.ok(releasePhoto(a,{total:70,action:2},true))
 assert.ok(!releasePhoto(a,{action:2},false))
})
test('旧版本或未通过保真终审的任务不进入补拍',async()=>{
 for(const job of [{cfg:{}},{cfg:{board},items:[],automatic:true}])await finishPhoto({job,run:()=>assert.fail('不应调用')})
})
test('真实文件组成六图，评审与原图绑定，重复调用不再请求',async t=>{
 const base=mkdtempSync(path.join(os.tmpdir(),'studio23-'))
 t.after(()=>rmSync(base,{force:true,recursive:true}))
 const bytes=await sharp()({create:{width:128,height:128,channels:3,background:'#fff'}}).png().toBuffer()
 const names=['ref.png',...board.rows.map((_,k)=>k+'.png')]
 for(const n of names)writeFileSync(path.join(base,n),bytes)
 const hash=digest(path.join(base,names[0])),hashes=names.map(()=>hash)
 const job={cfg:{...defaultState(),sequence:'commercial',board:structuredClone(board)},automatic:true,refs:[names[0]],release20:{first:{hashes}},items:names.slice(1).map((file,k)=>({file,cover:k===0,final20:{state:'相符',sha:hash}})),card21:{action:2,hashes,total:72}}
 let n=0
 const opts={job,base,signal:new AbortController().signal,run:async({files})=>{n++;assert.equal(files.length,3);return {answer:JSON.stringify(info)}}}
 await finishPhoto(opts)
 await finishPhoto(opts)
 assert.equal(n,1)
 assert.deepEqual(job.photo23.used,[])
 delete job.photo23
 writeFileSync(path.join(base,'2.png'),'altered')
 await assert.rejects(finishPhoto(opts),/文件已变化/)
 assert.equal(n,1)
})

test('实景中无支撑的静物必须补验，分离配件不可擅自装配',()=>{
 assert.deepEqual(retakePlan({...info,unsupported:true},false,0),[0])
 assert.match(supportBrief({view:'separate',support:'none'}),/不得反转/)
 assert.match(supportBrief({support:'floor'}),/轮轴/)
 assert.match(supportBrief({support:'none'}),/虚构支架/)
 assert.match(supportBrief({support:'desk'}),/承托面/)
})

test('仅边距疑点允许重排，原标与遮挡问题不得放行',()=>{
 const first={state:'相符'}
 const review='需重做，握持动作清晰，文案正确，但底部留白不足。'
 assert.ok(marginOnly({first,prior:{review}}))
 for(const suffix of ['但原标不符','文字压住商品','景别偏远','轮廓失真'])assert.ok(!marginOnly({first,prior:{review:review+suffix}}))
 assert.ok(!marginOnly({first:{state:'待核'},prior:{review}}))
 assert.deepEqual(retakePlan(info,true,2,true),[1])
})
test('留边保持全幅动作照片，用同系列底色预留四周边界',async()=>{
 const engine=sharp(),src=await engine({create:{width:1054,height:1054,channels:3,background:'#005544'}}).png().toBuffer()
 const image=await frameOperation(src,'#f3ede1')
 const {data,info}=await engine(image).removeAlpha().raw().toBuffer({resolveWithObject:true})
 assert.equal(info.width,1254);assert.equal(info.height,1254)
 const rgb=(x,y)=>data.subarray(3*(y*1254+x),3*(y*1254+x+1)).toString('hex')
 assert.equal(rgb(99,100),'f3ede1')
 assert.equal(rgb(100,100),'005544')
 assert.equal(rgb(1153,1153),'005544')
 assert.equal(rgb(1153,1154),'f3ede1')
})

import {groundedChoice,checkEvidence} from '../photo-audit.mjs'
test('买前问答只按原片可核结构，不引入图片外的适配承诺',()=>{
 const q={head:'短把有孔吗',sub:'短把中部有横孔',fit:'偏好横孔可以看短把',box:[120,610,380,770]}
 assert.ok(groundedChoice(q))
 for(const fit of ['适配家里所有挂钩','放在靠墙位置也不挡','可以塞进任何窄缝','杯身能装很多水'])assert.ok(!groundedChoice({...q,fit}))
 assert.ok(!groundedChoice({...q,box:[0,0,900,900]}))
})
test('复验必须对应原片与全部六个实际文件，风险等级按图位保存',()=>{
 const hashes=['ref','a','b','c','d','e','f'],job={card21:{hashes}}
 const q={rows:hashes.slice(1).map((_,k)=>({risk:k===4?1:0,reason:'原片无尺寸'})),single:true,touch:true,result:false,evidence:'只拿起空架',hashes}
 assert.ok(checkEvidence(job,q))
 assert.ok(!checkEvidence(job,{...q,hashes:[...hashes].reverse()}))
 assert.ok(!checkEvidence(job,{...q,rows:q.rows.slice(1)}))
 assert.ok(!checkEvidence(job,{...q,result:1}))
})

import {needsPositive} from '../photo-audit.mjs'
test('只对负面选购结尾或未找到证据的建议额外尝试表达用户偏好',()=>{
 const job={cfg:{...defaultState(),sequence:'commercial',board},items:board.rows.map(()=>({})),choice23:{used:false}}
 job.items[4].copy='偏爱直筒杯的建议跳过'
 assert.equal(needsPositive(job),true)
 job.items[4].copy='喜欢宽杯口可对照杯底'
 assert.equal(needsPositive(job),false)
 job.choice23.reason='文案或选购范围缺乏充分依据'
 assert.equal(needsPositive(job),true)
})

import {comparisonGap} from '../photo-audit.mjs'
test('选购卡仅在缺对照方法且其余五格均通过时补一次',()=>{
 const rows=Array.from({length:6},()=>({state:'相符'}))
 const job={cfg:{...defaultState(),sequence:'commercial',board},positive23:{used:false,round:{review:{rows}}}}
 assert.equal(comparisonGap(job),false)
 rows[4]={state:'待核',reason:'未说明拿什么对照'}
 assert.equal(comparisonGap(job),true)
 rows[1]={state:'待核',reason:'原标不明确'}
 assert.equal(comparisonGap(job),false)
 rows[1].state='相符';job.positive23.used=true
 assert.equal(comparisonGap(job),false)
})
