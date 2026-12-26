import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultState} from '../public/model.mjs'
import {canRecover,placeSet,detailBox,retryable,needsPanel,needsSetting,placementMode,safeSetting,lastClose,exactReview,placeVerdict} from '../placement.mjs'
import {lens} from '../photography.mjs'
function fixture(white=false){
 const visual={buyer:22,photo:23,studio:21,place:24,calibrate:20,backup:'车站候车长凳',touch:'掌心轻握提手'}
 const board={campaign:{visual,concepts:[{},{},{}]},rows:[],sales:{}}
 const hashes=['orig','a','b','c','d','e','f']
 const card21={hashes,total:63,points:[3,3,4,3,3,2,3],action:0}
 const items=hashes.slice(1).map((sha,i)=>({file:i+'.png',cover:i===Number(white),final20:{state:'相符',sha}}))
 const close={hashes,single:false,result:false,touch:false,evidence:'整件静物',rows:items.map(()=>({risk:0,reason:'原纹样可见'}))}
 return {cfg:{...defaultState(),board,sequence:'commercial',platform:white?'亚马逊':'淘宝'},refs:['img.jpg'],automatic:true,
  items,release20:{},card21,choice23:{close,used:false}}
}
test('仅新自动策划适用，旧稿、变体、无字、禁审和非方图不进入；来源被改动即停',async()=>{
 for(const prepare of [
  j=>delete j.cfg.board.campaign.visual.place,j=>j.cfg.language='无新增文字',j=>j.cfg.ratio='3:4',
  j=>j.cfg.checks[2]=false,j=>j.automatic=false,j=>j.parent='source',j=>j.items[1].final20.state='待核'
 ]){
  const job=fixture()
  prepare(job)
  await placeSet({job})
  assert.equal(job.place24,undefined)
 }
 await assert.rejects(placeSet({job:fixture(),base:'no-such-source'}),/ENOENT/)
})
test('白底首位和末位始终按营销位判断；形成接触则不许静态替代',()=>{
 for(const white of [false,true]){
  const j=fixture(white),close=lastClose(j)
  assert.deepEqual(needsSetting(j,close),[0,3])
  assert.deepEqual(needsSetting(j,{...close,touch:true}),[0])
  assert.deepEqual(needsSetting(j,{...close,result:true}),[0])
  assert.deepEqual(needsSetting(j,{...close,hashes:[]}),[])
  j.card21.action=1
  j.card21.points[0]=4
  assert.deepEqual(needsSetting(j,close),[])
  j.items[Number(white)].file='safe20-0.png'
  assert.deepEqual(needsSetting(j,close),[0])
 }
})
test('使用最近一次已核还原大图，落选记录不得污染选购证据',()=>{
 const j=fixture()
 j.habit23={used:true,after:'habit'}
 j.place24={used:false,after:'record'}
 assert.equal(lastClose(j),'habit')
 j.place24.used=true
 assert.equal(lastClose(j),'record')
})
test('入景环境与手部动作分别传递，透明、悬空、细框或不确定都走分区',()=>{
 const b=fixture().cfg.board
 assert.match(lens(b,'plate'),/候车长凳/)
 assert.match(lens(b,'retry'),/掌心轻握/)
 assert.doesNotMatch(lens(b,'retry'),/候车长凳/)
 const v={view:'high',support:'desk'},idea={opaque:true,continuous:true,grounded:true}
 assert.equal(placementMode(v,idea),'place24')
 for(const k of Object.keys(idea))assert.equal(placementMode(v,{...idea,[k]:false}),'spread24')
 assert.equal(placementMode({...v,view:'separate'},idea),'spread24')
 assert.equal(placementMode({...v,support:'none'},idea),'spread24')
 assert.equal(placementMode(v,{}),'spread24')
})
test('单图任一资质缺失、错位或没有理由均拒绝',()=>{
 const row={slot:4,same:true,supported:true,readable:true,useful:true,honest:true,improves:true,why:'原标与受力点可见'}
 assert.ok(safeSetting(row,{i:3}))
 for(const k of Object.keys(row))assert.equal(safeSetting({...row,[k]:undefined},{i:3}),false)
 assert.equal(safeSetting(row,{i:2}),false)
})
test('整套终审和哈希必须逐一相符，加权分不能抵消任一新增大图疑点',()=>{
 const j=fixture(),trial=structuredClone(j),before=lastClose(j),d=[{slot:3,i:3,sha:'new'}]
 trial.card21.hashes[4]='new'
 const after=lastClose(trial),review={hashes:after.hashes,rows:after.rows.map(r=>({...r,state:'相符'}))}
 assert.ok(exactReview(review,j,d))
 assert.equal(exactReview({...review,hashes:before.hashes},j,d),false)
 review.rows[5].state='待核'
 assert.equal(exactReview(review,j,d),false)
 assert.ok(placeVerdict(j,trial,before,after,d))
 for(const bad of [{touch:true},{result:true},{hashes:before.hashes}])assert.equal(placeVerdict(j,trial,before,{...after,...bad},d),false)
 trial.card21.action=1
 assert.equal(placeVerdict(j,trial,before,after,d),false)
 trial.card21.action=0
 trial.card21.total--
 assert.equal(placeVerdict(j,trial,before,after,d),false)
 trial.card21.total+=5
 for(const k of [0,1,2,3,4,5]){
  after.rows[k].risk=1
  assert.equal(placeVerdict(j,trial,before,after,d),false)
  after.rows[k].risk=0
 }
})

test('仅承托或抠图存疑时改用独立原片分区，不重试夸大文案或已分栏的稿件',()=>{
 const draft={mode:'place24',i:3}
 const row={slot:4,supported:false,useful:true,readable:true,honest:true}
 assert.ok(needsPanel(row,draft))
 for(const [k,v] of Object.entries({slot:1,supported:true,useful:false,readable:false,honest:false}))assert.equal(needsPanel({...row,[k]:v},draft),false)
 assert.equal(needsPanel(row,{...draft,mode:'spread24'}),false)
})

test('分栏或承托改版均按明确的局部指示裁切，不推断裁框用途',()=>{
 const box=[210,210,420,560]
 for(const detail of [undefined,null,false,1,'true'])assert.equal(detailBox({detail,box},3),null)
 assert.deepEqual(detailBox({detail:true,box},3),box)
 assert.equal(detailBox({detail:true,box},0),null)
 assert.equal(detailBox({detail:true,box:[1,3,990,999]},3),null)
})
test('组合里确认不符的图不能拆组后再碰运气，保留其他相符稿单独比较的机会',()=>{
 const a={i:0,slot:0,sha:'a'},b={i:3,slot:3,sha:'b'}
 const review={hashes:['ref','a',2,3,'b',5,6],rows:Array.from({length:6},()=>({state:'相符'}))}
 const rounds=[{slots:[0,3],review}]
 review.rows[0].state='需重做'
 assert.equal(retryable(a,rounds),false)
 assert.ok(retryable(b,rounds))
 rounds[0].close={hashes:review.hashes,rows:[{risk:0},0,0,{risk:1}]}
 assert.equal(retryable(b,rounds),false)
})
test('缩图后已取消的复核不再启动命令行',async()=>{
 const {withReviewRetry}=await import('../codex.mjs')
 const signal=AbortSignal.abort()
 let invoked=false
 await assert.rejects(withReviewRetry(()=>{invoked=true})({signal,copy:true}),{name:'AbortError'})
 assert.equal(invoked,false)
})

test('原图选购局部至多再试一张，不能覆盖已入选稿或绕开其他图位的冲突',()=>{
 const p={wants:[3],used:false,plate:'sha',idea:{usable:true,why:'适合'},drafts:[],rounds:[],prior:{hashes:['orig','a']}}
 assert.ok(canRecover(p,3))
 assert.equal(canRecover({...p,used:true},3),false)
 assert.equal(canRecover({...p,drafts:[{slot:3,detail:true}]},3),false)
 const review={rows:[{state:'待核'}],hashes:p.prior.hashes}
 assert.equal(canRecover({...p,rounds:[{review}]},3),false)
})

test('买家评审只重试一次格式错误，真实否决不重评，文件变化立即退出',async()=>{
 const {checkBuyerFiles}=await import('../buyer.mjs')
 const {writeFileSync,rmSync,mkdtempSync}=await import('node:fs')
 const path=await import('node:path'),os=await import('node:os')
 const base=mkdtempSync(path.join(os.tmpdir(),'review-24-')),file=path.join(base,'review.txt')
 const signal=new AbortController().signal
 writeFileSync(file,'before')
 let calls=0
 const invalid={answer:'{"rows":[{"slot":2,"why":"证据不全"}}]}'}
 const valid={answer:'{"rows":[{"slot":2,"identity":false,"why":"证据不全"}]}'}
 try{
  const opts={base,signal,run:async q=>{
   assert.equal(q.copy,true)
   calls++
   return calls===1?invalid:valid
  }}
  const rows=await checkBuyerFiles(opts,[file],[2])
  assert.equal(rows[0].identity,false)
  assert.equal(calls,2)
  await checkBuyerFiles(opts,[file],[2])
  assert.equal(calls,3)
  await assert.rejects(checkBuyerFiles({...opts,run:async()=>{calls++;return invalid}},[file],[2]),SyntaxError)
  assert.equal(calls,5)
  await assert.rejects(checkBuyerFiles({...opts,run:async()=>{writeFileSync(file,'changed');return invalid}},[file],[2]),/发生变化/)
 }finally{rmSync(base,{force:true,recursive:true})}
})

test('购买依据优先核对本品可见结构，触发对未见款式、尺寸与配件的复查',async()=>{
 const {choiceRisk24}=await import('../public/campaign.mjs')
 const {needsPositive}=await import('../photo-audit.mjs')
 for(const copy of ['对照背面实拍，有挂钩再选','上抽选这款，横抽选侧开口款','带脚的篮能放吗','比较把手内宽','两端都能放平底脚就选']){
  const j=fixture()
  j.items[4].copy=copy
  assert.ok(choiceRisk24(copy))
  assert.equal(needsPositive(j),true)
  delete j.cfg.board.campaign.visual.place
  assert.equal(needsPositive(j),false)
 }
 for(const copy of ['圆形抽口在盒顶正中，习惯上抽就选这款','对照家里锅柄，惯用短耳可选','对照手机背面，左两颗右一颗'])assert.equal(choiceRisk24(copy),'')
})

test('历史提醒只比较同一商品、原片与渠道，动作下降单独提示，不复用旧图',async()=>{
 const {commercialDelta24}=await import('../placement.mjs')
 const j={...fixture(),id:'now',when:2},prior={...fixture(),state:'done',id:'old',when:1}
 prior.card21.action=2
 prior.card21.points[3]=5
 const before=JSON.stringify(j)
 const d=commercialDelta24(j,prior)
 assert.equal(d.lost,true)
 assert.match(d.losses.join(' '),/生活场景/)
 assert.equal(d.uncertain,false)
 assert.equal(JSON.stringify(j),before)
 for(const key of ['name','platform','style','brief','language','ratio']){
  const other=structuredClone(prior)
  other.cfg[key]='changed'
  assert.equal(commercialDelta24(j,other),null)
 }
 prior.card21.hashes[0]='different'
 assert.equal(commercialDelta24(j,prior),null)
})

test('重试的局部对照稿与同位整件对照稿不占用同名文件',async()=>{
 const {comparisonName24}=await import('../placement.mjs')
 const names=[{slots:[3]},{slots:[3],detail:true},{slots:[0]},{slots:[0],outline:true},{slots:[0,3]}].map(comparisonName24)
 assert.equal(new Set(names).size,names.length)
})
test('低遮挡备用动作、主要动作和静态承托环境使用独立字段',async()=>{
 const j=fixture()
 const b=j.cfg.board
 b.campaign.visual.alternate='扶住包角，卡片已进袋'
 assert.match(lens(b,'retry'),/扶住包角/)
 assert.doesNotMatch(lens(b,'retry'),/候车长凳/)
 assert.match(lens(b,'use'),/掌心轻握/)
 assert.match(lens(b,'plate'),/候车长凳/)
 assert.doesNotMatch(lens(b,'plate'),/扶住包角/)
})
test('轮廓校正仅处理匹配文件的明确偏差，不能用其他款的评审触发',async()=>{
 const {restoreOutline24}=await import('../placement.mjs')
 const job=fixture(),close=lastClose(job)
 close.rows[0]={risk:1,reason:'轮廓存疑'}
 await restoreOutline24({job},close)
 assert.equal(job.outline24,undefined)
 close.rows[0].risk=2
 await restoreOutline24({job},{...close,hashes:[]})
 assert.equal(job.outline24,undefined)
})

test('操作照只在同源实物标识出现明确偏差时尝试用原片核对',async()=>{
 const {restoreMarks24}=await import('../placement.mjs')
 const job=fixture(),close=lastClose(job)
 for(const row of [{risk:1,reason:'原标看不清'},{risk:2,reason:'文案错字'}]){
  close.rows[1]=row
  await restoreMarks24({job},close)
  assert.equal(job.marks24,undefined)
 }
 close.rows[1]={risk:2,reason:'织标图案发生改变'}
 await restoreMarks24({job},{...close,hashes:[]})
 assert.equal(job.marks24,undefined)
 await assert.rejects(restoreMarks24({job,base:'no-original-here'},close),/ENOENT/)
})
