import {lastClose} from '../placement.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {accepts28,checkRound28,targets28,fallback28,focus28,location28,shift28} from '../studio28.mjs'
import {edge28,tail28,composition28,apertures28,contact28} from '../public/fidelity.mjs'
import {defaultState} from '../public/model.mjs'
import {lens28} from '../brief28.mjs'

const audit=()=>({hashes:['src','a','b','c','d','e','f'],rows:Array.from({length:6},()=>({risk:0,reason:'原片一致'})),touch:false,single:true,result:false,evidence:'原片陈列，未触碰'})
const card=()=>({hashes:audit().hashes,points:[4,4,4,4,4,4,4],action:0,total:80})
const visual={lifestyle:28,rebuild:27,view:'high',support:'desk',contact:'dispense',anchor27:'底部长边',usage27:'另一手按住盒底'}
const idea={clean:true,possible:true,heroWeak:true,storyWeak:true,solid:true,supported:true,blankStory:true,blankHero:true,feasible:true,action:'拉出纸巾，扶住盒底'}
const d={i:3,slot:3,mode:'light28',file:'studio28-3.png',sha:'a'.repeat(64),source:{file:'stage21-plate.png',sha:'d'.repeat(64)}}
const v={slot:4,identity:true,visible:true,readable:true,improves:true,single:true,contact:false,loaded:false,result:false,why:'手没有触碰商品，背景可辨'}
const vote={before:{score:[3,4,3,3],light:1,variety:2,why:'原图无实景'},after:{score:[4,4,3,3],light:2,variety:2,why:'保持原片，环境更可信',coherent:true,trueProduct:true}}
test('生活实景整套通过须同时守住原片哈希、未改图、接触证据、光线、构图和商业分',()=>{
 const run=(change=()=>{})=>{
  const x={prior:card(),card:card(),before:audit(),after:audit(),drafts:[structuredClone(d)],vote:structuredClone(vote)}
  x.card.hashes[4]=x.after.hashes[4]=d.sha
  change(x)
  return checkRound28(x.before,x.after,x.drafts,0,x.prior,x.card,x.vote)
 }
 assert.equal(run(),true)
 for(const f of [
  x=>x.drafts[0].source.sha=null,x=>x.drafts[0].file="studio28-4.png",x=>x.after.touch=true,x=>x.after.result=true,x=>x.before.touch=true,x=>x.card.action=2,
  x=>x.card.total=79,x=>x.card.hold=true,x=>x.vote.after.light=0,x=>x.vote.after.variety=1,
  x=>x.vote.after.score=[5,4,2,5],x=>x.vote.after.score=x.vote.before.score,x=>x.after.rows[3].risk=1,
  x=>x.after.rows[2].risk=2,x=>x.drafts.push(d),x=>x.drafts[0].i=2,x=>x.drafts[0].mode='story27',
  x=>x.after.hashes[4]='old',x=>x.after.hashes[0]=x.card.hashes[0]='foreign',
  x=>x.card.hashes[1]=x.after.hashes[1]='substitution',x=>x.card.hashes[4]=x.after.hashes[4]='other'
 ])assert.equal(run(f),false,String(f))
 assert.equal(run(x=>{x.drafts[0].mode='touch28';x.drafts[0].source.file='studio28-raw.png';x.after.touch=x.after.result=true;x.card.action=2}),true)
 const q=audit()
 assert.equal(lastClose({studio28:{used:true,after:q},editorial26:{used:true,after:audit()}}),q)
})

test('实景稿需有可追溯的独立底片或真人底稿，不能用道具代替人手接触',()=>{
 assert.ok(accepts28(d,v))
 for(const source of [{...d.source,sha:'bad'},{...d.source,file:'studio28-raw.png'},null])
  assert.equal(accepts28({...d,source},v),false)
 const live={...d,mode:'touch28',source:{...d.source,file:'studio28-aligned.png'}}
 const use={...v,contact:true,result:true,loaded:true}
 assert.ok(accepts28(live,use))
 for(const key of ['contact','result','loaded','single','identity','readable','visible','improves'])
  assert.equal(accepts28(live,{...use,[key]:false}),false,key)
 assert.equal(accepts28(d,use),false)
})
test('先解决具体购买疑点，真实使用已经成立时禁止改成陈列',()=>{
 const cfg={...defaultState(),sequence:'commercial',platform:'淘宝',brief:'',board:{campaign:{visual:{...visual}}}}
 const job={cfg,card21:card()},q=audit()
 const run=(o={},plate=true)=>targets28(job,q,{...idea,...o},plate).map(t=>t.mode)
 assert.deepEqual(run(),['touch28'])
 for(const k of ['clean','solid','supported'])assert.deepEqual(run({[k]:false}),[])
 assert.deepEqual(run({},false),[])
 cfg.brief='纯静物'
 assert.deepEqual(run(),['light28'])
 assert.deepEqual(run({heroWeak:false}),['light28'])
 q.touch=true
 assert.deepEqual(run({heroWeak:false}),[])
 q.rows[4].risk=1
 assert.deepEqual(run(),['answer28'])
 q.rows[3].risk=1
 job.card21.action=2
 q.result=true;cfg.brief=''
 assert.deepEqual(run(),['answer28'])
 q.rows[1].risk=1
 assert.deepEqual(run(),['detail28','answer28'])
})
test('左右标题与商品各有独立区域，横竖商品两种图位有区别',()=>{
 for(const aspect of [.15,.58,.72,.74,.88,.94,1,1.82,5.5]){
  for(const side of ['left','right']){
   for(const slot of [0,3]){
    const {area:[x,y,w,h],copy:[l,t,a,b]}=composition28(aspect,slot,side)
    assert.ok(Math.max(x+w,y+h,l+a,t+b)<=1254&&Math.min(x,y,l,t)>0)
    assert.ok(x+w<l||l+a<x||t+b<y||y+h<t)
   }
   assert.notDeepEqual(composition28(aspect,0,side).area,composition28(aspect,3,side).area)
  }
 }
 assert.throws(()=>composition28(.1,0))
 assert.throws(()=>composition28(1,2))
 assert.equal(lens28({campaign:{visual:{...visual,lifestyle:undefined}}},'use'),'')
 assert.match(lens28({campaign:{visual:{...visual,lifestyle:28,boundary:'保护边沿'}}},'use'),/保护边沿/)
})
test('接触阴影只延伸到紧邻的浅色底纸，保留实物、内部高光与标识',()=>{
 const w=100,h=84,p=new Uint8ClampedArray(w*h*4)
 for(let x=10;x<90;x++){
  for(let y=9;y<60;y++)p.set(y===27?[255,255,255,255]:[229,222,216,255],4*(y*w+x))
  if(x<55)for(let y=60;y<=64;y++)p.set([31,28,24,23],4*(y*w+x))
  if(x>=55)for(let y=60;y<=64;y++)p.set([247,247,247,255],4*(y*w+x))
 }
 const before=p.slice()
 assert.equal(tail28(p,w,h,0),0)
 assert.deepEqual(p,before)
 assert.ok(tail28(p,w,h,226)>0)
 assert.deepEqual(p.slice(0,w*4*60),before.slice(0,w*4*60))
 assert.equal(p[(61*w+74)*4+3],255)
 const prior=p.slice()
 edge28(p,w,h,true)
 for(let y=12;y<=52;y++)assert.deepEqual(p.slice(4*(y*w+15),4*(y*w+85)),prior.slice(4*(y*w+15),4*(y*w+85)))
 assert.throws(()=>edge28(p,13,53))
})
test('去掉暗色商品半透明边缘的白色底纸，不改动内侧实物颜色',()=>{
 const w=12,p=new Uint8ClampedArray(w*w*4)
 for(let y=0;y<w;y++)for(let x=3;x<w;x++)p.set(x===3?[145,150,155,140]:[35,45,55,255],(y*w+x)*4)
 const original=p.slice()
 assert.ok(edge28(p,w,w,false)>0)
 assert.ok(p[(w*6+3)*4]<55)
 assert.deepEqual(p.slice((w*6+5)*4,(w*6+10)*4),original.slice((w*6+5)*4,(w*6+10)*4))
})

test('动作底稿失败时只重建有改善空间的静物，有实用证据或已经制稿则保留',()=>{
 const cfg={...defaultState(),sequence:'commercial',platform:'淘宝',brief:'',board:{campaign:{visual:{...visual}}}}
 const job={cfg,card21:card()}
 const r={requests:[{slot:3,mode:'touch28'}],background:d.source,close:audit(),drafts:[],idea:{...idea,heroWeak:false}}
 assert.deepEqual(fallback28(job,r),{slot:3,mode:'light28'})
 assert.equal(fallback28(job,{...r,drafts:[d]}),undefined)
 assert.equal(fallback28(job,{...r,background:null}),undefined)
 assert.equal(fallback28(job,{...r,close:{...r.close,touch:true}}),undefined)
 r.idea.heroWeak=true
 assert.deepEqual(fallback28(job,r),{slot:0,mode:'light28'})
})

test('按列表实图查漏，不让缺失结果、无依据结论或正面评价冲掉大图疑点',()=>{
 const a={heroWeak:false,storyWeak:false},q={category:true,benefit:true,setting:true,why:'可见收纳盒与隔板'}
 for(const v of [null,{},'空',q,{...q,why:'',category:false}])assert.deepEqual(focus28(a,v),a)
 for(const k of ['category','benefit'])assert.equal(focus28(a,{...q,[k]:false}).heroWeak,true)
 assert.equal(focus28(a,{...q,setting:false}).storyWeak,true)
 assert.equal(focus28({...a,heroWeak:true},q).heroWeak,true)
})

test('原片朝向和生活时刻同时成立，重复空景可换一次，原标或结构不符则停止',()=>{
 const p={why:'锅底朝上，只适合展示底部纹样',intact:true,grounded:true,plausible:true,distinct:true,clean:true,place:'水槽边的沥水台面',alternative:true}
 assert.equal(location28(p),'keep')
 for(const k of ['plausible','clean','distinct','grounded']){
  assert.equal(location28({...p,[k]:false}),'change')
  assert.equal(location28({...p,[k]:undefined}),'stop')
 }
 assert.equal(location28({...p,intact:false,clean:false}),'stop')
 assert.equal(location28({...p,grounded:false,alternative:false}),'stop')
 const source={...d.source,file:'studio28-place-3.png'}
 assert.equal(accepts28({...d,source},v),true)
 assert.equal(accepts28({...d,source:{...source,file:'studio28-place-0.png'}},v),false)
})

test('仅构图重复时改排现有底片，改变文案位置而不镜像实物',()=>{
 const q={why:'与首图相同的商品及文案站位',intact:true,grounded:true,plausible:true,clean:true,distinct:false}
 assert.ok(shift28(q))
 for(const key of ['intact','grounded','plausible','clean','distinct'])assert.equal(shift28({...q,[key]:!q[key]}),false)
 for(const aspect of [.3,.89,1.6,3.1])for(const slot of [0,3])for(const side of ['left','right']){
  const v=composition28(aspect,slot,side,true)
  assert.notDeepEqual(v.copy,composition28(aspect,slot,side).copy)
  const {area:[x,y,w,h],copy:[l,t,a,b]}=v
  assert.ok(Math.max(x+w,y+h,l+a,t+b)<=1254&&Math.min(x,y,l,t)>0)
  assert.ok(x+w<l||l+a<x||t+b<y||y+h<t)
 }
})

test('精确识别带框的真孔，未标注、超保护区、未封口和浅色面料一律保留',()=>{
 const w=80,h=60,region=[10,20,100,100],offset=(x,y)=>4*(y*w+x)
 const panel={box:[300,400,410,500],proof:'深色提手围合的白底'}
 const guide={windows:[panel],protect:[]}
 const p=new Uint8ClampedArray(w*h*4)
 for(let i=0;i<w*h;i++)p.set([19,30,47,255],4*i)
 for(let y=20;y<30;y++)for(let x=20;x<=30;x++){
  p.set([251,254,251,255],offset(x,y))
  p.set([251,254,251,255],offset(x+30,y))
 }
 const before=p.slice()
 assert.equal(apertures28(p,w,h,region,{...guide,protect:[[366,441,500,526]]}),0)
 assert.equal(apertures28(p,w,h,region,{windows:[]}),0)
 assert.deepEqual(p,before)
 assert.equal(apertures28(p,w,h,region,guide),110)
 assert.equal(p[offset(25,25)+3],0)
 assert.equal(p[offset(55,25)+3],255)
 const open=before.slice()
 open[offset(19,23)+3]=0
 assert.equal(apertures28(open,w,h,region,guide),0)
 const pale=before.slice()
 for(let i=0;i<w*h;i++)if(pale[i*4]<50)pale.set([232,233,238,255],i*4)
 assert.equal(apertures28(pale,w,h,region,guide),0)
})
test('接地渐变必须连到已识别的底影，不延伸到包边与彩色饰条',()=>{
 const p=new Uint8ClampedArray(12*20*4)
 for(let x=0;x<12;x++){
  if(x<9)p.set([31,28,24,90],4*(19*12+x))
  p.set(x===0?[90,68,72,255]:[90,92,92,255],4*(18*12+x))
  p.set([21,18,19,255],4*(17*12+x))
 }
 const q=p.slice()
 assert.equal(contact28(p,12,20),8)
 assert.deepEqual(p.slice(0,4*(18*12+1)),q.slice(0,4*(18*12+1)))
 assert.deepEqual(p.slice(4*(18*12+9)),q.slice(4*(18*12+9)))
})
