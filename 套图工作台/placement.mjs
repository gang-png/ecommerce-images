// Rebuild a lost commercial setting from the unmodified source. This step
// never promotes an illustration, a separate crop or an empty room to live use.
import path from 'node:path'
import fs from 'node:fs'
import {shots} from './public/model.mjs'
import {checkFile} from './codex.mjs'
import {proofSheet} from './whole-set.mjs'
import {renderLayer} from './scene.mjs'
import {finalView} from './assurance.mjs'
import {digest,rateDelivery} from './direction.mjs'
import {buyerTrial,candidateIssue,eligible22} from './buyer.mjs'
import {ask,verify,assess,checkFeed,closeReview,compareSet,releasePhoto,checkEvidence,safeCrop} from './photo-audit.mjs'

const first=j=>shots(j.cfg).findIndex(t=>!t.white)
const marketing=j=>j.cfg.board.campaign.visual
const clean=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[<>\r\n]/.test(s)
const openShot=t=>/^(?:safe20|facts20|resolve20|name-|noun-)/.test(t.file)
export function lastClose(j){
 for(const t of [j.studio28,j.rebuild27,j.editorial26,j.claims25,j.confirm25,j.retail25,j.outline24,j.place24,j.habit23,j.positive23,j.choice23]){
  if(t?.used)return t.after
  if(t?.close)return t.close
 }
}
export function needsSetting(j,close){
 const h=first(j),c=j.card21
 if(!checkEvidence(j,close)||!Number.isFinite(c.total)||c.hold)return []
 // Any credible contact is protected even if the two reviewers disagree.
 const canStage=c.action===0&&!close.touch&&!close.result
 const cover=openShot(j.items[h])||c.points[0]<4||close.rows[h].risk>0
 return [...(cover?[0]:[]),...(canStage?[3]:[])]
}
export function placementMode(v,idea){
 return v.view==='separate'||v.support==='none'||idea.grounded!==true||
  idea.opaque!==true||idea.continuous!==true?'spread24':'place24'
}
export function detailBox(row,slot){
 return slot===3&&row.detail===true&&safeCrop(row.box)?row.box:null
}
function proposal(j,row,slot){
 if(!clean(row?.head,8)||!clean(row.sub,14)||!clean(row.basis,110)||
    /实测|实拍效果|实证|保证|承重|百分百|绝对|畅销|零风险|已装|已放|亲测/.test(row.head+row.sub))return null
 const i=first(j)+slot
 if(candidateIssue(j,i,row,slot))return null
 return {head:row.head,sub:row.sub,basis:row.basis,box:detailBox(row,slot)}
}

async function direct(opts,sheet,plate,slots){
 const {job:j,base}=opts,b=j.cfg.board,v=marketing(j)
 return ask(opts,[path.join(base,j.refs[0]),sheet,plate],
 '第一张唯一实物原片，第二张现有整套（两列三行，白底在'+(first(j)?'首':'末')+'格），第三张实拍风格空景。请为退回原片的图位找回生活感。空景中出现本品、陌生商标、人物、道具像赠品或场合明显不符，usable填false。仅当原片不变角度能自然放在此承托面、无悬浮时grounded为真。透明或玻璃主体opaque为假，分散部件、镂空细框、网架或独立悬挂让continuous为假。给原片写两行有用的短广告文案，避免重复现有另外各格，不写已经发生的动作、效果、尺寸、容量、兼容、未知内部或画外产品。首图head含「'+v.noun+'」，副句把形态带来的方便讲清楚。第四格以与当前生活场景吻合的具体时刻或选择习惯切入，指出为什么此刻值得选，直接写一个从原图能判断的差异。避免看图说明、空泛赞美、无关穿搭、画面外道具和不必要的劝退。第四格只能用静物画面自证，写成买家会问的一个具体短问题或偏好，紧跟可见差异。标题和副句都不能描述正在发生的动作、未出现的人、画外道具或未展示的效果，连“付款时”“好借力”“易拿取”“托扶”“少挡视线”也不能写。可借助结构相对位置、形态对比、开口朝向说明选择理由，例如“偏爱带孔拉片？”搭配“拉片末端留有圆孔”，不能照抄。文案与局部要回答另一个具体问题，少写“偏爱简约”“素色好搭”“细看有层次”。只有当画外效果无法证明、实物确实没有更有用的信息时才谈配色。若首图已经包含完整实物与类似实景，且放大一处实际操作结构更能讲清第四格选择理由，在story填detail为true；只展示大块颜色或空白时填false。选择一处对应实物细节的原片千分坐标box（左上右下，面积占全图4%到24%），必要时可独立放大。只返回JSON {"usable":true,"grounded":true,"opaque":true,"continuous":true,"why":"具体承托与场合依据","cover":{"head":"3至8字","sub":"6至14字","basis":"原片依据"},"story":{"detail":false,"head":"3至8字","sub":"6至14字","basis":"可看见的选购理由","box":[140,200,560,520]}}。'+JSON.stringify({需要的营销位:slots.map(x=>x+1),环境:v.backup,特征:b.campaign.facts,存疑:b.campaign.unknown,限制:j.cfg.brief}))
}
async function make(opts,plate,slot,row,mode,detail=false,outline=false){
 const {job,base,signal,check=checkFile}=opts,board=structuredClone(job.cfg.board)
 const i=first(job)+slot,file=(outline?'outline24-':'place24-')+slot+'-'+(detail?'detail':mode==='place24'?'photo':'spread')+'.png'
 const dest=path.join(base,file)
 board.placeSlot=slot
 board.outline25=outline
 board.rows[i]={...board.rows[i],...row,condition:'',tag:''}
 const bytes=await renderLayer(path.join(base,job.refs[0]),plate,board,i,mode)
 signal.throwIfAborted()
 fs.writeFileSync(dest,bytes,{flag:'wx'})
 const report=check(dest,job.cfg,false)
 if(!report.size||report.unknown||report.problems.length)throw Error('入景图片尺寸或格式不符')
 return {i,slot,file,detail:!!row.box&&mode==='spread24',sha:digest(dest),report,copy:row.head+'／'+row.sub,mode}
}

export function safeSetting(q,d){
 return q?.slot===d.i+1&&clean(q.why,220)&&
  ['same','supported','readable','useful','improves','honest'].every(k=>q[k]===true)
}
export function needsPanel(row,draft){
 // A failed cut-out may only move to an explicitly separate source panel.
 // No retries to bypass a veto on the underlying claim or purchase reason.
 return draft.mode==='place24'&&row?.slot===draft.i+1&&row.supported===false&&
  row.honest===true&&row.readable===true&&row.useful===true
}
async function compare(opts,sheet,drafts){
 const {job,base}=opts
 const q=await ask(opts,[path.join(base,job.refs[0]),sheet,...drafts.map(t=>path.join(base,t.file))],
 '图1商品原片，图2上轮全部六图。图3起按资料顺序，是把原片置入生活环境或分区说明的候选。和相应图位逐一看。same原标、纹样、开口、五金、轮廓、颜色、数量和几何一致，细节特写允许裁切。supported实景接触阴影可信、没有白边或悬浮断层，分区展示则应清楚区隔、取景不误导。readable标题副句不遮物、没有错漏且与指定文案一致。useful能从画面看懂实际便利、挑选理由。honest没有暗示实测结果、真人动作、画外赠品、大小合适或未知结构。improves比图2同位置更能看懂买点、生活场景更有代入感或构图更丰富，纯换色不算。按顺序各一条，只返回JSON {"rows":[{"slot":1,"same":true,"supported":true,"readable":true,"useful":true,"honest":true,"improves":true,"why":"具体得失"}]}。slot用资料中的图位。'+
 JSON.stringify(drafts.map(d=>({图位:d.i+1,文案:d.copy}))))
 if(q.rows?.length!==drafts.length||!Array.isArray(q.rows))throw Error('图位复核数量不符')
 return q.rows
}

function exactFiles(review,j,chosen){
 const expected=j.card21.hashes.slice()
 for(const d of chosen)expected[d.i+1]=d.sha
 return review?.hashes?.length===7&&expected.every((v,i)=>review.hashes[i]===v)
}
export function exactReview(review,j,chosen){
 return exactFiles(review,j,chosen)&&review.rows?.length===6&&review.rows.every(r=>r.state==='相符'&&clean(r.reason,480))
}
export function placeVerdict(j,trial,before,after,chosen){
 if(!checkEvidence(j,before)||!checkEvidence(trial,after)||!releasePhoto(j.card21,trial.card21,false)||
    !chosen.length||!after.rows.every((t,i)=>t.risk<=before.rows[i].risk)||
    chosen.some(d=>after.rows[d.i].risk||after.hashes[d.i+1]!==d.sha))return false
 if(chosen.some(d=>d.slot===3)){
  if(j.card21.action!==0||trial.card21.action!==0||before.touch||before.result||after.touch||after.result)return false
 }else if(before.touch&&!after.touch||before.result&&!after.result||before.single&&!after.single)return false
 return true
}

export function comparisonName24(round){
 return (round.outline?'outline24-after-':'place24-after-')+round.slots.join('')+(round.detail?'-detail':'')+'.png'
}
async function evaluate(opts,p,plan,sheet,chosen,round){
 const {job,base,signal}=opts
 const trial=buyerTrial(job,plan,chosen)
 for(const d of chosen){
  const t=trial.items[d.i]
  t.layout=true
  t.frame=d.mode==='source24'?'原片局部结构':d.mode==='spread24'?'生活环境与原片分区':'生活环境与原片合成'
  if(d.slot===3)t.live={use:false,file:d.file,reason:'原片静态场景，不计真人使用'}
 }
 round.review=await finalView({...opts,job:trial},trial.items,true)
 verify(job,base,p.drafts)
 if(!exactReview(round.review,job,chosen)){
  if(!exactFiles(round.review,job,chosen))
   throw Error('候选图摘要与终审文件不匹配')
  return '六图终审未确认全部实物与表述相符'
 }
 round.vote=await assess(opts,plan,chosen,sheet,comparisonName24(round))
 if(!compareSet(round.vote))return '四项商业表现未提高，或场景光线、构图丰富度下降'
 for(const d of chosen){
  const t=trial.items[d.i],reason=round.review.rows[d.i].reason
  t.final20={state:'相符',sha:d.sha,prior:t.review,reason,replaced:true}
  t.review='相符 · '+reason
 }
 delete trial.card21
 await rateDelivery({...opts,job:trial})
 verify(trial,base)
 round.card=trial.card21
 if(!releasePhoto(p.prior,round.card,false))return '七项商业加权分或使用等级下降'
 round.close=await closeReview(opts,trial)
 signal.throwIfAborted()
 verify(job,base,p.drafts);verify(trial,base)
 if(!placeVerdict(job,trial,p.close,round.close,chosen))return '大图复核新增疑点、入选位仍存疑或使用证据有分歧'
 // All checks completed on a copy. Keep the original items array for the server.
 job.items.splice(0,job.items.length,...trial.items)
 job.cfg.board.rows=trial.cfg.board.rows
 job.card21=trial.card21
 Object.assign(p,{used:true,after:round.close,slots:round.slots,mode:chosen[0].mode})
 return chosen.some(d=>d.slot===3)?'静态场景补回生活线索与购买依据，已通过整套与大图复核':'原片首图通过列表换序、整套商业与大图复核'
}

// A rejected image cannot re-enter a smaller group on a second vote.
export function retryable(d,rounds){
 return rounds.every(r=>{
  if(!r.slots.includes(d.slot))return true
  const t=r.review
  if(t?.hashes?.[d.i+1]!==d.sha||t.rows?.[d.i]?.state!=='相符')return false
  if(r.vote&&r.vote.after.trueProduct!==true)return false
  if(r.close&&(r.close.hashes?.[d.i+1]!==d.sha||r.close.rows?.[d.i]?.risk!==0))return false
  return true
 })
}
async function initialSet(opts){
 const {job:j,base,signal,status}=opts
 verify(j,base)
 const close=lastClose(j)??await closeReview(opts,j)
 if(!checkEvidence(j,close))throw Error('现有六图与大图复核不一致')
 const wants=needsSetting(j,close)
 const p=j.place24={used:false,slots:[],wants,prior:j.card21,close,drafts:[],rows:[],rounds:[],skips:[],reason:'保留原稿，尚未通过全部检查'}
 if(!wants.length){p.reason='保留已有首图和使用证据，无需静态替代';return}
 const plate=path.join(base,'stage21-plate.png')
 if(!fs.existsSync(plate)){p.reason='缺少本次空场景，保留原稿';return}
 p.plate=digest(plate)
 const sheet=await proofSheet(base,j.items,'place24-before.png')
 const idea=p.idea=await direct(opts,sheet,plate,wants)
 if(idea.usable!==true||!clean(idea.why,220)){p.reason='空场景与实物用途或配景不符';return}
 const mode=p.mode=placementMode(marketing(j),idea)
 const plan={pages:Array(5).fill(null)}
 for(const slot of wants){
  signal.throwIfAborted()
  const row=proposal(j,slot===0?idea.cover:idea.story,slot)
  if(!row||plan.pages[0]?.head===row.head){
   p.skips.push('营销图'+(slot+1)+'文案不符或重复');continue
  }
  plan.pages[slot]=row
  try{
   const detail=!!row.box
   const draft=await make(opts,plate,slot,row,detail?'spread24':mode)
   p.drafts.push(draft)
  }catch(e){signal.throwIfAborted();p.skips.push(String(e.message).slice(0,110))}
 }
 if(!p.drafts.length){p.reason=p.skips.join('。')||'无可用原片方案';return}
 if(p.plate!==digest(plate))throw Error('空场景已变化')
 verify(j,base,p.drafts)
 status?.('核对原标、承托、光影与购买依据')
 p.rows=await compare(opts,sheet,p.drafts)
 const retry=p.drafts.filter((d,k)=>needsPanel(p.rows[k],d))
 if(retry.length){
  status?.('接触面或边缘存疑，改用原片与场景分区复验')
  const panels=[]
  for(const {slot} of retry){
   try{panels.push(await make(opts,plate,slot,plan.pages[slot],'spread24'))}
   catch(e){signal.throwIfAborted();p.skips.push(String(e.message).slice(0,110))}
  }
  if(panels.length){
   if(p.plate!==digest(plate))throw Error('空场景已变化')
   verify(j,base,panels)
   p.rows.push(...await compare(opts,sheet,panels))
   p.drafts.push(...panels)
  }
 }
 let pool=p.drafts.filter((d,k)=>safeSetting(p.rows[k],d)).sort((a,b)=>a.slot-b.slot)
 const hero=pool.find(d=>!d.slot)
 if(hero){
  p.list=await checkFeed(opts,hero,'place24')
  if(!p.list.pass)pool=pool.filter(d=>d!==hero)
 }
 if(!pool.length){p.reason='单图核对或列表换序未通过，保留原稿';return}
 status?.('核对静态场景、整套商业表现与实物大图')
 // If combining the two images repeats a composition, try each on its own.
 const groups=pool.length===1?[pool]:[pool,[pool[1]],[pool[0]]]
 for(const chosen of groups){
  signal.throwIfAborted()
  if(!chosen.every(d=>retryable(d,p.rounds)))continue
  verify(j,base,p.drafts)
  const round={slots:chosen.map(d=>d.slot)}
  p.rounds.push(round)
  round.reason=await evaluate(opts,p,plan,sheet,chosen,round)
  p.reason=round.reason
  if(p.used)break
 }
}

export function canRecover(p,index){
 if(!p||p.used||!p.wants.includes(3)||!p.plate||p.idea?.usable!==true||
    !clean(p.idea.why,220)||p.drafts.some(d=>d.slot===3&&d.detail))return false
 // The alternate crop cannot fix a separate rejected cell.
 return !p.rounds.some(r=>r.review?.rows.some((v,i)=>i!==index&&v.state!=='相符'&&
   r.review.hashes[i+1]===p.prior.hashes[i+1]))
}
async function recoverDetail(opts,p){
 const {job,base,signal,status}=opts,i=first(job)+3
 const plate=path.join(base,'stage21-plate.png'),sheet=path.join(base,'place24-before.png')
 status?.('以原片局部复核一个新的购买依据')
 const faults=p.rounds.flatMap(t=>[t.reason,t.review?.rows?.[i]?.reason,t.vote?.after?.why,t.card?.why,t.close?.rows?.[i]?.reason]).filter(Boolean)
 const q=p.alternative=await ask(opts,[path.join(base,job.refs[0]),sheet,plate],
  '图一是原片，图二是现稿，图三是气氛背景。之前的场景或文案未通过，见附后原因。只考虑营销第四张。换成全新局部画面，以清楚可见的一处结构回答一个买前选择问题。仅截取原片一处细节，与生活环境分区。上句只写静态选购疑问或明确的偏好，下句用画面上的相对位置、形状或朝向给出直观答案。两句都不能包含画面中没有发生的操作时刻、人物、物品、拿取动作或体验效果。两个短句连起来像在回答一个具体问题。比如问前袋如何辨认，答拉片位于正面横缝处。不要照抄例子。不要重复现有特写和已有标题，不暗示动作已经发生、携带效果、收纳数量、材料性质、开合、适配、穿搭结果或视线遮挡。无法提供新证据则detail为false。只回复JSON {"detail":true,"head":"3至8字","sub":"6至14字","basis":"看得见的依据和购买理由","box":[210,220,480,530]}，box按原片内容的左上右下千分坐标，仅框住结构，面积为全图的4%至24%。'+
  JSON.stringify({原先提案:p.idea.story,否决:p.reason,单图:p.rows.map(r=>r.why),复审:faults,限制:job.cfg.brief,未知:job.cfg.board.campaign.unknown}))
 const row=proposal(job,q,3)
 if(!row?.box||p.drafts.some(d=>d.copy===row.head+'／'+row.sub)){
  p.skips.push('没有明确的新局部依据');return
 }
 signal.throwIfAborted()
 if(p.plate!==digest(plate))throw Error('空场景已变化')
 verify(job,base,p.drafts)
 const draft=await make(opts,plate,3,row,'spread24',true)
 if(p.drafts.some(d=>d.sha===draft.sha))return
 const [check]=await compare(opts,sheet,[draft])
 p.drafts.push(draft);p.rows.push(check)
 if(!safeSetting(check,draft)){p.skips.push('新局部的单图复核未通过');return}
 verify(job,base,p.drafts)
 const plan={pages:[null,null,null,row,null]}
 const round={slots:[3],detail:true}
 p.rounds.push(round)
 round.reason=await evaluate(opts,p,plan,sheet,[draft],round)
 p.reason=p.used?'改用另一个可核对的原片局部，静态分栏通过整套复核':round.reason
}

export async function placeSet(opts){
 const {job}=opts
 if(!eligible22(job)||marketing(job).photo!==23||marketing(job).place!==24||job.place24)return
 opts.signal?.throwIfAborted()
 await initialSet(opts)
 const i=first(job)+3
 const p=job.place24
 if(openShot(job.items[i])&&canRecover(p,i))await recoverDetail(opts,p)
 if(!p?.used&&p?.close.rows.slice(i-3,i-1).some(r=>r.risk===2)){
  if(p.close.rows[i-3].risk===2)await restoreOutline24(opts,p.close)
  else await restoreMarks24(opts,p.close)
  const repair=job.outline24||job.marks24
  if(repair){
   p.drafts.push(...repair.drafts)
   p.rows.push(...repair.rows)
   p.rounds.push(...repair.rounds)
   p.reason=repair.reason
   if(repair.list)p.list=repair.list
   if(repair.used)Object.assign(p,{used:true,after:repair.after,mode:repair.mode,slots:repair.slots})
  }
 }
}

// Report losses against the latest comparable delivery. Never reuse a file
// or infer a sale from two scores obtained in separate review sessions.
export function commercialDelta24(job,prior){
 const current=job.card21,old=prior?.card21
 if(!prior?.cfg||prior.id===job.id||!(prior.when<job.when)||prior.state!=='done'||
    !eligible22(job)||!eligible22(prior)||marketing(job).place!==24||
    !current.hashes[0]||old.hashes[0]!==current.hashes[0]||
    [current,old].some(c=>c.hold||!Number.isFinite(c.total)||c.points?.length!==7||!c.points.every(x=>Number.isInteger(x)&&x>=0&&x<=5)||![0,1,2].includes(c.action))||
    !['name','brief','platform','language','ratio','style'].every(k=>job.cfg[k]===prior.cfg[k]))return null
 const losses=['首图吸引','需求匹配','卖点理解','生活场景','排版层次','使用信任','购买决策']
  .flatMap((name,i)=>current.points[i]<old.points[i]?[name+' '+old.points[i]+' → '+current.points[i]]:[])
 const lost=old.action>current.action
 const action=['无直接接触','仅接触','使用结果可见']
 if(lost)losses.unshift('使用证据 '+action[old.action]+' → '+action[current.action])
 const evidence=lastClose(prior)
 const uncertain=!checkEvidence(prior,evidence)||evidence.rows.some(r=>r.risk!==0)
 return {id:prior.id,from:old.total,to:current.total,lost,losses,uncertain}
}
export function compareHistory24(job,base,history){
 if(!eligible22(job)||marketing(job).place!==24)return null
 verify(job,base)
 for(const {prior,location} of history){
  const report=commercialDelta24(job,prior)
  if(!report)continue
  if([prior.refs[0],...prior.items.map(t=>t.file)].some(f=>typeof f!=='string'||!f||f.includes('/')||f.includes('\\')||f.includes(':')||f==='..'))continue
  try{verify(prior,location)}catch{continue}
  return report
 }
 return null
}

// A second large-file audit can find a deformed outline even after an
// earlier pass. Keep the suspect original isolated until the same checks
// approve a distinct source-layer cover. Do not change the benchmark.
export async function restoreOutline24(opts,close){
 const {job,base,signal}=opts
 if(!eligible22(job)||marketing(job).place!==24||job.outline24||!checkEvidence(job,close))return
 const i=first(job),c=close.rows[i]
 if(c.risk!==2||!/(轮廓|形状|变形|数量|织带|五金|标识|开孔|拉链|原标|花纹|图案|扣件|比例|边缘)/.test(c.reason))return
 verify(job,base)
 const p=job.outline24={used:false,slots:[],prior:job.card21,close,drafts:[],rows:[],rounds:[],reason:'轮廓存疑，暂缓使用'}
 const [head,sub,extra]=(opts.neutralCopy||job.items[i].copy||'').split('／')
 let row=extra?null:proposal(job,{head,sub,basis:opts.neutralCopy?'仅采用可见结构和中性品名':'保留首图文案，改以原片核对外形与结构'},0)
 const plate=path.join(base,'stage21-plate.png')
 const series=marketing(job).series===25
 if(!fs.existsSync(plate)||!series&&(!row||job.place24?.idea?.usable!==true))return
 p.plate=digest(plate)
 if(job.place24?.plate&&p.plate!==job.place24.plate)throw Error('场景底片与初审不符')
 const sheet=await proofSheet(base,job.items,'outline24-before.png')
 let idea=job.place24?.idea
 if(series&&!idea){
  // A commercial hero can pass at first and show an altered edge only
  // on independent close-up review. Its plate was never evaluated.
  idea=p.idea=await direct(opts,sheet,plate,[0])
  if(idea.usable===true&&clean(idea.why,220))row=proposal(job,idea.cover,0)
  else return
 }
 if(!row||idea?.usable!==true||digest(plate)!==p.plate)return
 const mode=placementMode(marketing(job),idea)
 const draft=await make(opts,plate,0,row,mode,false,true)
 if(job.place24?.drafts?.some(t=>t.sha===draft.sha))return
 p.drafts.push(draft)
 p.rows=await compare(opts,sheet,[draft])
 verify(job,base,p.drafts)
 if(!safeSetting(p.rows[0],draft))return
 p.list=await checkFeed(opts,draft,'outline24')
 if(!p.list.pass)return
 const round={slots:[0],outline:true}
 p.rounds.push(round)
 const result=await evaluate(opts,p,{pages:[row,null,null,null,null]},sheet,[draft],round)
 signal.throwIfAborted()
 round.reason=result
 p.reason=p.used?result:'轮廓存疑，暂缓使用。'+result
}

export async function restoreMarks24(opts,close){
 const {job,base,signal,check=checkFile}=opts
 if(!eligible22(job)||marketing(job).place!==24||job.marks24||!checkEvidence(job,close))return
 const slot=1,i=first(job)+slot,issue=close.rows[i]
 if(issue.risk!==2||!/拉片|纹样|标识|织标|刻字|原标|五金|图案|商标|标志/.test(issue.reason))return
 verify(job,base)
 const p=job.marks24={used:false,slots:[],prior:job.card21,close,drafts:[],rows:[],rounds:[],reason:'操作图原标或五金存疑，暂缓使用'}
 const sheet=await proofSheet(base,job.items,'marks24-before.png')
 const src=path.join(base,job.refs[0])
 const q=p.idea=await ask(opts,[src,sheet],
  '图1商品原片，图2整套六格。操作特写有以下实物偏差：'+JSON.stringify(issue.reason)+
  '。改用原片同一张照片上真实可见的操作部位和辨认细节，不出现人物，不描述未发生的操作和效果。局部尽量和同套其他格错开，保留品牌标识但不要重写标识字样，指出顾客可对照的部位及其方向。只回复JSON {"head":"3至8字","sub":"6至14字","basis":"可见理由","box":[110,300,390,530]}，box为原片千分坐标左上右下，框一处清楚可见的结构或原标。')
 const row=proposal(job,q,slot)
 if(!row||!safeCrop(q.box))return
 row.box=q.box
 const board=structuredClone(job.cfg.board),file='marks24-1.png',dest=path.join(base,file)
 board.buyerLayout={slot,patch:null}
 board.rows[i]={...board.rows[i],...row,tag:'',condition:''}
 const bytes=await renderLayer(src,null,board,i,'buyer22')
 signal.throwIfAborted()
 fs.writeFileSync(dest,bytes,{flag:'wx'})
 const report=check(dest,job.cfg,false)
 if(!report?.size||report.unknown||report.problems.length)return
 const draft={i,slot,file,sha:digest(dest),report,mode:'source24',copy:row.head+'／'+row.sub}
 p.drafts.push(draft)
 p.rows=await compare(opts,sheet,[draft])
 verify(job,base,p.drafts)
 if(!safeSetting(p.rows[0],draft))return
 const round={slots:[slot],marks:true}
 p.rounds.push(round)
 round.reason=await evaluate(opts,p,{pages:[null,row,null,null,null]},sheet,[draft],round)
 p.reason=p.used?'原片局部替代争议操作照，整套与大图复核通过':'保留为待核校样。'+round.reason
}
