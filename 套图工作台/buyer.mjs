import {lens} from './photography.mjs'
import {purchase26} from './editorial.mjs'
import {choiceBrief24,choiceRisk24} from './public/campaign.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {digest,eligible21,rateDelivery,sharp} from './direction.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {proofSheet} from './whole-set.mjs'
import {allowsPeople} from './life-story.mjs'
import {validRect} from './public/evidence.mjs'
import {renderLayer} from './scene.mjs'
import {finalView} from './assurance.mjs'
import {titleValid} from './benefit.mjs'
import {safeLine} from './finish-cover.mjs'
import {offerAllowed} from './conversion.mjs'

const start=job=>shots(job.cfg).findIndex(t=>!t.white)
const parse=answer=>JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
const clean=(v,n=80)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[<>\r\n]/.test(v)
const original=(job,base)=>path.join(base,job.refs[0])
const sourceHashes=(job,base)=>[job.refs[0],...job.items.map(t=>t.file)].map(f=>digest(path.join(base,f)))
const match=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
export function eligible22(job){
 return eligible21(job)&&job.cfg.board.campaign.visual.buyer===22&&!!job.release20&&!!job.card21?.hashes&&
  job.items.every((t,i)=>t.final20?.state==='相符'&&t.final20.sha===job.card21.hashes[i+1])
}
export function validateBuyer(p,noun){
 if(!['problem','benefit','contact','protect','occasion'].every(k=>clean(p?.[k],128))||p.pages?.length!==5||
   !p.pages.every(t=>clean(t.head,11)&&clean(t.sub,18)&&clean(t.basis,80))||
   ![1,2,4].every(i=>validRect(p.pages[i].box))||new Set(p.pages.map(t=>t.head)).size!==5||
   !p.pages[0].head.includes(noun))throw Error('买家策划缺少品名、证据或原片取景')
 return p
}
export async function planBuyer(opts){
 try{return await proposeBuyer(opts)}catch(e){
  if(e.message!=='买家策划缺少品名、证据或原片取景')throw e
  opts.signal.throwIfAborted()
  return proposeBuyer(opts,true)
 }
}
async function proposeBuyer({job,base,run,signal},retry=false){
 const b=job.cfg.board,c=b.campaign,v=c.visual
 const sheet=await proofSheet(base,job.items,'buyer22-before.png')
 const {answer}=await run({cwd:base,files:[original(job,base),sheet],signal,copy:true,prompt:guard+
 (retry?'前一提案格式不合格。严格五页，每条文字不超过14字，首图完整保留指定品名；长段落各不超过80字。框用4个数字，右大于左，下大于上。':'')+
 (v.editorial===26?purchase26:v.place===24?choiceBrief24:'')+(v.editorial===26?'只允许在同一实物上比较能同时看到的结构。不要求对照另一款、测尺寸或拿家里同类物，避免形容材质、承诺容量或效果。用一句与使用习惯有关的问题和一句能让人做决定的具体回答。没有证据时交代限制。接触只作用于无字部位，所有原标和五金完整露出。'+JSON.stringify({决策:v.decision,保护:v.lock,摄影:v.beat,用途:v.contact}):'')+'只做销售策划并输出JSON。图1唯一实物原片，图2当前六图。先找买家在具体场合的麻烦，给一个能被照片直接证明的购买理由。放弃看不出品类的标题、参数堆砌、空泛口号和生硬劝退。每页回答不同问题。'+
 '首图标题3到8字必须逐字含「'+v.noun+'」，副句6到14字口语化，说清生活中有什么用，优先结构带来的选择便利，静物也要成立。标题要在小图直接认出完整品类。副句优先4到6字逗号4到6字的两拍短句，讲买家选择与可见差异。不要只复述颜色形状，不写左右手、已经发生的动作或抽象感受。第二页是常用位置的局部用途，第三页是另一独特结构的实物细节，二三页仅用原片局部，不能承诺动作演示。第四页是真实使用的瞬间，成人直接接触商品且看得到任务结果，不是刚要动手。第五页直问最关键适配问题，副句告诉买家拿什么与哪里比较或如何选择，给出可以实际观察的选择条件。不要求用图片量实物长度，不能编造尺寸。标题3到8、副句6到14字。不能承诺打开、拆卸、兼容、容量或随附。'+
 '二、三、五页的box必填，用原片完整画布归一化0至1000，[左,上,右,下]，包围可见依据，三个框应有差别。每页basis只给一句视觉证据。严格5项。contact给出一个可拍摄的手指落点、动作和已经达成的结果。protect明确列出不可遮挡的标识、纹样和所有五金。'+
 '格式 {"problem":"买家问题","benefit":"购买理由","contact":"接触与结果","protect":"保护区","occasion":"具体生活地点","pages":[{"head":"标题","sub":"副句","basis":"证据","box":null}]}。资料'+JSON.stringify({name:job.cfg.name,buyer:b.sales?.buyer,facts:c.facts,avoid:v.avoid,notes:c.unknown,request:job.cfg.brief})})
 return validateBuyer(parse(answer),v.noun)
}
export function contactNeeded(job){
 const t=job.items[start(job)+3]
 return allowsPeople(job.cfg)&&job.card21?.action===0&&!t?.protectedLayer?.verified
}
export function contactPrompt(job,plan){
 return guard+lens(job.cfg.board,'retry')+'只调用一次内置 image_gen 制作一幅独立的正方形无文案真人使用摄影。附件是唯一的待售实物，锁定主体为原片摄影图层，精确保留视角、外轮廓、材质及标识。用同机位的真实日常环境做背景，以成年人手部做局部前景。不要另画标签或额外装饰字。'+
 '先保护原标、织带、纹样、五金及细孔，始终看得到，不要让手挡住任何关键零件。人从侧后方入画，用指腹轻触无标外缘。尽可能只用一只手，另一只手有自然分工才出现，与手臂连续。接触点可见、受力合理。画面要看到商品用途已经实现，只有摸到商品不够。道具与商品要区分开。产品主体在画面中央偏下，占幅约65%，上方20%是自然虚化背景，不放关键信息。禁止改动商品、增加配件或绘制未知结构，禁止空白条幅、广告字、标注和拼图。'+
 JSON.stringify({场景:plan.occasion,任务:plan.contact,实物:job.cfg.board.campaign.facts,不能遮挡:plan.protect,限制:job.cfg.board.campaign.unknown,用户要求:job.cfg.brief})
}
export async function shootContact({job,base,run,signal},plan){
 if(!contactNeeded(job))return null
 const file='buyer22-action.png',dest=path.join(base,file)
 const {image}=await run({cwd:base,signal,files:[original(job,base)],prompt:contactPrompt(job,plan)})
 signal.throwIfAborted()
 fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 return {file,sha:digest(dest)}
}

export async function registerContact({job,base,run,signal},action){
 if(!action)return null
 const src=original(job,base),file=path.join(base,action.file)
 if(action.sha!==digest(file))throw Error('使用摄影已改变')
 const {answer}=await run({cwd:base,files:[src,file],signal,copy:true,prompt:guard+
 '仅对比原片与生成摄影。核对待售实物轮廓、开孔、原标、纹样、数量、配件、手部接触和用途结果。识别是否有单个平面小标识或小图案需要原片图层校正。仅当原片与场景稿朝向、透视、光线一致且该区域完全无遮挡时允许映射，用0至1000全图坐标[左,上,右,下]分别给紧包围品牌布标或标志的原图source、摄影稿target、摄影稿最接近的完整手部hand。没有合适标识填null。不得用贴图掩盖不同结构。只返回JSON {"patch":null,"contact":true,"result":true,"reason":"指出实际动作和可见问题"}。patch若适用为{"source":[],"target":[],"hand":[],"uncovered":true}。只握住、准备、清理周边、碰道具或搬位置，不算用途已实现。'})
 const q=parse(answer)
 return {contact:q.contact===true,result:q.result===true,reason:String(q.reason||'').slice(0,160),patch:q.patch||null}
}
export function candidateIssue(job,i,row,slot){
 const noun=job.cfg.board.campaign.visual.noun
 if(!slot&&!titleValid(row.head,row.sub,noun))return '品名或利益句不合格'
 if(slot===4&&job.cfg.board.campaign.visual.place===24){
  const risk=choiceRisk24([row.head,row.sub,row.fit].join('／'))
  if(risk)return risk
 }
 if(!offerAllowed(job,i,row,slot===4))return '文案未通过承诺与重复检查'
 return ''
}
export async function buyerDrafts(opts,plan,action,registration){
 const {job,base,signal,check=checkFile}=opts
 const h=start(job),src=original(job,base),plate=path.join(base,'stage21-plate.png'),board=structuredClone(job.cfg.board)
 const drafts=[]
 for(const [slot,row] of plan.pages.entries()){
  signal.throwIfAborted()
  const i=h+slot,rec={slot,i,copy:row.head+'／'+row.sub}
  drafts.push(rec)
  const explain=candidateIssue(job,i,row,slot)
  if(explain){rec.skip=explain;continue}
  if(slot===3&&(!action||!registration?.contact||!registration.result)){
   rec.skip=registration?.reason||'沿用已验证场景或遵守无人要求';continue
  }
  const file='buyer22-'+slot+'.png',dest=path.join(base,file)
  const bg=slot===0&&fs.existsSync(plate)?plate:slot===3?path.join(base,action.file):null
  if(slot===3&&digest(bg)!==action.sha)throw Error('人物层变化')
  board.buyerLayout={slot,patch:slot===3?registration.patch:null}
  board.rows[i]={...board.rows[i],...row,tag:'',condition:''}
  try{
   const image=await renderLayer(src,bg,board,i,'buyer22')
   signal.throwIfAborted()
   fs.writeFileSync(dest,image,{flag:'wx'})
   const report=check(dest,job.cfg,false)
   if(!report?.size||report.unknown||report.problems?.length){rec.skip='排版文件不合格';continue}
   Object.assign(rec,{file,sha:digest(dest),report})
  }catch(e){signal.throwIfAborted();rec.skip='保留前稿。'+String(e.message).slice(0,90)}
 }
 return drafts
}

const ready=d=>!!(d.file&&!d.skip)
function proposed(job,drafts){
 return job.items.map((it,i)=>{
  const d=drafts.find(t=>t.i===i&&ready(t))
  return d?{...it,...d.report,file:d.file,copy:d.copy,layout:d.slot!==3,frame:['购买理由','实物用途','原片细节','使用结果示意','买前核对'][d.slot],previous:it.file,unknown:false,locked:false}:it
 })
}
function unchanged(opts,drafts){
 const {job,base}=opts
 if(!match(sourceHashes(job,base),job.card21.hashes)||drafts.some(d=>ready(d)&&digest(path.join(base,d.file))!==d.sha))throw Error('买家复核期间文件已变化')
}
export function qualified(d,v){
 return ready(d)&&v?.identity===true&&v.visible===true&&v.readable===true&&v.improves===true&&clean(v.why,180)&&
  (d.slot!==3||v.contact===true&&v.result===true)
}
export async function checkBuyerFiles({base,run,signal},files,slots){
 const prompt=guard+'只做对照审稿。图1实物原图，图2及3分别是原版、新版六格套图，按两列三行读。图4起是待核新稿单张大图，图位依次为'+slots.join('、')+'。只对这些新稿返回判断，每张与图1比实物，与图2对应位置比商业表现。作为局部放大的图按原片局部核验；对白色商品注意边缘。identity原标纹样、五金小孔连接、比例数量无冲突且手没有挡住关键部位。visible利益与副句在该张可核实，无虚构结构参数、效果、赠品或动作。readable文字正确不压主体、层级清楚、无出界。improves比对应图更能解决一个实际购买问题，首图必须在小图有更强点击意愿，选购页须能实际核对，细节不能只重复前页。contact为手直接接触本品，result为核心用途已发生，非准备、观察、递拿道具。看不清填false。只返回JSON {"rows":[{"slot":1,"identity":true,"visible":true,"readable":true,"improves":true,"contact":false,"result":false,"why":"该张的实物与商业原因，40字内"}]}。slot填对应的实际图位，按'+slots.join('、')+'依次返回'+slots.length+'条。'
 const hashes=files.map(digest)
 for(let attempt=0;attempt<2;attempt++){
  signal.throwIfAborted()
  const {answer}=await run({cwd:base,files,signal,copy:true,prompt:prompt+
   (attempt?'上次返回的 JSON 不完整，请根据同一批附件重新核验，只返回合法 JSON 对象。':'')})
  signal.throwIfAborted()
  if(files.some((p,i)=>digest(p)!==hashes[i]))throw Error('买家对照稿发生变化')
  let reply
  try{reply=parse(answer)}catch(e){
   if(!attempt&&e instanceof SyntaxError)continue
   throw e
  }
  const rows=reply?.rows
  if(!Array.isArray(rows)||rows.length!==slots.length||rows.some((q,i)=>q?.slot!==slots[i]||!clean(q.why,180)))throw Error('图位复核不完整')
  return rows
 }
}
export async function compareBuyer(opts,drafts){
 const {job,base,run,signal}=opts
 unchanged(opts,drafts)
 const active=drafts.filter(ready)
 if(!active.length)return []
 const before=path.join(base,opts.dispute?'buyer22-base-dispute.png':opts.guide?'buyer22-base-choice.png':opts.caption?'buyer22-current.png':opts.extra?'buyer22-mid.png':'buyer22-before.png')
 if(opts.guide||opts.caption||opts.extra)await proofSheet(base,job.items,path.basename(before))
 const trial=await proofSheet(base,proposed(job,drafts),opts.guide?'buyer22-guide-test.png':opts.caption?'buyer22-caption-test.png':opts.extra?'buyer22-ideas2.png':'buyer22-ideas.png')
 const files=[original(job,base),before,trial,...active.map(t=>path.join(base,t.file))]
 const rows=await checkBuyerFiles({base,run,signal},files,active.map(t=>t.i+1))
 unchanged(opts,drafts)
 return rows
}
export function selectBuyer(job,drafts,rows){
 const pool=drafts.filter(d=>qualified(d,rows.find(v=>v.slot===d.i+1)))
 const chosen=[]
 for(const d of pool){
  const items=proposed(job,[...chosen,d])
  const heads=items.map(t=>t.copy?.split('／')[0]).filter(Boolean)
  if(new Set(heads).size===heads.length&&!copyConflicts(job.cfg,items).length)chosen.push(d)
 }
 return chosen
}
export function buyerTrial(job,plan,chosen){
 const trial=structuredClone(job)
 trial.items=proposed(trial,chosen)
 for(const d of chosen){
  const row=plan.pages[d.slot]
  Object.assign(trial.cfg.board.rows[d.i],{head:row.head,sub:row.sub,tag:'',condition:'',box:row.box||null,proof:row.basis})
 }
 return trial
}
export async function inspectBuyer(opts,plan,chosen){
 if(!chosen.length)return null
 unchanged(opts,chosen)
 const job=buyerTrial(opts.job,plan,chosen)
 const review=await finalView({...opts,job},job.items,chosen.some(t=>t.slot===3)?'core':true)
 unchanged(opts,chosen)
 return review
}
export function approved(chosen,review){
 return chosen.filter(d=>review?.hashes?.[d.i+1]===d.sha&&review.rows?.[d.i]?.state==='相符'&&(d.slot!==3||review.core===true))
}
export function setVerdict(before,after){
 const score=s=>Array.isArray(s?.score)&&s.score.length===4&&s.score.every(t=>Number.isInteger(t)&&t>=0&&t<=5)
 if(!score(before)||!score(after)||!clean(before.why,180)||!clean(after.why,180))throw Error('商业对照缺少四项分或理由')
 const net=after.score.map((v,k)=>v-before.score[k])
 return {net,pass:after.coherent===true&&after.trueProduct===true&&net.every(t=>t>=0)&&net.some(t=>t>0)}
}
export async function judgeBuyer(opts,plan,chosen){
 if(!chosen.length)return null
 const {job,base,run,signal}=opts
 unchanged(opts,chosen)
 const before=path.join(base,opts.dispute?'buyer22-base-dispute.png':opts.guide?'buyer22-base-choice.png':opts.caption?'buyer22-current.png':opts.extra?'buyer22-mid.png':'buyer22-before.png')
 if(opts.dispute)await proofSheet(base,job.items,path.basename(before))
 const after=await proofSheet(base,buyerTrial(job,plan,chosen).items,opts.dispute?'buyer22-use-set.png':opts.guide?'buyer22-guide-set.png':opts.caption?'buyer22-caption-set.png':opts.extra?'buyer22-after2.png':'buyer22-after.png')
 const flip=parseInt(job.card21.hashes[0].slice(-2),16)%2
 const order=flip?[after,before]:[before,after]
 const {answer}=await run({cwd:base,signal,files:[original(job,base),...order],copy:true,prompt:guard+
 '匿名比较两套电商六图。图1是唯一商品，图2图3分别是两套作品，各自按两列三行阅读。先看同一个商品与原标，再看购买理由、使用结果与适合谁。score按列表首图一眼点击、理解卖点的速度、使用证据与信任、是否会帮助选购四项打0至5整数，缺失为0，一般为3，直观且有说服力为5。首图相同给相同吸引分；相同内容不要无故变分。局部放大合理。coherent检查整套文案层次、风格、视角丰富度及信息不互相冲突。trueProduct仅在未发现实物矛盾、虚假承诺或误导时为true。只返回JSON {"sets":[{"score":[3,3,3,3],"coherent":true,"trueProduct":true,"why":"具体优势或不足，40字内"}]}，按输入顺序恰好两组。'})
 const {sets}=parse(answer)
 if(sets?.length!==2)throw Error('缺少整套对照')
 const a=sets[flip],b=sets[1-flip]
 unchanged(opts,chosen)
 return {before:a,after:b,flip,...setVerdict(a,b)}
}

export function gaps22(job,used){
 const h=start(job)
 return {hero:!used.includes(h),choice:!used.includes(h+4)}
}
export async function buyingAngle({job,base,run,signal},plan,issues){
 const v=job.cfg.board.campaign.visual
 const {answer}=await run({cwd:base,signal,copy:true,files:[original(job,base),path.join(base,'buyer22-before.png')],prompt:guard+
 '为图一这件商品补做首图广告和买前选购页。图二是现有套图。上一稿没能打动买家：'+JSON.stringify(issues)+'。仅输出JSON。关键任务：把形状换成具体的生活好处。不要套话，别堆材料。'+
 '首图要像能卖货的品牌广告，hero品名必须含「'+v.noun+'」，tagline是最醒目的标题，两拍短句共7至13字，逗号停顿。先痛点或实物差异、后实际便利，如“长短分格，早晨好挑”“调料上架，台面留给切菜”。下方一条fact为照片直接可见的结构依据4至10字，不能重复标题内容。scene写具体环境和能拍到的效果，保留原片机位。不要编造功能规格。'+
 '选购页完全放弃未提供的尺寸、重量、测量和兼容数值。只用原片可见的一个客观差异帮买家按使用习惯二选一。head问买前会问的具体问题，sub直接回答本款是什么，fit告诉哪种人适合，用简短人话。例「纸从哪抽？」「前面有横向抽口」「柜下取纸，不用从顶部伸手」。三句不能重复，不能默认不可见功能。box是全幅原片0至1000坐标里紧包围该特征的[左,上,右,下]。'+
 '格式 {"hero":"3至8字品名","tagline":"7至13字","fact":"可见依据","scene":"有现实依据的拍摄现场","choice":{"head":"3到8字","sub":"6到14字","fit":"6到15字","box":[]}}。资料'+JSON.stringify({problem:plan.problem,avoid:plan.protect,facts:job.cfg.board.campaign.facts,unknown:job.cfg.board.campaign.unknown,brief:job.cfg.brief})})
 const p=parse(answer)
 if(!clean(p.hero,10)||!clean(p.tagline,16)||!clean(p.fact,14)||!clean(p.scene,200)||!clean(p.choice?.head,10)||!clean(p.choice.sub,18)||!clean(p.choice.fit,18)||!validRect(p.choice.box))throw Error('购买理由或取景缺失')
 return p
}
export async function shootOffer(opts,angle){
 const {job,base,run,signal}=opts
 const v=job.cfg.board.campaign.visual
 if(!angle.hero.includes(v.noun))return null
 const {image}=await run({cwd:base,signal,files:[original(job,base)],prompt:guard+
 '只调用一次内置 image_gen，以附件为商品原片制作一张高完成度 1:1 电商首图摄影。单一画面。用合法的日常使用效果和环境证明购买好处，品类一眼可认。画面不放任何新文字，后期会排版。上方30%是自然虚化的有层次的暗景留白，不能有黑条或分隔。商品在下方三分之二，完整显示，每个部件不出画。'+
 '按原片视角向外延展环境，所有原标、结构、铸字、五金及开孔位置像素级保留，不改变产品比例和数量。高质感实拍侧光，强调色、深浅色、自然承托和真实投影。演示道具要小，避免误以为随附。不加人或手。卖点涉及实际使用效果时，务必在同一张里看见效果，比如说分类就把不同小物放进对应格，提柜下就呈现柜底。不能凭空给封闭商品加开口、内部或未确认的功能。不能覆盖原件关键细节。'+
 JSON.stringify({实物:job.cfg.board.campaign.facts,避错:v.avoid,标题含义:angle.tagline,依据:angle.fact,现场:angle.scene,限制:job.cfg.board.campaign.unknown})})
 signal.throwIfAborted()
 const file='buyer22-offer.png',dest=path.join(base,file)
 fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 return {file,sha:digest(dest)}
}

export function secondPlan(plan,angle){
 const p=structuredClone(plan)
 p.pages[0]={head:angle.hero,sub:angle.tagline,basis:angle.fact,box:null}
 p.pages[4]={...angle.choice,basis:angle.choice.fit}
 return p
}
export function proofRetry(job,reg,review,first){
 if(!reg?.contact||!reg?.result||!contactNeeded(job))return false
 const i=start(job)+3,verdict=first.find(t=>t.slot===i+1)
 const reason=review?.rows[i]?.reason||''
 return verdict?.identity===true&&verdict.contact===true&&verdict.result===true&&
  /手指|遮挡|挡住|握持|手部/.test(reason)&&!/变形|不符|错误|改动|原标|重绘|纹样/.test(reg.reason+reason)
}
export async function featureDrafts(opts,plan,angle,offer,action,reg,prior,used){
 const {job,base,signal,check=checkFile}=opts,h=start(job)
 const gaps=gaps22(job,used),out=[]
 for(const slot of [0,3,4]){
  if(slot===0&&(!gaps.hero||!offer)||slot===4&&!gaps.choice||
    slot===3&&(!action||!proofRetry(job,reg,prior.review,prior.rows)||used.includes(h+slot)))continue
  const row=plan.pages[slot],i=h+slot,d={slot,i,copy:[row.head,row.sub,slot===0?angle.fact:slot===4?row.fit:null].filter(Boolean).join('／')}
  out.push(d)
  if(!offerAllowed(job,i,row,slot===4)||slot===0&&!safeLine(angle.fact,3)||slot===4&&!safeLine(row.fit,5)){
   d.skip='文案或事实限制';continue
  }
  const board=structuredClone(job.cfg.board)
  board.buyerLayout={slot,feature:angle,patch:slot===3?reg.patch:null}
  board.rows[i]={...board.rows[i],...row,tag:'',condition:''}
  const photo=slot===0?offer:slot===3?action:null,bg=photo?path.join(base,photo.file):null
  if(bg&&digest(bg)!==photo.sha)throw Error('广告摄影已变化')
  try{
   const file='buyer22-retry-'+slot+'.png',dest=path.join(base,file)
   const bytes=await renderLayer(original(job,base),bg,board,i,'buyer22')
   signal.throwIfAborted()
   fs.writeFileSync(dest,bytes,{flag:'wx'})
   const report=check(dest,job.cfg,false)
   if(!report?.size||report.unknown||report.problems?.length){d.skip='规格检查未通过';continue}
   Object.assign(d,{file,report,sha:digest(dest)})
  }catch(e){signal.throwIfAborted();d.skip=String(e.message).slice(0,100)}
 }
 return out
}
export function applyRound(job,plan,round){
 const {drafts,rows,review,vote}=round
 const chosen=approved(selectBuyer(job,drafts,rows),review)
 if(!chosen.length||!vote||!setVerdict(vote.before,vote.after).pass)return {job:structuredClone(job),used:[]}
 const trial=buyerTrial(job,plan,chosen)
 for(const d of chosen){
  const item=trial.items[d.i],v=review.rows[d.i]
  item.review='相符 · '+v.reason
  item.final20={state:'相符',sha:d.sha,prior:job.items[d.i].review,reason:v.reason,replaced:true}
  if(d.slot===3)item.live={file:d.file,use:true,reason:v.reason}
  trial.card21.hashes[d.i+1]=d.sha
 }
 return {job:trial,used:chosen.map(t=>t.i)}
}
export async function doRound(opts,plan,drafts){
 const rows=await compareBuyer(opts,drafts)
 const selected=selectBuyer(opts.job,drafts,rows)
 const review=await inspectBuyer(opts,plan,selected)
 const vote=await judgeBuyer(opts,plan,approved(selected,review))
 return {drafts,rows,review,vote}
}
export async function finishBuyer(opts,record){
 const {job,base,signal}=opts
 const {plan,first,angle,second}=record
 unchanged(opts,first.drafts)
 const one=applyRound(job,plan,first)
 let next=one.job,used=one.used
 if(second){
  unchanged({...opts,job:next},second.drafts)
  const two=applyRound(next,secondPlan(plan,angle),second)
  next=two.job;used=used.concat(two.used)
 }
 const audit={...record,prior:job.card21,used,source:heroSource(job)}
 if(used.length){
  delete next.card21
  await rateDelivery({...opts,job:next})
  signal.throwIfAborted()
  if(!next.card21?.hashes||!match(next.card21.hashes,sourceHashes(next,base)))throw Error('交付摘要未通过检查')
  if(used.includes(start(job)+3)&&next.card21.action!==2){
   audit.reverted='交付复核未确认使用结果，保留此前整套';audit.used=[]
  }
 }
 unchanged(opts,first.drafts)
 if(audit.used.length){
  job.items.splice(0,job.items.length,...next.items);job.cfg.board.rows=next.cfg.board.rows;job.card21=next.card21
 }
 job.buyer22=audit
}
export async function buyerPass(opts){
 const {job,status}=opts
 if(!eligible22(job)||job.buyer22)return
 unchanged(opts,[])
 status?.('核实买家问题与可见依据')
 const plan=await planBuyer(opts)
 status?.('检查手部接触、原标与使用结果')
 const action=await shootContact(opts,plan),reg=await registerContact(opts,action)
 const drafts=await buyerDrafts(opts,plan,action,reg)
 status?.('逐张核对买家问题与原片并比较整套')
 const first=await doRound(opts,plan,drafts)
 const record={plan,action,reg,first}
 const one=applyRound(job,plan,first),gaps=gaps22(job,one.used)
 if(gaps.hero||gaps.choice||proofRetry(one.job,reg,first.review,first.rows)){
  try{
   status?.('补验首图购买理由与选购建议')
   const angle=await buyingAngle(opts,plan,first.rows.filter(t=>[start(job)+1,start(job)+5].includes(t.slot)).map(t=>t.why))
   record.angle=angle
   const offer=gaps.hero?await shootOffer(opts,angle):null
   record.offer=offer
   const extra={...opts,job:one.job,extra:true},p=secondPlan(plan,angle)
   const d=await featureDrafts(extra,p,angle,offer,action,reg,first,one.used)
   record.second=await doRound(extra,p,d)
  }catch(e){opts.signal.throwIfAborted();record.note='补验未完成。'+String(e.message).slice(0,120)}
 }
 await finishBuyer(opts,record)
}

export function reportedDamage(s){
 const text=String(s||'').replace(/(?:没有|未见|未发现|无)(?:明显|明显的)?(?:结构错误|变形|偏差|改动|不符)/g,'')
 return /变形|不符|偏差|结构错误|改动/.test(text)
}
export function needsCaption(job){
 const r=job.buyer22,h=start(job)
 if(!eligible22(job)||!r?.action||r.caption||r.used.includes(h+3)||!r.reg?.contact||!r.reg.result||!contactNeeded(job))return false
 const first=r.first.rows.find(v=>v.slot===h+4)
 return first?.identity===true&&first.contact===true&&first.result===true&&
  !reportedDamage(r.reg.reason)
}
export async function describeAction({job,base,run,signal},action){
 const f=path.join(base,action.file)
 if(digest(f)!==action.sha)throw Error('取用场景文件已变化')
 const {answer}=await run({cwd:base,signal,files:[original(job,base),f],copy:true,prompt:guard+
 (job.cfg.board?.campaign?.visual?.rebuild===27?'用层板、提手、盒身、外壳等中性名词，不推断木材、真皮、金属等材料。只说画面中已经完成的用途，副句少于十三个汉字。':'')+'图1原片，图2真人使用示意。核实图2是否具有相同设计与细节、没有异常受力或镜像，原标图案、数量和结构可核实，人物指尖直接接触商品并可见其用途已经实现。缺一项或有疑点pass填false。只按图2实际可见的结果写两行简短中文。例：标题“纸从前面抽”，副句“一手扶住盒身，一手抽纸”。不要把抽纸说成擦手，不说未显示的前后动作，不做功能推断。只返回JSON {"pass":true,"head":"3至8字","sub":"6至14字","why":"依据"}。'})
 return parse(answer)
}
export async function captionPass(opts){
 const {job,base,signal,check=checkFile}=opts
 if(!needsCaption(job))return
 const r=job.buyer22,i=start(job)+3
 const note=r.caption={used:false,reason:'使用画面重排未完成，保留前稿'}
 unchanged(opts,[])
 const q=note.claim=await describeAction(opts,r.action)
 if(q.pass!==true||!clean(q.why,160)||!offerAllowed(job,i,q,false)){
  note.reason=String(q.why||'实物或使用描述不可靠').slice(0,160);return
 }
 const p=structuredClone(r.plan)
 const row=p.pages[3]={head:q.head,sub:q.sub,basis:q.why,box:null}
 const board=structuredClone(job.cfg.board)
 board.rows[i]={...board.rows[i],...row,tag:''}
 board.buyerLayout={slot:3,caption:true,patch:r.reg.patch}
 const file='buyer22-caption.png',dest=path.join(base,file),scene=path.join(base,r.action.file)
 if(digest(scene)!==r.action.sha)throw Error('人物层已变化')
 const bytes=await renderLayer(original(job,base),scene,board,i,'buyer22')
 signal.throwIfAborted()
 fs.writeFileSync(dest,bytes,{flag:'wx'})
 const report=check(dest,job.cfg,false)
 if(!report.size||report.unknown||report.problems.length){note.reason='重排文件规格不符';return}
 const drafts=[{file,report,sha:digest(dest),slot:3,i,copy:q.head+'／'+q.sub}]
 const round=note.round=await doRound({...opts,caption:true},p,drafts)
 const {job:next,used}=applyRound(job,p,round)
 if(!used.length){
  note.reason=round.vote?.after?.why||round.review?.rows[i]?.reason||round.rows[0]?.why||'未通过整套比较';return
 }
 delete next.card21
 await rateDelivery({...opts,job:next})
 signal.throwIfAborted()
 unchanged(opts,drafts)
 if(next.card21?.action!==2||!match(next.card21.hashes,sourceHashes(next,base))){note.reason='交付复盘未确认用途';return}
 note.used=true;note.reason=next.card21.proof;r.used.push(i)
 job.items.splice(0,job.items.length,...next.items);job.cfg.board.rows=next.cfg.board.rows;job.card21=next.card21
}

export function needsGuide(job){
 return eligible22(job)&&!!job.buyer22&&!job.buyer22.guide&&!job.buyer22.used.includes(start(job)+4)
}
export async function guideIdea({job,base,signal,run}){
 const i=start(job)+4,r=job.buyer22
 const issue=r.second?.review?.rows[i]?.reason||r.second?.rows.find(v=>v.slot===i+1)?.why||r.plan.problem
 const {answer}=await run({cwd:base,signal,copy:true,files:[original(job,base),path.join(base,job.items[i].file)],prompt:guard+
 (job.cfg.board.campaign.visual.editorial===26?purchase26:job.cfg.board.campaign.visual.place===24?choiceBrief24:'')+'只策划一张买前判断卡。图一是唯一实物原片，图二当前稿。买家拿不到商品，不能要求拿旧物与屏幕上的实物量尺寸。上次复核意见：'+issue+
 '。在原片上找一个一眼能认、决定是否合用的结构差异。用三句短话说透：1 具体选购疑问 2 本品看哪里、是什么 3 '+(job.cfg.board.campaign.visual.editorial===26?'用习惯做出有实物依据的选择。例如“从哪里抽纸”“出纸口在盒身正面”“习惯向前平抽可选正面横口”。':'明确用手头什么或日常习惯作对照，符合什么条件才适合。如“抽纸口在哪？”“横口在正面”“习惯从正面抽就选这款”，或“夹端带齿吗？”“前端平直，内侧无齿”“对照家里厨房夹，习惯平口就选”。')+'不能搬用例子。不能断言图中看不见的结构、清洁、功能和适用范围。避免劝退、数值、无法看见的动作、主观形容词和生造词。不得画新东西。box使用图一原片全画布左上右下千分位整数，紧框一个肉眼能核对的局部，不能框整个商品。只返回JSON {"head":"问题3至8字","sub":"本品事实5至14字","fit":"对照对象与判断条件8至18字","box":[]}。实物资料'+JSON.stringify({facts:job.cfg.board.campaign.facts,problem:r.plan.problem,known:job.cfg.brief})})
 return parse(answer)
}
export function validGuide(q){
 return safeLine(q?.head,3)&&q.head.length<=9&&safeLine(q.sub)&&clean(q.fit,18)&&q.fit.length>=6&&
  !/[0-9%／]|保证|绝对|全网|实测|赠送|建议另选|一定|万能|通用|厘米|净宽|内径|直径|测量/.test(q.fit)&&validRect(q.box)&&
  (q.box[2]-q.box[0])*(q.box[3]-q.box[1])<400000
}
export async function guidePass(opts){
 const {job,base,signal,check=checkFile}=opts
 if(!needsGuide(job))return
 unchanged(opts,[])
 const r=job.buyer22,i=start(job)+4,note=r.guide={used:false,reason:'保留已审选购稿'}
 const q=note.claim=await guideIdea(opts)
 if(!validGuide(q)||!offerAllowed(job,i,q,true)){note.reason='证据范围或文案未通过校验';return}
 const plan=structuredClone(r.plan)
 plan.pages[4]={...q,basis:q.fit}
 const board=structuredClone(job.cfg.board)
 board.rows[i]={...board.rows[i],...q,tag:''}
 board.buyerLayout={slot:4,guide:true}
 const file='buyer22-guide.png',dest=path.join(base,file)
 const bytes=await renderLayer(original(job,base),null,board,i,'buyer22')
 signal.throwIfAborted()
 fs.writeFileSync(dest,bytes,{flag:'wx'})
 const report=check(dest,job.cfg,false)
 if(!report?.size||report.problems.length||report.unknown){note.reason='原图取景或文件不符';return}
 const drafts=[{file,report,sha:digest(dest),slot:4,i,copy:q.head+'／'+q.sub+'／'+q.fit}]
 const round=note.round=await doRound({...opts,guide:true},plan,drafts)
 const {job:next,used}=applyRound(job,plan,round)
 if(!used.length){
  note.reason=round.vote?.after?.why||round.review?.rows[i]?.reason||round.rows[0]?.why||'未形成提升';return
 }
 delete next.card21
 await rateDelivery({...opts,job:next})
 signal.throwIfAborted()
 unchanged(opts,drafts)
 if(!match(next.card21?.hashes,sourceHashes(next,base))||next.card21.points[6]<job.card21.points[6]){
  note.reason='选购决策评分未通过复核';return
 }
 note.used=true;note.reason=next.items[i].final20.reason;r.used.push(i)
 job.items.splice(0,job.items.length,...next.items);job.cfg.board.rows=next.cfg.board.rows;job.card21=next.card21
}

export function pendingEvidence(job){
 const c=job.buyer22?.caption,q=c?.round
 return !!(eligible22(job)&&!c?.used&&!c?.dispute&&q?.review?.core===false&&
  q.review.rows?.length===6&&q.review.rows.every(v=>v.state==='相符')&&
  q.drafts?.length===1&&q.drafts[0].slot===3&&qualified(q.drafts[0],q.rows[0]))
}
// Match V5.20's dispute rule. Never infer a positive result from descriptive text.
export async function resolveContact(opts){
 const {job,base,run,signal}=opts
 if(!pendingEvidence(job))return
 const r=job.buyer22,c=r.caption,q=c.round,i=start(job)+3,d=q.drafts[0]
 const verify=c.dispute={checks:[],used:false}
 c.reason='没有两轮独立确认的实际用途'
 if(d.i!==i||d.file!=='buyer22-caption.png'||d.sha!==q.review.hashes[i+1]||q.review.hashes[0]!==job.card21.hashes[0])throw Error('复试与存档不符')
 unchanged(opts,[d])
 const plan=structuredClone(r.plan)
 plan.pages[3]={head:c.claim.head,sub:c.claim.sub,basis:c.claim.why,box:null}
 if(!selectBuyer(job,[d],q.rows).length)return
 const old=path.join(base,job.items[i].file),photo=original(job,base),pic=path.join(base,d.file)
 for(const reverse of [false,true]){
  const {answer}=await run({cwd:base,signal,files:reverse?[photo,pic,old]:[photo,old,pic],copy:true,prompt:guard+
   '只做独立使用证据核验。图1商品原片。图2、3是同款两张图。分别看手是否直接接触本品、核心用途是否已经发生、商品结构与原标以及文案是否可信。原片小窗只作实物对照，不能替代实际使用。只依据主要摄影中人手与商品接触及结果，碰道具、准备和陈列都不算。拿不准填false。只返回JSON {"rows":[{"identity":true,"contact":true,"result":true,"truthful":true,"why":"可见证据"}]}，按图2、3严格两项。'})
  const {rows}=parse(answer)
  signal.throwIfAborted()
  unchanged(opts,[d])
  if(!Array.isArray(rows)||rows.length!==2)throw Error('缺少双向核对')
  const observed=rows[reverse?0:1]
  verify.checks.push({reverse,rows})
  if(!clean(observed?.why,150)||!['identity','contact','result','truthful'].every(k=>observed[k]===true)){
   c.reason=String(observed?.why||c.reason).slice(0,150);return
  }
 }
 const vote=verify.vote=await judgeBuyer({...opts,dispute:true},plan,[d])
 if(!vote.pass){c.reason=vote.after.why;return}
 const trial=buyerTrial(job,plan,[d]),it=trial.items[i],why=verify.checks.map(t=>t.rows[t.reverse?0:1].why).join('。')
 it.review='相符 · '+why
 it.final20={state:'相符',reason:why,sha:d.sha,prior:job.items[i].review,replaced:true}
 it.live={use:true,file:d.file,reason:why}
 delete trial.card21
 await rateDelivery({...opts,job:trial})
 signal.throwIfAborted()
 unchanged(opts,[d])
 if(trial.card21?.action!==2||!match(trial.card21.hashes,sourceHashes(trial,base))){c.reason='整套复核未确认核心用途';return}
 job.items[i]=it;job.cfg.board.rows[i]=trial.cfg.board.rows[i];job.card21=trial.card21
 verify.used=true;c.used=true;c.reason=why;r.used.push(i)
}

export function heroSource(job){
 const i=start(job)
 return structuredClone({item:job.items[i],row:job.cfg.board.rows[i]})
}
export function preferSource(rounds){
 if(rounds?.length!==2||rounds.some(x=>![0,1,2].includes(x.pick)||!clean(x.why,180)))throw Error('首图列表盲评不完整')
 return rounds.filter((r,n)=>r.pick===n+1).length>rounds.filter((r,n)=>r.pick===2-n).length
}
export async function verifyHero22(opts){
 const {job,base,run,signal}=opts,r=job.buyer22,i=start(job)
 if(!eligible22(job)||!r?.source||r.hero||!r.used.includes(i))return
 const {item,row}=r.source,first=path.join(base,item.file),second=path.join(base,job.items[i].file)
 const verify=()=>{
  unchanged(opts,[])
  if(digest(first)!==r.prior.hashes[i+1]||item.final20.sha!==r.prior.hashes[i+1]||item.final20.state!=='相符')throw Error('首图原稿与终审不符')
 }
 verify()
 const engine=sharp(),images=await Promise.all([first,second].map(f=>engine(f).resize(160,160).png().toBuffer()))
 const rounds=[]
 for(let n=0;n<2;n++){
  const grid=path.join(base,'buyer22-feed-'+n+'.png')
  await engine({create:{width:352,height:176,channels:3,background:'#eee'}})
   .composite([0,1].map(k=>({input:images[k^n],left:8+k*176,top:8}))).png().toFile(grid)
  const {answer}=await run({cwd:base,signal,copy:true,files:[grid],prompt:guard+
   '只看两张160像素匿名搜索列表首图。假设正在选购，按第一秒点击意愿比较主体是否一眼识别、生活代入、卖点的具体性和可信度。文字看不清、只换底色或场景脱节不加分。忽略左右位置。只返回JSON {"pick":1,"why":"可见依据，40字内"}，1左胜，2右胜，0相当。'})
  rounds.push(parse(answer))
 }
 verify()
 const audit={rounds,restored:false,reason:'原稿未在反序对照中胜出，保留新版首图。'}
 if(preferSource(rounds)){
  const trial=structuredClone(job)
  trial.items[i]=structuredClone(item)
  trial.cfg.board.rows[i]=structuredClone(row)
  const grids=await Promise.all([job,trial].map((t,k)=>proofSheet(base,t.items,'buyer22-recheck-'+k+'.png')))
  const flip=parseInt(r.prior.hashes[0].slice(-2),16)%2
  const {answer}=await run({cwd:base,signal,copy:true,files:[original(job,base),grids[flip],grids[1-flip]],prompt:guard+
   '只比较两套完整电商六图。图1实物，图2和图3是两套方案，仅首图不同。按一眼点击、利益理解、实物信任、选择帮助分别打0至5整数，后五图相同的部分同分。检查首图和后五张的品名、颜色、利益、风格、证据是否一致，拒绝误导。按图2图3顺序只返回JSON {"sets":[{"score":[4,3,3,3],"coherent":true,"trueProduct":true,"why":"具体依据，40字内"}]}，恰好两套。'})
  const {sets}=parse(answer)
  if(sets?.length!==2)throw Error('首图换回后缺少整套复核')
  const before=sets[flip],after=sets[1-flip],{net}=setVerdict(before,after)
  audit.vote={before,after,net}
  audit.reason='原稿在列表占优，整套复核未确认可换回。'+after.why
  if(net.every(x=>x>=0)&&after.coherent===true&&after.trueProduct===true){
   delete trial.card21
   await rateDelivery({...opts,job:trial})
   signal.throwIfAborted()
   verify()
   if(trial.card21?.action>=job.card21.action&&match(sourceHashes(trial,base),trial.card21.hashes)){
    job.items[i]=trial.items[i];job.cfg.board.rows[i]=trial.cfg.board.rows[i];job.card21=trial.card21
    r.used=r.used.filter(k=>k!==i)
    audit.restored=true
    audit.reason='换回原首图，列表表现占优且整套四项不降。'+after.why
   }
  }
 }
 verify()
 r.hero=audit
}
