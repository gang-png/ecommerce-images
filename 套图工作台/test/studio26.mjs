import test from 'node:test'
import assert from 'node:assert/strict'
import {sharp} from '../direction.mjs'
import {decision26,targets26,mergeMarks26,registration26,checkRound26} from '../studio26.mjs'
import {context26} from '../public/fidelity.mjs'
import {lens26} from '../editorial.mjs'
import {defaultState} from '../public/model.mjs'
import {lastClose} from '../placement.mjs'

const alignment=()=>({sameView:true,unchanged:true,needsFix:true,a:[100,100,900,900],b:[100,100,900,900],
 hands:[[101,330,241,635],[550,391,692,672]],marks:[{from:[325,350,450,450],to:[325,350,450,450],flat:true,free:true}]})
test('只接纳同面、同尺度、前后两只手都已留空的原标',()=>{
 assert.equal(registration26(alignment(),800,800,800,800).length,1)
 for(const edit of [
  p=>p.sameView=false,p=>p.unchanged=false,p=>p.hands=[],p=>p.marks=[],
  p=>p.hands[1][0]=443,p=>p.marks.push({...p.marks[0]}),p=>p.marks[0].flat=false,
  p=>p.marks[0].free=false,p=>p.marks[0].to[0]+=30,p=>p.marks[0].to=[370,350,495,450],
  p=>p.b[2]-=200,p=>p.a[0]=344
 ]){
  const p=alignment();edit(p);assert.equal(registration26(p,800,800,800,800),null,String(edit))
 }
 assert.equal(registration26(alignment(),800,800,1400,1400),null)
 assert.deepEqual(registration26({...alignment(),marks:[],needsFix:false},800,800,800,800),[])
})
test('原标中心仍是原片像素，外部保持现场像素，边缘产生强色差则停用',async()=>{
 const make=sharp()
 const canvas=background=>make({create:{width:400,height:400,channels:3,background}})
 const src=await canvas('#aaaaaa').composite([{input:{create:{width:20,height:12,channels:3,background:'#a81911'}},left:145,top:154}]).png().toBuffer()
 const photo=await canvas('#999999').png().toBuffer()
 const out=await make(await mergeMarks26(src,photo,alignment())).raw().toBuffer()
 const pixel=(x,y)=>[...out.subarray(3*(y*400+x),3*(y*400+x+1))]
 assert.deepEqual(pixel(151,157),[168,25,17]);assert.deepEqual(pixel(120,157),[153,153,153])
 await assert.rejects(mergeMarks26(src,await canvas('#111111').png().toBuffer(),alignment()),/不连续/)
})
test('细长开口包含上下文，超大、错向或不足像素的裁切不充当选购依据',()=>{
 const q=context26([70,300,640,337],800,600,1.68)
 assert.ok(q.w>=456&&q.h>200&&q.y<=180&&q.x>=0&&q.x+q.w<=800)
 for(const r of [[211,76,785,800],[15,8,13,96],[50,10,380,28]])assert.equal(context26(r,800,600,1),null)
 const page={head:'从哪边抽纸',sub:'出纸口横在正面中间',basis:'正面有横向开口',fit:'惯用向外平抽可选正面横口',box:[72,311,540,485]}
 assert.ok(decision26(page))
 for(const fit of ['对照旧款选一样的就好','喜欢吗就选这款','能装下两包纸','纸巾盒尺寸随心选','比比旧包再选','常用的抽纸都适配'])assert.equal(decision26({...page,fit}),false)
})
const inspection=()=>({single:true,touch:true,result:true,evidence:'一手按盒，正从横口拉出纸巾',
 rows:Array.from({length:6},()=>({risk:0,reason:'开口、原标一致'})),hashes:['src','a','b','c','d','e','f']})
const quality=()=>({total:78,action:2,points:[4,4,4,4,4,4,4],hashes:inspection().hashes})
test('白底位置变化时仍按营销图顺序判断，禁止人物或展示品不加拍使用',()=>{
 const v={contact:'dispense',beat:'靠窗餐桌',lock:'保留圆孔旁的原标'}
 const board={campaign:{visual:v}}
 const j={cfg:{...defaultState(),board,sequence:'commercial',platform:'亚马逊',brief:''},items:Array.from({length:6},()=>({})),card21:quality()}
 const q=inspection();q.rows[2].risk=1;q.touch=false
 const hint={plate:true,grounded:true,possible:true}
 assert.deepEqual(targets26(j,q,hint),[1,3])
 j.cfg.brief='纯静物';assert.deepEqual(targets26(j,q,hint),[1])
 j.cfg.brief='';v.contact='display';assert.deepEqual(targets26(j,q,hint),[1])
 assert.match(lens26(board,'use'),/展示/);assert.match(lens26(board,'cover'),/圆孔旁/)
 j.cfg.platform='淘宝';assert.deepEqual(targets26(j,q,hint),[2])
 j.items[4].copy='比比旧包';assert.deepEqual(targets26(j,q,hint),[4,2])
 q.hashes[4]='other';assert.deepEqual(targets26(j,q,hint),[])
 assert.equal(lastClose({editorial26:{used:true,after:q},choice23:{close:inspection()}}),q)
})
test('候选不能靠总分掩盖购买决策、真人、摄影或保真损失',()=>{
 const before={score:[3,3,4,3],light:1,variety:2,why:'原稿选购信息少'}
 const after={...before,score:[3,3,4,4],coherent:true,trueProduct:true,why:'问题明确，原片依据清晰'}
 const trial=(q=inspection(),card=quality(),vote=after)=>checkRound26(inspection(),q,[3,4],0,quality(),card,{before,after:vote})
 assert.equal(trial(),true)
 for(const key of ['single','touch','result'])assert.equal(trial({...inspection(),[key]:false}),false)
 const q=inspection();q.rows[2].risk=1;assert.equal(trial(q),false)
 assert.equal(trial(inspection(),{...quality(),total:88,points:[5,5,5,5,5,5,3]}),false)
 for(const change of [{variety:1},{light:0},{score:[3,2,4,5]},{score:before.score}])assert.equal(trial(undefined,undefined,{...after,...change}),false)
})

test('原片复核以习惯和实物为准，旧方案仍沿用原有核对法',async()=>{
 const {inspectionPrompt}=await import('../inspect-set.mjs')
 const visual={story:17,editorial:26}
 const j={cfg:{...defaultState(),sequence:'commercial',board:{campaign:{visual},rows:Array(6).fill({head:'示例'})}}}
 for(const final of [false,true]){
  assert.match(inspectionPrompt(j,final),/具体习惯/)
  assert.doesNotMatch(inspectionPrompt(j,final),/拿什么跟哪个部位/)
 }
 delete visual.editorial
 assert.match(inspectionPrompt(j,true),/拿什么跟哪个部位/)
})

test('拆开组合重审时，单张原有大图否决和动作疑点不可重置',async()=>{
 const {retryableFrame}=await import('../retail25.mjs')
 const d={i:3,slot:3,sha:'d'}
 const first={review:{core:true,hashes:inspection().hashes,rows:Array(6).fill({state:'相符'})},after:inspection(),card:quality()}
 assert.ok(retryableFrame(d,first))
 for(const edit of [
  q=>q.after.rows[3].risk=1,q=>q.after.touch=false,q=>q.after.single=false,q=>q.after.result=false,
  q=>q.review.core=false,q=>q.review.hashes[4]='new',q=>q.after.hashes[4]='new',
  q=>q.card.action=1,q=>q.card.hold=true
 ]){
  const q=structuredClone(first);edit(q);assert.equal(retryableFrame(d,q),false)
 }
 const plain={...alignment(),marks:[],needsFix:false}
 assert.equal(registration26(plain,800,800,800,1100),null)
})

test('更换其他图位后保留旧疑点，只有实图变化时才重新认定使用结果',async()=>{
 const {keepAudit25}=await import('../retail25.mjs')
 const before=inspection(),after=inspection();before.touch=false
 before.rows[2].risk=1;before.rows[4].risk=2
 after.hashes[3]='changed'
 const q=keepAudit25(before,after)
 assert.equal(q.touch,false);assert.equal(q.rows[2].risk,0);assert.equal(q.rows[4].risk,2)
 assert.equal(after.rows[4].risk,0)
 after.hashes[4]='reshoot'
 assert.equal(keepAudit25(before,after).touch,true)
 after.hashes[0]='other';assert.throws(()=>keepAudit25(before,after),/原片/)
})

test('过长的问题整句重写，已合格原句不重写，无可靠替代时不裁字',async()=>{
 const {rewriteChoice26}=await import('../studio26.mjs')
 const page={head:'从哪边抽纸',sub:'出纸口横在正面中间',basis:'正面有横向开口',fit:'惯用向外平抽可选正面横口',box:[72,311,540,485]}
 const long={...page,head:'取纸要伸手到盒顶吗？'}
 const j={refs:['item.jpg'],items:Array.from({length:6},()=>({})),cfg:{...defaultState(),sequence:'commercial',board:{campaign:{visual:{}},rows:Array(6).fill({})}}}
 let calls=0,options=[long,page]
 const opts={job:j,base:'.',signal:new AbortController().signal,run:async({copy})=>{
  calls++;assert.ok(copy);return {answer:JSON.stringify({options})}
 }}
 assert.equal(await rewriteChoice26(opts,'sheet.png',page),page)
 assert.equal(calls,0)
 assert.deepEqual(await rewriteChoice26(opts,'sheet.png',long),page)
 options=[long]
 assert.equal(await rewriteChoice26(opts,'sheet.png',long),null)
 assert.equal(calls,2)
})

test('先确认手接触实物的具体部位，处理道具和即将接触都不计',async()=>{
 const {touchPlan26}=await import('../studio26.mjs')
 const v={contact:'load'}
 const q={possible:true,direct:true,visible:true,keeps:true,part:'左边缘',hand:'左手捏住边沿',other:'移走一只碟',result:'架上有一碟点心'}
 assert.match(touchPlan26(q,v),/左手捏住边沿/)
 for(const edit of [{hand:'伸向左侧'},{part:'旁边的碗'},{direct:false},{visible:false},{keeps:false},{part:''}])
  assert.equal(touchPlan26({...q,...edit},v),null)
 assert.equal(touchPlan26(q,{contact:'display'}),null)
 assert.equal(registration26({...alignment(),hands:[[5,10,99,50]]},900,900,900,900),null)
})

test('保留生活摄影与品牌商业两条独立方向，两个首图都要保护原标',async()=>{
 const {lens}=await import('../photography.mjs')
 const board={campaign:{visual:{photo:23,series:25,editorial:26,lock:'保护飞机织标'}}}
 const a=lens(board,'cover','A'),b=lens(board,'cover','B')
 assert.notEqual(a,b)
 assert.match(a,/冷暖纵深/);assert.match(b,/侧后窗光/)
 for(const t of [a,b])assert.match(t,/保护飞机织标/)
 assert.doesNotMatch(lens(board,'plate','plate'),/保护飞机织标/)
})
