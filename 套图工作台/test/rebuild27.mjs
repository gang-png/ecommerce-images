import test from 'node:test'
import assert from 'node:assert/strict'
import {recoverable27,accepts27,checkRound27,targets27,safeCaption27} from '../rebuild27.mjs'
import {planRoom27} from '../public/fidelity.mjs'
import {defaultState} from '../public/model.mjs'
import {briefLens27} from '../brief27.mjs'
import {lastClose} from '../placement.mjs'

const audit=()=>({hashes:['src','a','b','c','d','e','f'],rows:Array.from({length:6},()=>({risk:0,reason:'原片一致'})),touch:false,single:true,result:false,evidence:'原片陈列，未触碰'})
const card=()=>({hashes:audit().hashes,points:[4,4,4,4,4,4,4],action:0,total:80})
const visual={rebuild:27,view:'high',support:'desk',contact:'dispense',anchor27:'底部长边',usage27:'另一手按住盒底'}
const idea={sceneOK:true,solid:true,supported:true,blankStory:true,blankHero:true,feasible:true,action:'拉出纸巾，扶住盒底'}
const d={i:3,slot:3,mode:'room27',file:'rebuild27-3.png',sha:'new'}
const v={slot:4,identity:true,visible:true,readable:true,improves:true,single:true,contact:false,loaded:false,result:false,why:'手没有触碰商品，背景可辨'}
const vote={before:{score:[3,4,3,3],light:1,variety:2,why:'原图无实景'},after:{score:[4,4,3,3],light:2,variety:2,why:'保持原片，环境更可信',coherent:true,trueProduct:true}}
test('原片机位、任务意图和已有实际使用证据决定是否补拍',()=>{
 const cfg={...defaultState(),sequence:'commercial',platform:'淘宝',brief:'',board:{campaign:{visual:{...visual}}}}
 const job={cfg,card21:card()}
 const q=audit(),run=(o={},plate=true)=>targets27(job,q,{...idea,...o},plate).map(t=>t.mode)
 assert.deepEqual(run(),['room27','story27'])
 for(const k of ['sceneOK','solid','supported'])assert.deepEqual(run({[k]:false}),[])
 assert.deepEqual(run({},false),[])
 cfg.brief='纯静物'
 assert.deepEqual(run(),['room27','room27'])
 q.touch=true
 assert.deepEqual(run(),['room27'])
 q.rows[2].risk=1
 assert.deepEqual(run({weak:true}),['room27','detail27','decision26'])
 cfg.platform='亚马逊'
 assert.deepEqual(targets27(job,q,idea,true).map(t=>t.slot),[0,1])
 q.hashes[0]='different'
 assert.deepEqual(run(),[])
})
test('不同商品比例下的实物区和标题区隔离，白底及其他图位不入景',()=>{
 for(const aspect of [.2,.55,.77,.81,.9,1.5,4.2]){
  for(const slot of [0,3]){
   const {area:[x,y,w,h],text:[l,t,a,b]}=planRoom27(aspect,slot)
   assert.ok(Math.max(x+w,y+h,l+a,t+b)<=1254&&Math.min(x,y,l,t)>0)
   assert.ok(x+w<l||l+a<x||t+b<y||y+h<t)
  }
  assert.notDeepEqual(planRoom27(aspect,0).area,planRoom27(aspect,3).area)
 }
 for(const slot of [1,2,4,5])assert.throws(()=>planRoom27(1,slot))
 for(const a of [NaN,-1,0,9])assert.throws(()=>planRoom27(a,0))
 assert.equal(briefLens27({campaign:{visual:{}}},'use'),'')
 assert.match(briefLens27({campaign:{visual}},'plate'),/底部长边/)
})
test('静物拒绝未经证实的动作、材质和使用结果，真人必须有接触、实际负载和结果',()=>{
 const ok=head=>safeCaption27({head,sub:'正面有一道横口',basis:'横口在前方'},'room27')
 assert.ok(ok('早餐桌旁'))
 for(const h of ['提包走','一手抽纸','实木纸巾盒','合金茶壶','正在抽纸'])assert.equal(ok(h),false)
 assert.equal(accepts27(d,v),true)
 for(const k of ['identity','single','contact','result','improves','readable','visible'])assert.equal(accepts27(d,{...v,[k]:!v[k]}),false)
 const live={...d,mode:'story27'},photo={...v,contact:true,result:true,loaded:true}
 assert.equal(accepts27(live,photo),true)
 for(const k of ['single','contact','loaded','result'])assert.equal(accepts27(live,{...photo,[k]:false}),false)
})

test('整套通过须同时守住原片哈希、未改图、接触证据、光线、构图和商业分',()=>{
 const run=(change=()=>{})=>{
  const x={prior:card(),card:card(),before:audit(),after:audit(),drafts:[{...d}],vote:structuredClone(vote)}
  x.card.hashes[4]=x.after.hashes[4]=d.sha
  change(x)
  return checkRound27(x.before,x.after,x.drafts,0,x.prior,x.card,x.vote)
 }
 assert.equal(run(),true)
 for(const f of [
  x=>x.after.touch=true,x=>x.after.result=true,x=>x.before.touch=true,x=>x.card.action=2,
  x=>x.card.total=79,x=>x.card.hold=true,x=>x.vote.after.light=0,x=>x.vote.after.variety=1,
  x=>x.vote.after.score=[5,4,2,5],x=>x.vote.after.score=x.vote.before.score,x=>x.after.rows[3].risk=1,
  x=>x.after.rows[2].risk=2,x=>x.drafts.push(d),x=>x.drafts[0].i=2,x=>x.drafts[0].mode='story27',
  x=>x.after.hashes[4]='old',x=>x.after.hashes[0]=x.card.hashes[0]='foreign',
  x=>x.card.hashes[1]=x.after.hashes[1]='substitution',x=>x.card.hashes[4]=x.after.hashes[4]='other'
 ])assert.equal(run(f),false,String(f))
 assert.equal(run(x=>{x.drafts[0].mode='story27';x.after.touch=x.after.result=true;x.card.action=2}),true)
 const q=audit()
 assert.equal(lastClose({rebuild27:{used:true,after:q},editorial26:{used:true,after:audit()}}),q)
})

test('只有动作稿两次相符且疑点限于边距，才准从原文件留边再审',()=>{
 const a={prior:{file:'02-v1.png',copy:'纸从中间出来／开口在顶面正中',review:'需重做，文案左边距待核'},first:{state:'相符',reason:'手与商品直接接触'},final:'重做'}
 const j={cfg:{...defaultState(),brief:'',board:{campaign:{visual},rows:[{},{}]}},items:[{},{
  inspection:a,layout:true,file:'resolve20-1.png'
 }],release20:{original:['','02-v1.png'],first:{hashes:['src','hero','9'.repeat(64)],rows:[{},{state:'相符'}]}},card21:card()}
 assert.equal(recoverable27(j,1),true)
 for(const change of [x=>x.cfg.brief='纯静物',x=>x.items[1].inspection.prior.review+='，原标缺失',
  x=>x.items[1].inspection.first.state='待核',x=>x.items[1].layout=false,
  x=>x.release20.first.rows[1].state='待核',x=>x.release20.original[1]='02-v2.png',
  x=>x.release20.first.hashes[0]='other',x=>x.release20.first.hashes[2]='']){
  const alt=structuredClone(j);change(alt);assert.equal(recoverable27(alt,1),false,String(change))
 }
 const frame={...d,i:1,slot:1,mode:'margin27',source:{sha:'9'.repeat(64)}}
 assert.equal(accepts27(frame,{...v,slot:2}),false)
 assert.equal(accepts27(frame,{...v,slot:2,contact:true}),true)
})

test('原片小区域放大保留中心与上下文，不把低分辨率放大到三倍以上',async()=>{
 const {detailWindow27}=await import('../public/fidelity.mjs')
 for(const crop of [{x:0,y:0,w:110,h:48},{x:904,y:757,w:96,h:43},{x:340,y:280,w:80,h:52}]){
  const q=detailWindow27(crop,1000,800,1254,929)
  assert.ok(q.x<=crop.x&&q.y<=crop.y&&q.x+q.w>=crop.x+crop.w&&q.y+q.h>=crop.y+crop.h)
  assert.ok(q.x>=0&&q.y>=0&&q.x+q.w<=1000&&q.y+q.h<=800)
  assert.ok(Math.min(1254/q.w,929/q.h)<=3.01)
 }
 assert.equal(detailWindow27({x:4,y:3,w:80,h:60},140,130,1254,929),null)
})

test('首图结构存疑时可选用完整原片分区，仅对有疑点的营销图位做独立补验',async()=>{
 const cfg={...defaultState(),sequence:'commercial',platform:'淘宝',brief:'',board:{campaign:{visual:{...visual}}}}
 const job={cfg,card21:card()},q=audit()
 const p={...idea,protect:true,evidenceOnly:true,weak:true}
 assert.deepEqual(targets27(job,q,p,true),[])
 q.rows[0].risk=2;q.rows[4].risk=1
 assert.deepEqual(targets27(job,q,p,false),[{slot:0,mode:'proof27'},{slot:4,mode:'decision26'}])
 const d1={...d,slot:0,i:0,mode:'proof27'}
 assert.ok(accepts27(d1,{...v,single:false,slot:1}))
 assert.equal(accepts27(d1,{...v,single:false,slot:1,contact:true}),false)
 const {parts}=await import('../public/covers.mjs')
 assert.equal(parts('不想露桶口就选带盖',7).join('|').includes('桶|口'),false)
})

test('实景字幕避开手部，商品未通过或禁止人物时不得仅靠重排补验',async()=>{
 const {captionCorner27}=await import('../public/fidelity.mjs')
 const pixels=new Uint8ClampedArray(64*64*4).fill(212)
 const hands=[[0,720,375,985]]
 const q=captionCorner27(pixels,64,64,hands,.49)
 assert.ok(q.x>.38&&q.y>.69)
 assert.equal(captionCorner27(pixels,64,64,[[0,0,1000,1000]]),undefined)
 const cfg={...defaultState(),sequence:'commercial',platform:'淘宝',brief:'',board:{campaign:{visual}}}
 const job={cfg,card21:card()},p={...idea,reframe:true}
 assert.deepEqual(targets27(job,audit(),p,true),[{slot:3,mode:'story27'}])
 assert.deepEqual(targets27(job,audit(),{...p,solid:false},true),[])
 cfg.brief='纯静物'
 assert.deepEqual(targets27(job,audit(),p,true),[])
})

test('仅重读损坏的评语，已作负面判断、取消任务或重复损坏时不继续请求',async()=>{
 const {ask}=await import('../photo-audit.mjs')
 const make=(answers,signal=new AbortController().signal)=>{
  const calls=[]
  const run=async o=>{calls.push(o);return {answer:answers.shift()}}
  return {calls,read:()=>ask({base:'.',job:{cfg:{board:{campaign:{visual}}}},run,signal},['same.png'],'检查候选')}
 }
 const good=make(['{"slot":1,}','{"pass":false}'])
 assert.equal((await good.read()).pass,false)
 assert.equal(good.calls.length,2)
 assert.ok(good.calls.every(t=>t.copy&&t.files[0]==='same.png'))
 const valid=make(['{"pass":false}'])
 assert.equal((await valid.read()).pass,false);assert.equal(valid.calls.length,1)
 const bad=make(['{','{'])
 await assert.rejects(bad.read(),SyntaxError);assert.equal(bad.calls.length,2)
 const stopped=make([],AbortSignal.abort())
 await assert.rejects(stopped.read());assert.equal(stopped.calls.length,0)
})

test('品类校正仅去除已提出疑点的携带或安装词，不从原片补造肩带',async()=>{
 const {category27}=await import('../rebuild27.mjs')
 const issue={risk:1,reason:'照片没有展示肩带'}
 assert.equal(category27('斜挎包',issue),'包')
 assert.equal(category27('斜挎包',{...issue,risk:0}),'斜挎包')
 assert.equal(category27('双肩包',{risk:2,reason:'拉链数量不符'}),'双肩包')
 assert.equal(category27('车载垃圾桶',{risk:1,reason:'无法核实车内安装'}),'垃圾桶')
 assert.equal(category27('手机壳',issue),'手机壳')
})
