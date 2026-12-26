import fs from 'node:fs'
import {purchase26} from './editorial.mjs'
import path from 'node:path'
import os from 'node:os'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {guard,checkFile} from './codex.mjs'
import {renderLayer} from './scene.mjs'
import {offerAllowed} from './conversion.mjs'
import {allowsPeople} from './life-story.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {validRect} from './public/evidence.mjs'
import {safeLine,writeProof} from './finish-cover.mjs'

const require=createRequire(import.meta.url)
const parse=s=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1))
const sharp=()=>require(require.resolve('sharp',{paths:[process.cwd(),path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
const fileHash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
export const standards=Object.freeze({commercial:'V5.12',interaction:'V5.17',fidelity:'V5.18'})
export function identifyBaseline(hash){
 const book=JSON.parse(fs.readFileSync(new URL('./benchmarks.json',import.meta.url),'utf8'))
 if(Object.keys(standards).some(k=>standards[k]!==book[k]))throw Error('基准版本不匹配')
 return book.items.find(row=>row.source===hash)?.id||null
}
export async function proofSheet(base,items,name,sourceBase=base){
 const size=448,engine=sharp()
 const layers=await Promise.all(items.map(async(it,i)=>({input:await engine(path.join(sourceBase,it.file)).resize(size,size,{fit:'contain',background:'white'}).png().toBuffer(),left:size*(i%2),top:Math.floor(i/2)*size})))
 const target=path.join(base,name)
 const data=await engine({create:{width:2*size,height:3*size,channels:3,background:'white'}}).composite(layers).png().toBuffer()
 writeProof(target,data)
 return target
}
function actorLayer(job,scene,base){
 if(!allowsPeople(job.cfg)||scene.live?.use||scene.contextProof?.use)return
 const pool=[scene.labelTouch,...(scene.lifeProofs||[]),scene.handling]
 return pool.find(p=>p?.file&&p.person&&p.grounded&&p.contact&&p.copy&&p.outcome&&p.distinct&&
  /^((life-(story|repair))|label-touch|buyer-touch)\.png$/.test(p.file)&&fs.existsSync(path.join(base,p.file)))
}
export async function planEvidence({job,base,run,signal}){
 const {cfg,items}=job,b=cfg.board,h=shots(cfg).findIndex(x=>!x.white),scene=items[h+3]
 const prior=await proofSheet(base,items,'set-before.png')
 const actor=actorLayer(job,scene,base)
 const files=[path.join(base,job.refs[0]),prior,path.join(base,scene.scene)]
 if(actor)files.push(path.join(base,actor.file))
 const task=actor?'图4是单独的候选人物动作层，绝非商品证据。若只有原标小字偏差，且商品形状、部件、姿态、握持与原图完全相同，提供图1原标及图4对应原标的紧贴矩形框，包住整个图案与标布，旁边不含手指或其他五金。斜视、结构有疑、无法定位或标识被遮挡，patch必须null。图4有可见动作结果才允许提出修复。':'无人物修复候选，patch必须null。'
 const {answer}=await run({cwd:base,signal,copy:true,files,prompt:guard+'只做实物视觉策划，不生成图。图1唯一实物依据，图2为同款现有六图，图3为无字生活环境。'+task+
 '重新策划首图与买前判断。观察图1外形和图3，首图标题首先说区别与准确品名，副句要有日常动作、看得见的好处，短促自然，有生活感，避免空泛赞美、未发生的动作、未证实的功能或材质。根据环境决定暖木、冷雾或深色调。选购图直问一个能由实物回答的关键顾虑，副句直接给出可见事实或比较条件，'+(b.campaign.visual?.editorial===26?purchase26+'例如“纸从哪里抽”“横口在盒身正面”“习惯向前平抽可选横口”。':'可补一句买前要用自家物品怎样对照。不要只说另选、看详情、合用或自己试试。不虚构尺寸、适配或性能。例为架下好取吗？／前侧没有横杆挡手／先比板宽和两柱净距。')+'区别于前四张。所有框均按对应全图左上角为零，右下角一千，顺序左上右下。只返回JSON {"cover":{"head":"四至八字含品名","sub":"五至十三字"},"tone":"warm/cool/deep","buy":{"head":"三至八字疑问","sub":"五至十四字答案","check":"五至十四字对照条件","box":[100,300,400,500]},"patch":null}。若修复则patch为{"source":[左,上,右,下],"target":[左,上,右,下]}。'+JSON.stringify({商品:cfg.name,资料:cfg.brief,事实:b.campaign.facts,顾虑:b.sales?.doubt,未知:b.campaign.unknown,其他标题:b.rows.map(x=>x.head),风险:b.campaign.visual.avoid})})
 return {...parse(answer),actor}
}

export async function prepareProofs({job,base,signal,check=checkFile},plan){
 const {cfg,items}=job,b=structuredClone(cfg.board),h=shots(cfg).findIndex(x=>!x.white)
 const scene=items[h+3],photo=path.join(base,job.refs[0]),drafts=[]
 const {cover,buy,patch}=plan,actor=actorLayer(job,scene,base)
 const checkText=typeof buy?.check==='string'?buy.check.trim():''
 b.campaign.proof19={box:validRect(buy?.box)?buy.box:null,tone:plan.tone,patch,check:checkText}
 const seen=new Set()
 async function add(i,mode,row,plate){
  if(signal.aborted||!row||!offerAllowed(job,i,row,i===h+4)||seen.has(row.head))return
  const file='set-'+mode+'.png',dest=path.join(base,file)
  Object.assign(b.rows[i],{head:row.head,sub:row.sub,tag:''})
  const bytes=await renderLayer(photo,plate?path.join(base,plate):null,b,i,mode)
  if(signal.aborted||!bytes)return
  writeProof(dest,bytes)
  const report=check(dest,cfg,false)
  if(report.unknown||report.problems.length||!report.size)return
  const detail=mode==='answer'?checkText:''
  const copy=[row.head,row.sub,detail].filter(Boolean).join('／')
  if(copyConflicts(cfg,items.map((x,k)=>({copy:k===i?copy:x.copy||''}))).length)return
  seen.add(row.head)
  drafts.push({i,mode,head:row.head,sub:row.sub,detail,file,copy,report,plate,sha:fileHash(dest)})
 }
 await add(h,'room',cover,scene.scene)
 if(buy&&safeLine(checkText)&&!/(就合用|另选|就合适|无须|适合所有|一定|保证|赠品)/.test(checkText+buy.sub))await add(h+4,'answer',buy)
 if(actor&&actor.file===plan.actor?.file&&validRect(patch?.source)&&validRect(patch.target))await add(h+3,'label',actor,actor.file)
 return {drafts,tone:plan.tone,patch:patch||null,ref:fileHash(photo),baseline:items.map(it=>fileHash(path.join(base,it.file)))}
}

const metrics=['吸引','理解','信任','决策']
const checks=['identity','readable','evidence','useful','stronger']
const touch=['person','contact','grounded','result','distinct']
function points(p){
 return Array.isArray(p)&&p.length===4&&p.every(x=>Number.isInteger(x)&&x>=0&&x<=5)
}
const total=p=>p.reduce((a,b)=>a+b,0)
export function approved(d,v){
 const keys=d.mode==='label'?[...checks,...touch]:checks
 return !!(v&&typeof v.reason==='string'&&v.reason.trim()&&keys.every(k=>v[k]===true))
}
export function chooseSet(rows,prior,decisions){
 if(!points(prior)||!rows.length||new Set(rows.map(r=>r.key)).size!==rows.length)throw Error('整套对照不完整')
 let best
 for(const row of rows){
  const p=row.score
  if(!points(p)||typeof row.why!=='string'||!row.why.trim())throw Error('整套评分缺项')
  const dropped=metrics.filter((_,i)=>p[i]<prior[i])
  row.block=row.modes.some(m=>decisions[m]!==true)?'单图证据不足':
   row.coherent!==true?'风格或文案不连贯':row.noLoss!==true?'使用证据或商品保真下降':
   dropped.length?dropped.join('、')+'下降':total(p)<=total(prior)?'整套没有净提升':''
  if(!row.block&&(!best||total(p)>total(best.score)||total(p)===total(best.score)&&row.modes.length<best.modes.length))best=row
 }
 return best
}
function proposalGroups(drafts){
 const list=drafts.map(x=>[x])
 if(drafts.length>1)list.push(drafts)
 if(drafts.length===3)list.push(drafts.filter(x=>x.mode!=='label'))
 return list
}
function replaced(items,group){
 const options=new Map(group.map(d=>[d.i,d]))
 return items.map((it,k)=>options.has(k)?{...it,file:options.get(k).file,copy:options.get(k).copy}:it)
}
function unchanged(base,job,record){
 return job.items.length===6&&fileHash(path.join(base,job.refs[0]))===record.ref&&job.items.every((it,i)=>fileHash(path.join(base,it.file))===record.baseline[i])&&record.drafts.every(d=>fileHash(path.join(base,d.file))===d.sha)
}
export async function reviewSet({job,base,run,signal},record){
 const {drafts}=record,{cfg,items}=job,b=cfg.board
 if(signal.aborted)return
 if(!unchanged(base,job,record))throw Error('选片对照源已改变')
 const audit={standards,matched:identifyBaseline(record.ref),baseline:record.baseline,reference:record.ref,tone:record.tone,options:drafts.map(({report,...fields})=>fields),chosen:[],reason:'无可用新稿，保留已审整套'}
 if(!drafts.length){job.commerce=audit;return}
 const ask=async(files,prompt)=>parse((await run({cwd:base,files,signal,copy:true,prompt:guard+prompt})).answer)
 const src=path.join(base,job.refs[0]),old=await proofSheet(base,items,'set-before.png')
 const input=JSON.stringify({商品:cfg.name,用户资料:cfg.brief,原片事实:b.campaign.facts,未知:b.campaign.unknown,风险:b.campaign.visual.avoid})
 const sequence=drafts.map((d,n)=>'图'+(n+3)+'为'+d.mode+'，替换图2第'+(d.i+1)+'格').join('。')
 const inspection=await ask([src,old,...drafts.map(d=>path.join(base,d.file))],
 '只审图不生图。图1唯一原片，图2现有六格（横向每行两格）。'+sequence+'。对每张候选和同位现稿做独立逐项比较。identity 原标必须逐字同纹、五金与孔位形状数量比例一致，无白块、抠穿、锯齿、重影、残留旧标或悬浮；readable 无断词或遮挡，层级可读；evidence 原片能证实，场景和行为真实、局部框选准确，无虚构效果和承诺；useful 首图小图能快速认货理解生活好处，选购图能直接回答顾虑，场景能看到实际使用结果；stronger 明确优于现稿，平手为false。label另外必须逐项判断person 人物与手臂自然相连、contact 手指真实接触商品而非道具、grounded 可信受力承托、result 用途结果已发生、distinct 区别于第二格特写。放大看原标、图案接缝、手指位置和构图，无法确认填false。只返回JSON对象，键限实际候选，例 {"room":{"identity":true,"readable":true,"evidence":true,"useful":true,"stronger":true,"reason":"主要证据及不足，45字内"},"answer":{同上},"label":{同上并增加person、contact、grounded、result、distinct五个布尔值}}。'+input)
 if(signal.aborted)return
 const decisions=Object.fromEntries(drafts.map(d=>[d.mode,approved(d,inspection[d.mode])]))
 audit.inspection=inspection
 audit.passed=decisions
 // Score the actual joint proposal even when a single-file check has vetoed it.
 const sheets=[{key:'base',modes:[],path:old}],groups=proposalGroups(drafts)
 for(const group of groups){
  const key=group.map(d=>d.mode).join('-'),test=replaced(items,group)
  if(copyConflicts(cfg,test).length||signal.aborted)continue
  sheets.push({key,modes:group.map(d=>d.mode),path:await proofSheet(base,test,'set-compare-'+key+'.png')})
 }
 if(signal.aborted)return
 const rotation=parseInt(record.ref.slice(0,4),16)%sheets.length
 const order=sheets.slice(rotation).concat(sheets.slice(0,rotation))
 const {sets}=await ask([src,...order.map(s=>s.path)],
 '只做商业视觉盲评，不生图。第一张是商品原片，其后是'+order.length+'套完整六图，每套按两列三行阅读。顺序不代表新旧。不要根据排位和字数评分。完全相同的格子给相同评价。逐套按四项0到5整数评价：首图缩小后商品突出、生活氛围和点击利益；读懂好处的速度与文案节奏；原标结构可信和人物真实使用证据；是否直接解决关键购买顾虑并给出选择依据。缺实测绝不能靠承诺加分。coherent全套配色、字形层级与叙事连贯，noLoss无原标失真、互动结果退步或功能误导。必须比较全套，同一核心格未改的维度尽量同分。只回JSON {"sets":[{"score":[4,4,4,4],"coherent":true,"noLoss":true,"why":"针对差异给出具体依据，限40字"}]}，按图片顺序正好'+order.length+'项。'+input)
 if(signal.aborted)return
 if(!Array.isArray(sets)||sets.length!==sheets.length)throw Error('商业盲审缺少套图')
 const scores=order.map(({key,modes},k)=>({key,modes,score:sets[k]?.score,why:sets[k]?.why,coherent:sets[k]?.coherent,noLoss:sets[k]?.noLoss}))
 const incumbent=scores.find(x=>x.key==='base')
 const variants=scores.filter(x=>x.key!=='base')
 const winner=chooseSet(variants,incumbent.score,decisions)
 if(!unchanged(base,job,record))throw Error('候选图片在评分期间已改变')
 Object.assign(audit,{incumbent,variants,order:order.map(o=>o.key),chosen:winner?.modes||[],score:winner?.score||incumbent.score,
  reason:winner?.why||'保留原套。'+[...new Set(variants.map(v=>v.block))].join('、')})
 for(const d of drafts){
  const it=items[d.i],used=audit.chosen.includes(d.mode),verdict=inspection[d.mode]
  it.comparison={file:d.file,used,prior:it.file,reason:typeof verdict?.reason==='string'?verdict.reason:'未获得可用的商品证据'}
  if(!used)continue
  Object.assign(it,{...d.report,previous:it.file,file:d.file,copy:d.copy,layout:true,unknown:false,
   frame:{room:'生活首图 · 原片与环境分层',label:'人物动作 · 原片标识合成',answer:'选购问答 · 原片细节'}[d.mode],review:'相符 · '+verdict.reason})
  Object.assign(b.rows[d.i],{head:d.head,sub:d.sub,tag:'',condition:d.detail})
  if(d.mode==='label')it.protectedLayer={source:job.refs[0],actor:d.plate,patch:record.patch,verified:true}
 }
 job.commerce=audit
}

export function canReviewSet(job){
 const c=job?.cfg,v=c?.board?.campaign?.visual
 if(!job?.automatic||job.parent||job.redo!=null||job.commerce||v?.whole!==19||v.retail!==18||
  !c.checks?.[2]||c.board.wear||c.ratio!=='1:1'||c.language!=='简体中文'||job.items?.length!==6)return false
 const order=shots(c),h=order.findIndex(s=>!s.white)
 return h>=0&&h<=1&&order.length===6&&order.filter(s=>s.white).length===1&&
  [h,h+3,h+4].every(i=>!order[i].white&&!order[i].silent)&&!!job.items[h+3].scene&&
  job.items.every(it=>it.file&&it.inspection&&!it.unknown&&!it.problems?.length&&it.review?.startsWith('相符'))
}
export async function wholeSet(options){
 if(!canReviewSet(options.job)||options.signal.aborted)return
 const control=structuredClone(options.job)
 const plan=await planEvidence(options)
 if(options.signal.aborted)return
 const record=await prepareProofs(options,plan)
 if(!options.signal.aborted)await reviewSet(options,record)
 const {job}=options
 try{
  await compareCovers(options,control)
 }finally{
  if(job.commerce&&job.cfg.board.campaign.visual.calibrate===20){
   options.status?.('复核首图与整套评分的一致性')
   const {calibrate}=await import('./calibration.mjs')
   await calibrate(options,control)
  }
 }
}
async function compareCovers(options,control){
 const {job}=options
 try{
  if(!options.signal.aborted)await compareDay(options)
  if(!options.signal.aborted)await compareDay(options,'setting')
  if(!options.signal.aborted)await shelfCheck(options,control)
 }finally{
  const c=job.commerce
  if(c&&!c.shelf&&c.options.some(o=>o.mode==='room')){
   const h=c.options.find(o=>o.mode==='room').i
   job.items[h]=control.items[h]
   job.cfg.board.rows[h]=control.cfg.board.rows[h]
   c.shelfSkip='列表终验未完成，已恢复改版前首图'
  }
 }
 if(!options.signal.aborted&&job.commerce?.shelf){
  options.status?.('实景首图拍摄与原标复验')
  await comparePhoto(options,await shootHero(options),control)
 }
}
export function commerceNotes(c){
 if(!c)return ''
 const label=v=>v?.join(' / ')||'未评'
 return '\n\n## 整套商业复核\n\nV5.12 商业表现 · V5.17 真人互动 · V5.18 商品保真与自动复核\n\n吸引 / 理解 / 信任 / 决策，每项最高 5 分。原套 '+label(c.incumbent?.score)+'，选片 '+label(c.score)+'。'+c.reason+'\n'+
  (c.variants||[]).map(r=>'- '+r.key+' · '+label(r.score)+' · '+(r.block||r.why)).join('\n')+
  (c.day?'\n\n原底复评（独立同场） '+label(c.day.prior)+' → '+label(c.day.score)+' · '+(c.day.use?'采用':c.day.block)+' · '+c.day.why:'')+
  (c.setting?'\n\n环境分层复评（独立同场） '+label(c.setting.prior)+' → '+label(c.setting.score)+' · '+(c.setting.use?'采用':c.setting.block)+' · '+c.setting.why:'')+
  (c.shelf?'\n\n列表终验 · '+c.shelf.chosen+' · '+c.shelf.reason:'')+(c.shelfSkip||'')+
  (c.photo?'\n\n实景复验 · '+(c.photo.use?'采用':'保留前稿')+' · '+c.photo.reason:'')+
  (c.calibration?'\n\n双向盲评终选 · '+c.calibration.reason+'。最终替换图位 '+(c.calibration.accepted?.map(i=>i+1).join('、')||'无'):'')
}

export async function compareDay({job,base,signal,run,check=checkFile},mode='day'){
 const audit=job.commerce
 if(signal.aborted||!audit?.incumbent||audit.chosen.includes('room')||audit[mode])return
 const scene=mode==='setting'
 if(scene&&(audit.day?.use||audit.day?.inspection?.identity!==true))return
 let d=audit.options.find(k=>k.mode==='room')
 if(!d)return
 const {cfg,items}=job,it=items[d.i],b=structuredClone(cfg.board)
 if(scene){
  const [head,sub]=it.copy.split('／')
  if(!safeLine(head,3)||!safeLine(sub))return
  d={...d,head,sub,copy:it.copy}
 }
 const photo=path.join(base,job.refs[0])
 if(fileHash(photo)!==audit.reference||fileHash(path.join(base,it.file))!==audit.baseline[d.i])throw Error('原片或首图已改变')
 const prev=await proofSheet(base,items,'set-control.png')
 b.campaign.proof19={tone:audit.tone}
 Object.assign(b.rows[d.i],{head:d.head,sub:d.sub,tag:''})
 const bytes=await renderLayer(photo,path.join(base,d.plate),b,d.i,mode)
 if(!bytes||signal.aborted)return
 const file='set-'+mode+'.png',dest=path.join(base,file)
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size)return
 const variant=await proofSheet(base,replaced(items,[{...d,file}]),scene?'set-setting-proof.png':'set-daylight.png')
 const swap=(parseInt(audit.reference.slice(-2),16)+(scene?1:0))%2
 const {answer}=await run({cwd:base,copy:true,files:[photo,...(swap?[variant,prev]:[prev,variant]),dest],signal,
  prompt:guard+'只审实际图片，不生图。图1原片，图2、图3是同一套仅首张营销图不同的完整六图，按行两列。先独立给图2和图3四项0到5整数分，按首图点击吸引、卖点理解、商品和互动可信、购买决策排序。相同部分应同分，首图误导、承诺或改变全套风格时才应改变后两项。图4为其中一个首图大图，核对原片及另一版本。identity 商品原标、部件、比例、边缘和明暗真实；readable 160像素下品名和实物清楚，层级排版自然；evidence 文字有依据，不能靠虚构功能、适配和道具；useful 利益具体；stronger 图4比另一个首图更吸引点击；coherent 图4与整套协调；noLoss 图4没有降低商品和使用证据。无明确证据填false。只返回JSON {"scores":[[3,4,4,4],[4,4,4,4]],"identity":true,"readable":true,"evidence":true,"useful":true,"stronger":true,"coherent":true,"noLoss":true,"reason":"两稿差异和图4原片依据，50字以内"}。'+JSON.stringify({商品:cfg.name,事实:b.campaign.facts,未知:b.campaign.unknown})})
 if(signal.aborted)return
 const v=parse(answer),scores=v.scores
 if(!Array.isArray(scores)||scores.length!==2)throw Error('原底复评不完整')
 const prior=scores[swap],row={key:mode,modes:[mode],score:scores[1-swap],coherent:v.coherent,noLoss:v.noLoss,why:v.reason}
 const use=!!chooseSet([row],prior,{[mode]:approved(d,v)})
 audit[mode]={...row,prior,use,file,sha:fileHash(dest),swap,inspection:v}
 if(!use)return
 Object.assign(it,{...report,previous:it.file,file,copy:d.copy,layout:true,unknown:false,frame:scene?'生活首图 · 真实环境与原片分层':'生活首图 · 原底自然过渡',review:'相符 · '+v.reason,comparison:{file,used:true,reason:v.reason}})
 Object.assign(cfg.board.rows[d.i],{head:d.head,sub:d.sub,tag:''})
}

export function shelfDecision(rows,maxRank=rows.length){
 const start=rows.find(v=>v.key==='control')
 if(!start||!points(start.score)||rows.some(r=>!points(r.score)||!Number.isInteger(r.rank)||r.rank<1||r.rank>maxRank||!r.why?.trim()))throw Error('列表终验缺项')
 const usable=rows.filter(v=>v!==start&&v.rank<=start.rank&&v.identity===true&&v.evidence===true&&v.clear===true)
 if(!usable.length)return start
 const best=chooseSet(usable.map(v=>({...v,modes:[v.key]})),start.score,{current:true,sweep:true,photo:true})
 return best||start
}
export async function shelfCheck({job,base,signal,run,check=checkFile},control){
 const c=job.commerce,room=c?.options.find(v=>v.mode==='room')
 if(!room||signal.aborted||!c.incumbent)return
 const {items,cfg}=job,h=room.i,ref=path.join(base,job.refs[0])
 const curr=items[h],origin=control.items[h]
 if(c.baseline[h]!==fileHash(path.join(base,origin.file))||fileHash(ref)!==c.reference)throw Error('对照首图或参考原片已改变')
 const next=structuredClone(cfg.board)
 next.campaign.proof19={tone:c.tone}
 const bytes=await renderLayer(ref,path.join(base,room.plate),next,h,'sweep')
 if(signal.aborted)return
 const file='set-sweep.png',dest=path.join(base,file)
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 const candidates=[{key:'control',it:origin}]
 if(curr.file!==origin.file)candidates.push({key:'current',it:curr})
 if(!report.unknown&&report.size&&!report.problems.length)candidates.push({key:'sweep',it:{...curr,file}})
 if(candidates.length===1)return
 const offset=parseInt(c.reference.slice(4,8),16)%candidates.length
 const order=candidates.slice(offset).concat(candidates.slice(0,offset))
 const engine=sharp(),files=[ref],layers=[]
 for(const [index,m] of order.entries()){
  const img=await engine(path.join(base,m.it.file)).resize(160,160,{fit:'contain',background:'white'}).png().toBuffer()
  layers.push({input:img,left:6+172*index,top:6})
  files.push(await proofSheet(base,items.map((v,i)=>i===h?m.it:v),'set-list-'+m.key+'.png'))
 }
 const strip=path.join(base,'set-thumbs.png')
 writeProof(strip,await engine({create:{width:172*layers.length,height:172,channels:3,background:'#dddddd'}}).composite(layers).png().toBuffer())
 files.splice(1,0,strip)
 if(candidates.some(q=>q.key==='sweep'))files.push(dest)
 const {answer}=await run({cwd:base,signal,copy:true,files,prompt:guard+'只盲评实际图片，不生图。图1唯一实物，图2是'+order.length+'个160像素商品列表首图，图3起按图2从左到右顺序分别为完整六图。'+(files.length===3+order.length?'最后一张附加图是一个首图大样，仅用于核对标志、孔洞、穿透、悬浮或白边问题，不另评分。':'')+
 '先按图2一眼识别、生活场景和买家好处，给每个首图点击意愿名次rank，最佳1，可并列。再看每套实际效果，分别按首图吸引、卖点理解、信任、购买决策四项0至5整数评分。其余图片相同时不要无故改变其分数。identity结构、标识和颜色相符，无穿帮及虚假投影；evidence用语有图证；clear 160像素看得清；coherent全套风格文案统一；noLoss商品和动作证据没有损失。质感加分不能覆盖白边、原标失真或承诺。只回JSON {"rows":[{"rank":1,"score":[4,4,4,4],"identity":true,"evidence":true,"clear":true,"coherent":true,"noLoss":true,"why":"具体依据与不足，限40字"}]}，务必按图2从左到右共'+order.length+'项。'+JSON.stringify({品名:cfg.name,实物:next.campaign.facts,风险:next.campaign.visual.avoid})})
 if(signal.aborted)return
 const raw=parse(answer).rows
 if(raw?.length!==order.length||!Array.isArray(raw))throw Error('列表终验数量不符')
 const rows=raw.map((v,i)=>({...v,key:order[i].key,file:order[i].it.file}))
 const winner=shelfDecision(rows)
 c.shelf={rows,chosen:winner.key,reason:winner.why,prior:curr.file,sha:fileHash(dest)}
 if(winner.key==='control'){
  items[h]={...origin,comparison:{file:curr.file,used:false,reason:'列表与整套终验保留原稿。'+winner.why}}
  cfg.board.rows[h]=control.cfg.board.rows[h]
 }else if(winner.key==='sweep'){
  Object.assign(curr,{...report,previous:curr.file,file,layout:true,unknown:false,frame:'生活首图 · 环境色与柔光',review:'相符 · '+winner.why,comparison:{file,used:true,reason:winner.why}})
 }
}

export function shootBrief(cfg){
 const b=cfg.board,c=b.campaign
 return guard+'只调用内置 image_gen 一次，以附件为唯一商品原片，制作一张独立1:1写实摄影电商中文首图。只要一张成品。重点做高端生活方式静物摄影，有自然空间、真实承托与柔和接触阴影。绝不能用白底抠图叠渐变冒充实景。相机角度与商品原片一致，锁住本体比例、原标文字图案、五金和孔洞位置、纹理、颜色和全部部件。不可改款、加配件、开盖、拆装、改动数量或虚构内部结构。画面不用人和手，不编造效果。保留商品完整轮廓，宽或高占画幅约78%，留足呼吸。选择买家生活里这件商品真实发挥作用的地点，用一两件低调小道具在远景或边缘点明用途，不能暗示随赠。室内自然斜光和细微反射，商品有重量感。深色商品用明亮浅灰环境或暖木，白色商品用有层次的低饱和雾绿、浅蓝灰或浅木，亮部不溢出。不要拼贴、插图、边框、徽章、价格、参数列表。只排两行简体中文，放在真正干净的留白区，离边至少7%，上方或左侧，大标题粗黑体用深色与一个暖色关键词区分层次，四至八字，核心差异加通用品名。小副句五至十三字，像顾客说话，明确一个真正有用的小好处，点明生活动作或麻烦如何解决。短而有节奏，避免照抄已有句子，避免“看得清、显眼、摆一摆、腾地方”等空泛理由，不写图中没有依据的容量尺寸和性能。'+JSON.stringify({品名:cfg.name,事实:c.facts,资料:cfg.brief,风险:c.visual.avoid,场景:c.context,顾虑:b.sales?.doubt,未知:c.unknown,禁重复:b.rows.slice(1).map(r=>r.head)})
}
export async function shootHero({job,base,run,signal,check=checkFile}){
 if(signal.aborted||!job.commerce?.shelf||job.commerce.photo)return
 const src=path.join(base,job.refs[0]),file='set-photo.png',dest=path.join(base,file)
 if(!fs.existsSync(dest)){
  const {image}=await run({cwd:base,signal,files:[src],prompt:shootBrief(job.cfg)})
  if(signal.aborted)return
  fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 }
 const report=check(dest,job.cfg,false)
 return {file,report,sha:fileHash(dest)}
}

export function photoDecision(job,h,result,keys){
 const {rows,head,sub,checks:v}=result
 if(!Array.isArray(rows)||rows.length!==keys.length||!v?.reason?.trim())throw Error('实景对照记录不完整')
 const list=keys.map((key,i)=>({...rows[i],key}))
 const photo=list.find(r=>r.key==='photo')
 const allowed=offerAllowed(job,h,{head,sub},false)&&approved({mode:'photo'},v)&&
  ['mark','shape','hardware','shadow','quantity','legible'].every(k=>v[k]===true)
 const rivals=list.filter(z=>z!==photo)
 const wins=rivals.map(base=>shelfDecision([{...base,key:'control'},photo],keys.length).key==='photo')
 return {file:'set-photo.png',use:allowed&&wins.every(Boolean),rows:list,head,sub,checks:v,
  reason:!allowed?'原片或文字复核未通过。'+v.reason:!wins.every(Boolean)?'列表或整套优势不足。'+photo.why:v.reason}
}
export async function comparePhoto({job,base,signal,run},record,control){
 if(!record||signal.aborted||job.commerce.photo)return
 const {cfg,items}=job,c=job.commerce,h=shots(cfg).findIndex(x=>!x.white),it=items[h],ref=path.join(base,job.refs[0])
 const {file,report,sha}=record,dest=path.join(base,file)
 if(fileHash(dest)!==sha||fileHash(ref)!==c.reference)throw Error('实景候选或原片已改变')
 if(!report.size||report.unknown||report.problems.length){c.photo={file,use:false,reason:'规格未通过'};return}
 const group=[{key:'kept',it},{key:'photo',it:{...it,file}}]
 if(it.file!==control.items[h].file)group.push({key:'original',it:control.items[h]})
 const turn=parseInt(c.reference.slice(8,12),16)%group.length,order=group.slice(turn).concat(group.slice(0,turn))
 const files=[ref],engine=sharp(),layers=[]
 for(const [i,m] of order.entries()){
  const input=await engine(path.join(base,m.it.file)).resize(160,160,{fit:'contain',background:'white'}).png().toBuffer()
  layers.push({input,left:i*172+6,top:6})
  files.push(await proofSheet(base,items.map((v,k)=>k===h?m.it:v),'set-real-'+m.key+'.png'))
 }
 const strip=path.join(base,'set-real-thumbs.png')
 writeProof(strip,await engine({create:{width:order.length*172,height:172,channels:3,background:'#ddd'}}).composite(layers).png().toBuffer())
 files.splice(1,0,strip);files.push(dest)
 const {answer}=await run({cwd:base,copy:true,files,signal,prompt:guard+'只做实物核验和视觉盲评，不生图。图1为唯一商品原片，图2是'+order.length+'张列表小图，图3起按小图从左至右为对应完整六图。最后一个附件是其中一张首图的大图，不单独排名。①先看图2分别给点击意愿名次rank，1最佳，比较真实氛围、商品突出、具体好处和能否吸引点击。②逐套按吸引、理解、信任、购买决策给0至5整数，比较有无更强利益表达，其他五格相同不得无故扣分。coherent全套色彩、节奏与文案一致，noLoss没有牺牲实物或动作证据。③仅对最后的首图大图放大和原片逐处比对。原标需逐字、图案同形同位置，小字不清不能确认就不通过。mark 原标和纹路，shape 外形、颜色、材质外观及比例，hardware 全部拉片、孔位、连接件和五金，shadow 接触阴影与支撑，quantity 数量、构成及道具无误导，legible 字形准确、无乱码，identity 所有外观相符，readable 层级清楚，evidence 文案均有可见依据，useful 购买利益明确，stronger 优于其他首图。未涉及的部件不应新增，有疑点的项填false。head和sub逐字抄录该首图实际两行，不代改广告语。只返回JSON {"rows":[{"rank":1,"score":[4,4,4,4],"identity":true,"evidence":true,"clear":true,"coherent":true,"noLoss":true,"why":"该套的具体优势或短板"}],"checks":{"mark":true,"shape":true,"hardware":true,"shadow":true,"quantity":true,"legible":true,"identity":true,"readable":true,"evidence":true,"useful":true,"stronger":true,"reason":"40字内，记录原标与结构对照依据"},"head":"大图标题","sub":"大图副句"}。rows按图2从左到右恰好'+order.length+'项。'+JSON.stringify({商品:cfg.name,事实:cfg.board.campaign.facts,限制:cfg.board.campaign.unknown,易错:cfg.board.campaign.visual.avoid})})
 if(signal.aborted)return
 const verdict=photoDecision(job,h,parse(answer),order.map(x=>x.key))
 c.photo={...verdict,sha,prior:it.file}
 if(!verdict.use)return
 Object.assign(it,{...report,previous:it.file,file,copy:verdict.head+'／'+verdict.sub,layout:false,unknown:false,
  frame:'实景首图 · 生成示意，已对照实物',review:'相符 · '+verdict.reason,comparison:{file,used:true,reason:verdict.reason}})
 Object.assign(cfg.board.rows[h],{head:verdict.head,sub:verdict.sub,tag:''})
}
