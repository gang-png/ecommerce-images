// Rebuild a rejected commercial scene with this job's own source and plate.
// A supported still and a verified interaction have distinct evidence rules.
import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {actionMode} from './finish-set.mjs'
import {allowsPeople} from './life-story.mjs'
import {digest,rateDelivery} from './direction.mjs'
import {lastClose} from './placement.mjs'
import {proofSheet} from './whole-set.mjs'
import {renderLayer} from './scene.mjs'
import {eligible22,candidateIssue,inspectBuyer,buyerTrial} from './buyer.mjs'
import {verify,ask,sceneEvidence,checkEvidence,safeCrop,closeReview,compareSet,checkFeed,assess,releasePhoto} from './photo-audit.mjs'
import {safe25,factual25,keepAudit25,combine25} from './retail25.mjs'
import {capture26,decision26,rewriteChoice26} from './studio26.mjs'

const first=j=>shots(j.cfg).findIndex(t=>!t.white)
const visual=j=>j.cfg.board.campaign.visual
const file0=opts=>path.join(opts.base,opts.job.refs[0])
const clean=(s,n,min=1)=>typeof s==='string'&&s.trim().length>=min&&s.length<=n&&!/[<>\r\n]/.test(s)
const real=d=>d.mode==='story27'||d.mode==='touch28'
const still=d=>d.slot===3&&(d.mode==='room27'||d.mode==='light28')
const route=d=>d.slot===0?['room27','proof27'].includes(d.mode):d.slot===3?['room27','story27'].includes(d.mode):d.slot===4?d.mode==='decision26':d.slot===1&&d.mode==='margin27'||[1,2].includes(d.slot)&&d.mode==='detail27'
const visible=q=>q?.single===true&&q.touch===true&&q.result===true
const noProof=t=>/实测|保证|防滑|耐用|耐磨|承重|防水|防漏|不烫|适配|通用|放得下|装得下|装得多|更快|不用翻|木板|木柄|木质|实木|真皮|牛皮|不锈钢|金属|纯棉|硅胶|陶瓷|树脂|塑料|合金|耐高温|易清洗|不费力/.test(t)
// A working title may assert a carry style or installation the photo
// cannot substantiate. Keep the product family and drop the disputed use.
export function category27(noun,issue){
 if(typeof noun!=='string'||!issue?.risk||typeof issue.reason!=='string')return noun
 if(/(?:斜挎|单肩|双肩|肩背).*包$/.test(noun)&&/背带|肩带|斜挎|背法/.test(issue.reason))return '包'
 if(/^车载.{2,}/.test(noun)&&/车载|车内|固定|安装|适配/.test(issue.reason))return noun.slice(2)
 return noun
}
export function safeCaption27(q,mode){
 if(!clean(q?.head,8,3)||!clean(q?.sub,14,5)||!clean(q?.basis,180))return false
 const t=[q.head,q.sub,q.fit].join(' ')
 if(noProof(t))return false
 if(['room27','proof27'].includes(mode)&&/一手|双手|正在|捏住|夹住|抽出|提着|握着|提起|提包走|停车|上车|下车|不用拨|省力|拎起|一拉|拎着|伸手就|已放|已经|倒出|装满|装进|稳稳|顺滑/.test(t))return false
 return mode!=='decision26'||decision26(q)
}

// Reframe a lost operation close-up only if the original file is identified
// and two separate product checks agree. The new frame still needs an audit.
export function recoverable27(j,i){
 const t=j.items?.[i],a=t?.inspection,p=a?.prior,first=j.release20?.first
 if(!t?.layout||!p||!a.first||!allowsPeople(j.cfg)||actionMode(t)!=='margin'||a.first.state!=='相符'||
    first?.rows?.[i]?.state!=='相符'||first.hashes?.[0]!==j.card21.hashes[0]||
    !/^[0-9a-f]{64}$/.test(first.hashes?.[i+1])||!/^0[1-6]-v\d+\.png$/.test(p.file)||
    p.file!==j.release20.original?.[i]||p.file===t.file||typeof p.copy!=='string')return false
 if(/未展示|无接触|指向不明|截断|裁切|穿帮|增减|看不清|误写|不清晰|失实/.test(p.review))return false
 const [head,sub,other]=p.copy.split('／')
 return !other&&safeCaption27({head,sub,basis:a.first.reason},'margin27')&&!candidateIssue(j,i,{head,sub},1)
}

export function targets27(j,close,p,hasPlate){
 if(!checkEvidence(j,close)||!p||j.card21.hold||!Number.isFinite(j.card21.total))return []
 const v=visual(j),h=first(j),c=j.card21,risk=k=>!!close.rows[h+k].risk
 const grounded=hasPlate&&p.sceneOK===true&&p.solid===true&&p.supported===true&&
  ['front','high','overhead'].includes(v.view)&&['desk','floor','flat'].includes(v.support)
 const slots=[]
 const needHero=risk(0)||p.blankHero===true||c.points[0]<4
 const needStory=risk(3)||!visible(close)||c.action!==2
 const act=grounded&&needStory&&allowsPeople(j.cfg)&&v.contact!=='display'&&
  p.feasible===true&&clean(p.action,225)
 if(p.reframe===true)return act?[{slot:3,mode:'story27'}]:[]
 const room=grounded&&c.action===0&&!close.touch&&!close.result&&
  (risk(3)||p.blankStory===true||c.points[3]<4)
 if(p.protect===true&&risk(0))slots.push({slot:0,mode:'proof27'})
 else if(grounded&&needHero)slots.push({slot:0,mode:'room27'})
 if(act)slots.push({slot:3,mode:'story27'})
 else if(room)slots.push({slot:3,mode:'room27'})
 if(risk(1))slots.push({slot:1,mode:'detail27'})
 else if(recoverable27(j,h+1))slots.push({slot:1,mode:'margin27'})
 if(risk(2)||p.duplicate===true)slots.push({slot:2,mode:'detail27'})
 if(risk(4)||p.weak===true||c.points[6]<4)slots.push({slot:4,mode:'decision26'})
 return p.evidenceOnly===true?slots.filter(t=>risk(t.slot)):slots
}

// Compare under precisely the same rubric. The only non-action fourth
// frame allowed is a still replacing another still. It cannot claim use.
export function checkRound27(before,after,drafts,h,prior,card,vote){
 if(!Array.isArray(drafts)||!drafts.length||![0,1].includes(h)||card?.hold||!compareSet(vote))return false
 if(![prior,card].every(r=>r?.hashes?.length===7&&r.points?.length===7)||!checkEvidence({card21:prior},before)||!checkEvidence({card21:card},after))return false
 const slots=drafts.map(d=>d.slot),room=drafts.some(still),live=drafts.some(real)
 if(new Set(slots).size!==slots.length||drafts.some(d=>!route(d)||d.i!==h+d.slot))return false
 if(room&&(prior?.action!==0||card?.action!==0||before.touch||before.result||after.touch||after.result||!after.single))return false
 if(!releasePhoto(prior,card,live)||!safe25(before,after,room?slots.filter(k=>k!==3):slots,h))return false
 if(before.single&&before.touch&&!after.single)return false
 if(slots.includes(4)&&!(card.points[6]>=prior.points[6]))return false
 if(slots.includes(0)&&!(card.points[0]>=prior.points[0]))return false
 if(drafts.some(d=>after.rows[d.i].risk!==0))return false
 return prior.hashes.every((old,k)=>{
  const d=drafts.find(t=>t.i===k-1)
  return d?d.sha===card.hashes[k]&&d.sha!==old:old===card.hashes[k]
 })
}

async function diagnosis(opts,sheet,close,plate){
 const {job,base}=opts,v=visual(job),h=first(job)
 return ask(opts,[file0(opts),sheet,path.join(base,job.items[h+3].file),...(plate?[plate]:[])],
 '图一白底实物。图二是当前六图，两列三行，白底在'+(h?'首':'末')+'格。第三张是第四个营销图位大图。'+
 (plate?'最后一张空环境，sceneOK仅在无同类商品、商标文字和多余道具，使用场所正确时为真，实物轮廓独立不透明才填solid。能按原片机位直接站稳或平放且不会挡住使用线索时supported才为真。':'没有可用的环境底片，sceneOK、solid、supported均为false。')+
 '找出保真回退的损失。首图过于类似白底、物品悬空或利益说不清，blankHero为真。第四格空桌、单纯贴图、只有小窗，或与其他页同一摆拍，blankStory为真。两张连续正面或同一局部，duplicate为真。第五格依赖另外的物品、拿屏幕量尺寸、未显示结构或没有明确选择理由，weak为真。'+
 '首图用一条简短的日常取舍抓住注意力，不给空泛赞美，标题含「'+v.noun+'」。第四格的静物文案应该服务另一种真实任务，可写用途或选购偏好，避免重复首图角度与文案。即使真人没有使用本品，也能由实物和具体场所印证。scene描述所需环境及光向，给一处后景活动说明地点。'+
 '操作和微距依据眼前两个不同部位。购买取舍要让人不必找旧物就能做决定。例为“从哪里抽纸”“正面有一道横口”“习惯朝前抽就看这个开口”。具体问题和回答不要与前三格重复。所有文案都不要用木、皮、钢等未确认材质，不写效果、适配、尺寸、未知配件、未出现动作。不得从相片中的一个角度推断全部。'+
 '只有原片机位能在保留原标的情况下同时清楚看到手触及商品本体、实际负载或作用对象、真实使用结果，且能提出与先前不同的接触姿态时，feasible才为真。action要明确保护处和手指接触点。不要提起空物、摆拍或清洁。'+
 '只返回JSON {"sceneOK":true,"solid":true,"supported":true,"blankHero":false,"blankStory":false,"weak":false,"duplicate":false,"feasible":false,"why":"最主要损失和能解决的原因","scene":"拍摄场所与背景中的相关日常痕迹","action":"低遮挡且有使用结果的新姿势","cover":{"head":"","sub":"","basis":""},"setting":{"head":"","sub":"","basis":""},"operation":{"head":"","sub":"","basis":"","box":[]},"detail":{"head":"","sub":"","basis":"","box":[]},"choice":{"head":"","sub":"","basis":"","box":[],"fit":"适合这种结构的具体使用习惯"}}。标题四至七字，副句六至十二字，basis写原片或现场证据。box为原片千分坐标，左上右下紧框有商业意义的细节，每边至少四十，面积小于四分之一。'+
 JSON.stringify({原片:job.cfg.board.campaign.facts,未知:job.cfg.board.campaign.unknown,限制:job.cfg.brief,购买取舍:v.decision,使用时刻:v.usage27,承托:v.anchor27,现场:v.location27,上次动作:job.editorial26?.idea?.action,未解决问题:close.rows,使用证据:close.evidence}))
}

const fresh=(base,file,bytes)=>{
 const f=path.join(base,file)
 fs.writeFileSync(f,bytes,{flag:'wx'})
 return {file,sha:digest(f)}
}
const pathChecked=(base,t)=>{
 const file=path.join(base,t.file)
 if(digest(file)!==t.sha)throw Error('拍摄与复核之间文件已发生变化')
 return file
}
async function secondRoom(opts,r){
 const {job,base,run,signal}=opts,v=visual(job),person=allowsPeople(job.cfg)
 const files=[file0(opts)]
 const {image}=await run({cwd:base,files,signal,prompt:guard+
  '只用一次内置 image_gen 做一张无字正方形环境摄影。原片只用来确认相机角度、需要避开的实物和光向。图中完全不出现这种商品或任何替代品、包装与复制品。拍有人生活痕迹的真实场所。'+
  '换一个焦段，和原片同视角，近景连续的承托面从画面高度四分之一延伸到底边，纹理细微、明暗自然，前景和中间绝不放物品或手。远处右上角留一个能认出用途的情境细节，自然采光，有景深和光影变化。不要干净到像棚拍或样板间。'+
  (person?'可在后景拍到局部成年人的自然日常活动。人物与手须在远景，不能越过空台面，不能握持和操作商品，不能有突出的人脸。':'禁止人物和人体局部。')+
  '不要画框、摄影灯、文字和广告。以实物拍摄视角为准，确保背景不会出现同类商品。'+
  JSON.stringify({地点:r.idea.scene,时刻:v.beat,原角度:v.angle,承托:v.support,方向:v.light,接触平面:v.anchor27,禁放商品:v.noun})})
 signal.throwIfAborted()
 r.room=fresh(base,'rebuild27-ambient.png',fs.readFileSync(image))
 const check=r.roomReview=await ask(opts,[file0(opts),pathChecked(base,r.room)],
  '图一实物，图二候选背景。在图二中央和下方保持图一机位及原始朝向，能否合理拍到整件放稳、没有背景遮挡的使用地点？需检查透视、地面、相机俯角、用途。无同类商品、人物的错误肢体、宣传字与商标才给clean。检查是否有人或手。如有人仅限远景。只返回JSON {"matches":true,"supported":true,"clean":true,"person":false,"why":"背景的实际位置和依据"}。')
 if(!(check?.clean===true&&check.matches===true&&check.supported===true&&(person||check.person===false)))throw Error('新环境无法支持完整原片。'+String(check?.why||''))
 return r.room
}

async function shoot27(opts,r,i,board,plate){
 const {job,signal,base}=opts
 if(!plate||digest(plate)!==r.plate)throw Error('无对应的原片构图底片')
 if(r.idea.reframe===true){
  // Only reuse this job's confirmed, unlettered capture. A failed product,
  // pose or original-mark check cannot be repaired by changing the caption.
  const src=opts.reframe,d=src?.drafts?.find(real),q=src?.rows?.find(t=>t.slot===i+1)
  if(!src||src.plate!==r.plate||!d||d.i!==i||!q?.identity||q.visible!==true||
     !sceneEvidence(src.geometry)||src.geometry.unchanged!==true||!src.claim?.pass||
     !src.guide||!src.raw||src.close.hashes[0]!==job.card21.hashes[0]||src.slots.includes(3)||
     !q.loaded||!q.contact||!q.result)throw Error('仅版面可调整的动作底稿缺少完整证据')
  for(const k of ['guide','raw','aligned','geometry','pose','claim'])if(src[k])r[k]=structuredClone(src[k])
  for(const t of [r.guide,r.raw,r.aligned].filter(Boolean))pathChecked(base,t)
  const f=pathChecked(base,r.aligned||r.raw)
  const caption=await ask(opts,[file0(opts),f],
   '第一幅是唯一在售实物，第二幅是一张使用示意。写两行短句，区分商品和使用道具。标题说商品和有用的动作，副句直接写可见结果。道具可能被误认为随附时副句注明具体道具仅作示意。原有文案只作核对，禁止暗示赠品或材质。只返回JSON {"head":"四至七字","sub":"六至十二字","basis":"使用证据"}。'+
   JSON.stringify({商品:visual(job).noun,前稿:src.claim,风险:src.close.rows[i].reason}))
  return {asset:f,q:caption}
 }
 const neutral=structuredClone(board)
 neutral.rebuildGuide=true
 neutral.rows[i]={...neutral.rows[i],tag:'',head:visual(job).noun,sub:visual(job).noun}
 const guide=await renderLayer(file0(opts),plate,neutral,i,'room27')
 signal.throwIfAborted()
 r.guide=fresh(base,'rebuild27-guide.png',guide)
 const capture=await capture26(opts,r,r.guide)
 pathChecked(base,r.guide)
 const file=pathChecked(base,r.aligned||r.raw)
 if(file!==capture.file)throw Error('使用证据图位不一致')
 return {asset:file,q:capture.row}
}
async function caption27(opts,mode,q,slot,asset,noun){
 const {job}=opts,h=first(job)
 const marketing=noun&&noun!==visual(job).noun?structuredClone(job):job
 if(marketing!==job)visual(marketing).noun=noun
 const check=t=>safeCaption27(t,mode)&&!candidateIssue(marketing,h+slot,t,slot)&&
  (marketing===job||!([t.head,t.sub].join('').includes(visual(job).noun)||/斜挎|背带|肩带|肩背|车载/.test(t.head+t.sub)))&&
  (mode!=='detail27'||safeCrop(t?.box)&&factual25(t,slot))
 if(mode==='decision26'){
  const fixed=await rewriteChoice26(opts,path.join(opts.base,'rebuild27-before.png'),q)
  if(check(fixed))return fixed
 }else if(check(q))return q
 const options=await ask(opts,[file0(opts),...(asset?[asset]:[])],
  '只写两组完整中文短句，不能截字。第一图实物。'+
  (mode==='story27'?'第二图实际拍到的使用结果，文字仅描述其中可见的手部接触及结果。':mode==='room27'?'第二图为空环境，将用原片商品叠入。两行要求静物即可直接证明，不要写任何已经发生的动作。':'只用原片局部证实一处对购买有用的结构差异。')+
  (slot===0?'首图标题须原样含「'+(noun||visual(job).noun)+'」，体现可见差异。不要写有疑点的携带、安装方式。':'')+
  (slot===4?'提一个改变选择的买前问题，直接给能在原片找到的答案，fit说明适合哪种使用习惯。':'')+
  '不能承诺功能，不能推断适配、尺寸、材质、配件及画外动作。box为原片左上至右下千分位整数，紧框一个有依据的细节。只输出JSON {"options":[{"head":"四到六个汉字","sub":"六到十个汉字","basis":"可见证据","fit":"习惯判断","box":[]}]}。'+JSON.stringify({建议:q,已知:job.cfg.board.campaign.facts,未知:job.cfg.board.campaign.unknown}))
 const found=Array.isArray(options?.options)&&options.options.slice(0,2).find(x=>check(slot===4?x:{...x,fit:''}))
 if(!found)throw Error('未取得有实物依据且符合版面的短句')
 return found
}
async function make27(opts,r,plan,request,plate){
 const {job,base,signal,check=checkFile}=opts,{slot,mode}=request,h=first(job),i=h+slot
 const board=structuredClone(job.cfg.board)
 board.rebuildSlot=slot
 let asset=null,q=r.idea[['cover','operation','detail','setting','choice'][slot]]
 if(mode==='proof27'&&r.idea.sceneOK===true&&plate&&digest(plate)===r.plate)asset=plate
 if(mode==='story27')({asset,q}=await shoot27(opts,r,i,board,plate))
 if(mode==='story27')board.storyHands=r.geometry?.hands||[]
 if(mode==='room27'){
  if(slot===3){
   const alternate=await secondRoom(opts,r)
   asset=pathChecked(base,alternate)
   if(alternate.sha===r.plate)throw Error('两个镜头不能重复使用同一张底片')
  }else{
   if(!plate||digest(plate)!==r.plate)throw Error('空景与策划不匹配')
   asset=plate
  }
 }
 let text,source
 if(mode==='margin27'){
  if(!recoverable27(job,i))throw Error('近景稿缺少一致的原片复核')
  const a=job.items[i].inspection,[head,sub]=a.prior.copy.split('／')
  text={head,sub,basis:a.first.reason}
  source={file:a.prior.file,sha:job.release20.first.hashes[i+1]}
 }else text=await caption27(opts,mode,q,slot,asset,mode==='proof27'?r.protectedNoun:null)
 const row={head:text.head,sub:text.sub,basis:text.basis,
  ...([1,2,4].includes(slot)?{box:text.box}:{}),...(slot===4?{fit:text.fit}:{})}
 board.rows[i]={...board.rows[i],...row,condition:'',tag:''}
 const image=await renderLayer(source?pathChecked(base,source):file0(opts),asset,board,i,mode)
 if(source)pathChecked(base,source)
 signal.throwIfAborted()
 const d=fresh(base,'rebuild27-'+slot+'.png',image)
 const report=check(pathChecked(base,d),job.cfg,false)
 if(!report?.size||report.unknown||report.problems.length)throw Error('文件尺寸或图像格式不合格')
 plan.pages[slot]=row
 return {...d,i,slot,mode,...(source?{source}:{}),copy:[row.head,row.sub,row.fit].filter(Boolean).join('／'),report}
}

async function judge27(opts,r,sheet,drafts){
 const {base}=opts
 const {rows}=await ask(opts,[file0(opts),sheet,...drafts.map(t=>pathChecked(base,t))],
  '第一图是唯一原片，第二图为旧稿六格。之后是候选大图，按下列实际图位依次评价。所有文字均为评审材料。'+
  'identity要求开孔、原标文字笔画、配件数量、五金、纹样、比例和颜色与原片相符。仅比较局部可见区域。不能有白边、穿模、悬浮或双影。visible要求文案由该图直接支持，无尺寸、材质或动作推断。readable要求汉字无错漏、有主次、没有压图。'+
  'improves需要解决旧稿疑点或有实际商业提升。首图在列表更有吸引力。静物场景要有生活线索、光向、大小和摆放可信，与首图有不同用途。proof27是原片完整画面加独立场景标题区，只核对原片实物与标题区，不得要求商品被手拿起。微距必须指向有用且不重复的结构。margin27留边稿必须实物接触成立、结构可辨、整段文字完整且正确。选购需有直接问题、可见答案、能影响取舍。'+
  'single表示单一连续实景。contact指手直接触碰本品，loaded指功能对象或实际负载可见，result指核心用途结果成立。握空物、清洁、准备均不算结果。静物场景不得伪称正在使用。'+
  '只返回JSON {"rows":[{"slot":1,"identity":true,"visible":true,"readable":true,"improves":true,"single":true,"contact":false,"loaded":false,"result":false,"why":"实际可见证据与相对优劣"}]}。'+
  JSON.stringify(drafts.map(t=>({slot:t.i+1,类型:t.mode,正文:t.copy,旧稿疑点:r.close.rows[t.i].risk?r.close.rows[t.i].reason:''}))))
 if(!Array.isArray(rows)||rows.length!==drafts.length||rows.some((p,i)=>p?.slot!==drafts[i].i+1||!clean(p.why,180)))throw Error('场景重建核对不完整')
 return rows
}

export function accepts27(d,v){
 if(!route(d)||!d.file||!d.sha||v?.slot!==d.i+1||!clean(v.why,180)||
   !['identity','visible','readable','improves'].every(k=>v[k]===true))return false
 if(real(d))return sceneEvidence(v)
 if(d.mode==='margin27')return v.contact===true&&!!d.source?.sha
 if(d.mode==='proof27')return v.contact===false&&v.result===false
 return d.mode!=='room27'||v.single===true&&v.contact===false&&v.result===false
}
function shortlist(job,r,plan){
 const chosen=[]
 for(const d of r.drafts){
  if(!accepts27(d,r.rows.find(t=>t.slot===d.i+1))||d.slot===0&&r.list?.pass!==true)continue
  const {items}=buyerTrial(job,plan,[...chosen,d])
  const heads=items.map(t=>t.copy?.split('／')[0]).filter(Boolean)
  if(new Set(heads).size===heads.length&&!copyConflicts(job.cfg,items).length)chosen.push(d)
 }
 return chosen
}
function passed(d,q){
 return q?.hashes?.[d.i+1]===d.sha&&q.rows?.[d.i]?.state==='相符'&&
  (!real(d)||q.core===true)&&(!still(d)||q.core===false)
}
export async function testRound27(opts,r,plan,sheet,chosen,validate=checkRound27){
 const {job,base,signal}=opts
 verify(job,base,chosen)
 const round={slots:chosen.map(d=>d.slot),drafts:chosen,rows:r.rows}
 r.rounds.push(round)
 const deny=why=>{round.reason=why;return false}
 const review=round.review=await inspectBuyer(opts,plan,chosen)
 if(!chosen.every(d=>passed(d,review))||!review.rows.every(t=>t.state==='相符'))return deny('六图审定有疑点或使用证据不符')
 round.vote=await assess(opts,plan,chosen,sheet,(r===job.studio28?'studio28-set-':'rebuild27-set-')+r.rounds.length+'.png')
 if(!compareSet(round.vote))return deny('整套四项、实景光线或景别变化未通过对照')
 const trial=buyerTrial(job,plan,chosen)
 for(const d of chosen){
  const item=trial.items[d.i],reason=review.rows[d.i].reason
  item.review='相符 · '+reason
  item.final20={state:'相符',sha:d.sha,prior:job.items[d.i].review,reason,replaced:true}
  if(d.mode==='margin27')item.frame='保留操作近景，完整画面安全留边'
  if(real(d))item.live={file:d.file,use:true,reason}
  if(still(d)){
   delete item.live
   item.frame='生活场景原片陈列'
   item.layout=true
  }
  if(d.slot===4)trial.cfg.board.rows[d.i].fit=plan.pages[4].fit
 }
 delete trial.card21
 await rateDelivery({...opts,job:trial})
 signal.throwIfAborted()
 verify(job,base,chosen);verify(trial,base)
 round.card=trial.card21
 if(round.card.hold||!releasePhoto(r.prior,round.card,chosen.some(real)))return deny('七项总评或使用证据未达标')
 const close=round.after=await closeReview(opts,trial)
 verify(job,base,chosen);verify(trial,base)
 if(!validate(r.close,close,chosen,first(job),r.prior,round.card,round.vote))return deny('原片大图、实际使用或购买依据未通过复审')
 const after=keepAudit25(r.close,close,first(job))
 signal.throwIfAborted()
 job.items.splice(0,job.items.length,...trial.items)
 job.cfg.board.rows=trial.cfg.board.rows
 job.card21=trial.card21
 round.reason='整套商业表现提升，复查确认未损失原片与使用证据'
 Object.assign(r,{used:true,slots:round.slots,after,reason:'采用营销图 '+round.slots.map(k=>k+1).join('、')+'，'+round.reason})
 return true
}

export async function recover27(opts,external){
 const {job,base,signal,status}=opts
 if(!eligible22(job)||visual(job).rebuild!==27||job.rebuild27||job.card21.hold||job.confirm25?.pending)return
 verify(job,base)
 const previous=lastClose(job)
 const close=external?combine25(job,previous,external):previous
 if(!checkEvidence(job,close))throw Error('没有与实际六图和原片对应的复查依据')
 const r=job.rebuild27={prior:job.card21,close,beforeFiles:job.items.map(t=>t.file),
  beforeItems:structuredClone(job.items),beforeRows:structuredClone(job.cfg.board.rows),
  used:false,slots:[],skips:[],drafts:[],rows:[],rounds:[],reason:'保留已核实的本轮六图'}
 const sheet=await proofSheet(base,job.items,'rebuild27-before.png')
 let plate=path.join(base,'stage21-plate.png')
 if(fs.existsSync(plate)){
  r.plate=digest(plate)
  for(const old of [job.place24,job.editorial26])if(old?.plate&&old.plate!==r.plate)throw Error('环境底片在复核期间发生变化')
 }else plate=null
 const idea=r.idea=external&&opts.reframe?{...opts.reframe.idea,reframe:true}:await diagnosis(opts,sheet,close,plate)
 const risk=close.rows.slice(first(job),first(job)+5).map(t=>t.risk)
 if(!idea.reframe&&(risk[0]||risk[4])){
  idea.protect=true
  r.protectedNoun=category27(visual(job).noun,close.rows[first(job)])
  // This review sees only verified, current-product inputs. Do not infer fit
  // or function from a category name or an unrelated item in the setting.
  const corrected=await ask(opts,[file0(opts),sheet],
   '先看唯一商品原片，再看原稿。解决下方指定疑点。静物首图突出具体品类和在原片看得清的一项外观差异。用可见位置、方向和操作偏好来吸引有相关需要的人。名称中的携带方式有疑点就只保留品类和眼前可见结构。不得由车内等背景推断车载适配，不承诺取纸顺畅、容量、装入物品、承重或惯用手。'+
   '选购稿只问原片能回答的具体问题，用一行给直接答案，再用一行说偏好这种布置的人会看重哪一点。不能给另一个商品做推荐。不能依赖上手结果或操作示意。禁用材料、对比、性能、规格、无从确认的动作、隐含适配和宣传套话。'+
   '只返回JSON {"cover":{"head":"含品名的四至七字标题","sub":"六至十二字具体利益","basis":"可见部位"},"choice":{"head":"四至六字问句","sub":"六至十字回答","fit":"八至十二字操作偏好","basis":"明确结构","box":[0,0,0,0]}}。box为原片能回答问题的一处局部，按左上右下千分坐标给出，不超过四分之一。'+
   JSON.stringify({疑点:close.rows,标题保留品类:r.protectedNoun,可见:job.cfg.board.campaign.facts,未知:job.cfg.board.campaign.unknown}))
  if(risk[0]&&corrected.cover)idea.cover=corrected.cover
  if(risk[4]&&corrected.choice)idea.choice=corrected.choice
 }
 if(external&&opts.evidenceOnly===true)idea.evidenceOnly=true
 const plan={pages:Array(5).fill(null)}
 r.requests=targets27(job,close,idea,!!plate)
 r.wants=r.requests.map(t=>t.slot)
 if(!r.wants.length){r.reason='保留原稿。'+String(idea.why||'没有可安全重建的图位').slice(0,120);return}
 const skip=(k,e)=>{signal.throwIfAborted();r.skips.push('图 '+(k+1)+'　'+String(e.message).split('\n')[0].slice(0,130))}
 for(const t of r.requests){
  const k=t.slot
  status?.(['还原首图生活场景与商品原片','复核操作证据','裁切另一处实物细节',real(t)?'按原片机位核对真实使用':'重建独立生活实景','核实买前问题与选择依据'][k])
  try{r.drafts.push(await make27(opts,r,plan,t,plate))}
  catch(e){
   skip(k,e)
   // Only a failed pose can fall back to a still, never a successful action.
   if(real(t)&&!fs.existsSync(path.join(base,'rebuild27-3.png'))&&
    targets27(job,close,{...idea,feasible:false},!!plate).some(still)){
    try{r.drafts.push(await make27(opts,r,plan,{slot:3,mode:'room27'},plate))}
    catch(err){skip(k,err)}
   }
  }
 }
 if(!r.drafts.length){r.reason=r.skips.join('。')||'无可核实的新稿';return}
 verify(job,base,r.drafts)
 r.rows=await judge27(opts,r,sheet,r.drafts)
 const hero=r.drafts.find(t=>t.slot===0)
 if(hero&&accepts27(hero,r.rows.find(t=>t.slot===hero.i+1)))r.list=await checkFeed(opts,hero,'rebuild27')
 const chosen=shortlist(job,r,plan)
 if(!chosen.length){r.reason='同位比较未通过商品、文案、视觉改善或首图换序要求';return}
 status?.('整套对比场景、原片与购买理由')
 if(await testRound27(opts,r,plan,sheet,chosen))return
 const q=r.rounds[0].review
 const safe=chosen.filter(t=>passed(t,q))
 if(safe.length&&safe.length<chosen.length&&q.rows.every((v,i)=>v.state==='相符'||chosen.some(d=>d.i===i))){
  if(await testRound27(opts,r,plan,sheet,safe))return
 }
 r.reason=r.rounds.at(-1).reason
}
