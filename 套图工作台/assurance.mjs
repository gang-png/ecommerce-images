// An action is evidence only if the outcome is visible and the product remains verifiable.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {guard,checkFile} from './codex.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {allowsPeople,supportsStory,interactionJudge,interactionVerdict} from './life-story.mjs'
import {inspectionPrompt,parseInspection} from './inspect-set.mjs'
import {proofSheet} from './whole-set.mjs'
import {offerAllowed} from './conversion.mjs'
import {writeProof} from './finish-cover.mjs'
import {renderLayer} from './scene.mjs'
const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const result=s=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1))
const total=a=>a.reduce((n,v)=>n+v,0)
export function enabled(job){
 const c=job?.cfg
 return !!(job?.automatic&&!job.parent&&job.redo==null&&c?.board?.campaign?.visual?.calibrate===20&&
  c.checks?.[2]&&!c.board.wear&&c.ratio==='1:1'&&c.language==='简体中文'&&
  job.items?.length===6&&job.items.every(v=>v.file&&v.inspection)&&shots(c).filter(v=>v.white).length===1)
}
export function nextAction(job){
 if(!enabled(job)||job.release20||!allowsPeople(job.cfg)||!supportsStory(job.cfg.board))return false
 const s=shots(job.cfg),i=s.findIndex(v=>!v.white)+3,it=job.items[i]
 return !!(it?.scene&&!s[i].silent&&!it.live?.use&&!it.protectedLayer?.verified&&!it.contextProof?.use&&
  !it.outcome?.use&&!it.usage20&&it.lifeProofs?.length>=2&&it.lifeProofs.every(v=>!v.use))
}
export function outcomePrompt(cfg){
 const c=cfg.board.campaign
 return guard+'只调用一次内置image_gen，制作一张正方形真人使用广告。唯一附件是待售商品原片。用本图商品原角度原比例做前景，只替换周围环境并让成年人从侧后方自然接触商品无标边缘，脸或上身、肩、肘、手腕与手指连续清晰。原标图案和字、孔位、扣件、织纹、边缘和实物颜色原样保留。产品位置与姿态尽量不变。场景和人物服从商品拍摄视角。不要扩大拉片、加孔或打开未知结构。只选一个观众能看到结果的动作。拍已经夹住小块食物、纸巾已抽出、收纳盒内物品已分好、架上物品已放稳、正提着包走出门等与本商品匹配的一刻。动作幅度必须符合实物，不设想内部构造，不只握着挪动、比划或靠近，不把手拿道具当接触商品。若原片无法证明装配、开启或兼容，保持原样，通过另一只手真实完成相关任务体现使用价值。道具不暗示随附，主体占画面一半左右。真实摄影，自然光、真实接触阴影和远近关系，广告文案远离商品及边线12%以上。只放两行简体中文，标题四至八字、副句六至十四字，仅写当前画面能证明的具体结果。不要再讲结构或接触位置。'+JSON.stringify({品名:cfg.name,资料:cfg.brief,实物:c.facts,限制:c.unknown,高风险细节:c.visual.avoid,使用地点:c.context,主色:cfg.board.sales?.ink})
}
export async function makeAction({job,base,signal,run}){
 if(signal.aborted||!nextAction(job))return
 const file='use-confirmed.png',target=path.join(base,file),src=path.join(base,job.refs[0])
 if(!fs.existsSync(target)){
  const {image}=await run({cwd:base,files:[src],signal,prompt:outcomePrompt(job.cfg)})
  if(signal.aborted)return
  fs.copyFileSync(image,target,fs.constants.COPYFILE_EXCL)
 }
 return file
}
export function evidenceGain(prior,candidate){
 return [prior,candidate].every(v=>Array.isArray(v?.score)&&v.score.length===4&&v.score.every(n=>Number.isInteger(n)&&n>=0&&n<=5))&&
  candidate.coherent===true&&candidate.noLoss===true&&candidate.score.every((v,i)=>v>=prior.score[i])&&total(candidate.score)>total(prior.score)
}
async function actionTrial(opts,file){
 const {job,base,signal,run,check=checkFile}=opts,{cfg,items}=job
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i],dest=path.join(base,file),ref=path.join(base,job.refs[0])
 const before=structuredClone(it),row=structuredClone(cfg.board.rows[i])
 const audit=it.usage20={file,sha:sha(dest),use:false,reason:'候选核验未完成'}
 const report=check(dest,cfg,false)
 if(report.unknown||!report.size||report.problems.length){audit.reason='规格检查未通过';return}
 const {answer}=await run({cwd:base,signal,copy:true,files:[ref,path.join(base,it.file),dest,path.join(base,items[i-2].file)],prompt:interactionJudge(cfg,i)+'图3必须有已经发生的真实用途结果，仅握持、挪动、对准、摆在旁边或买前查看不能算使用。小字、原标细纹、结构或材料纹路有疑点直接拒绝。'})
 const v=interactionVerdict(answer)
 audit.verdict=v;audit.reason=v.reason
 if(!v.use||signal.aborted)return
 if(!offerAllowed(job,i,v,false)){audit.reason='文字与原有图位冲突';return}
 const next={...it,...report,previous:it.file,file,copy:v.head+'／'+v.sub,frame:'真人使用结果 · 生成示意',layout:false,review:'相符 · '+v.reason,unknown:false,live:{...v,file}}
 const groups=[items,items.map((x,k)=>k===i?next:x)],reverse=parseInt(audit.sha[0],16)%2
 const files=[ref]
 for(let k=0;k<2;k++)files.push(await proofSheet(base,groups[k^reverse],'use-pair-'+k+'.png'))
 const checkPair=await run({cwd:base,signal,copy:true,files,prompt:guard+'只做两套商业六图盲评。第一张是唯一商品原图，后两张为两套两列三行的实图。核对人物与商品是否接触、动作结果、标识和比例、自然承托。对每套依次按吸引、理解、信任、决策四项各打0到5整数，相同内容不能无故改分，coherent全套叙事与视觉一致，noLoss商品与使用证据没有损失。只返回JSON {"sets":[{"score":[4,4,4,4],"coherent":true,"noLoss":true,"why":"证据"}]}。sets严格按图2图3顺序两项。'})
 const {sets}=result(checkPair.answer)
 if(sets?.length!==2)throw Error('动作整套比较缺项')
 audit.before=sets[reverse];audit.after=sets[1^reverse]
 if(!evidenceGain(audit.before,audit.after)){audit.reason='整套没有安全净提升。'+(audit.after?.why||'');return}
 if(signal.aborted||sha(dest)!==audit.sha)return
 audit.use=true;items[i]=next;Object.assign(cfg.board.rows[i],{head:v.head,sub:v.sub,tag:''})
 return {i,before,row}
}

const pass=it=>!!(it.review?.startsWith('相符')&&!it.problems?.length&&!it.unknown&&it.size)
export function resolveEvidence(it,external){
 return pass(it)&&external.state==='相符'
}
export async function finalView({job,base,signal,run},items,repeat=false){
 const paths=[job.refs[0],...items.map(t=>t.file)].map(f=>path.join(base,f))
 const hashes=paths.map(sha)
 const {answer}=await run({cwd:base,files:paths,signal,copy:true,prompt:inspectionPrompt(job,true)+
  (repeat==='core'?'本次为核心使用结果复查。场景格除原有字段外在同一个对象中加 core 布尔值。只有人物直接接触商品且其核心用途结果已经出现才为 true。隔物、挪放、握持、清洁周围、定位和靠近不算。核对原片形状、开口、数量和文字，其余五格也照常核实。':repeat?'这是候选终审，独立核实所有图片。':'补充规则优先。待核及重做的非白底格一律给fix，写原片静物可以证明的一个差异与实际利益，禁止出现人手、动作和想象的效果，选购格说明如何自行比较，其他格差异化。fix为{"head":"3至8字","sub":"6至14字","box":null}。')+
  '保留原片时不因原片自身细字不清而扣分，生成重绘的小字和原标必须核对。动作宣称必须可见，分栏、手碰道具或摆在旁边不视为使用。首图底部无标注的重复特写、宽幅套装截断或道具可能被当作附送时给待核并提供原片重排文案。对纤细框架、脚轮和镂空核对边缘白块、断裂、漏孔与悬空。每张独立给出证据。'})
 if(paths.some((p,i)=>sha(p)!==hashes[i]))throw Error('终审期间文件已改变')
 return {rows:parseInspection(answer),hashes,...(repeat==='core'?{core:result(answer).rows[shots(job.cfg).findIndex(s=>!s.white)+3].core===true}:{})}
}
async function repairProofs(opts,first,acted,prefix='safe20'){
 const {job,base,signal,check=checkFile}=opts,{cfg,items}=job
 const h=shots(cfg).findIndex(x=>!x.white),trial=structuredClone(items),todo=[]
 for(const [i,entry]of first.rows.entries()){
  const it=items[i],fix=entry.fix
  if(resolveEvidence(it,entry)||signal.aborted||i<h||i>=h+5||shots(cfg)[i].silent)continue
  if(acted?.i===i){
   trial[i]=acted.before
   todo.push({i,row:acted.row,actionRollback:true});continue
  }
  if(!fix||!offerAllowed(job,i,fix,i===h+4)||todo.some(t=>t.row.head===fix.head))continue
  const board=structuredClone(cfg.board),row={...board.rows[i],...fix,tag:'',condition:''}
  board.rows[i]=row
  if(i===h+4)board.campaign.checkFocus=fix.box
  const mode=i===h?'retail':i===h+4?'purchase':prefix==='resolve20'&&i===h+3&&it.scene?'scene':'still'
  const dest=prefix+'-'+i+'.png',file=path.join(base,dest)
  try{
   const bytes=await renderLayer(path.join(base,job.refs[0]),mode==='scene'?path.join(base,it.scene):null,board,i,mode)
   writeProof(file,bytes)
   const report=check(file,cfg,false)
   if(report.unknown||!report.size||report.problems.length)continue
   trial[i]={...it,...report,previous:it.file,file:dest,frame:'终审核对 · 原片静物',copy:row.head+'／'+row.sub,layout:true,unknown:false}
   todo.push({i,row})
  }catch(e){job.release20.notes.push('图'+(i+1)+' 原片重排失败。'+e.message.slice(0,90))}
 }
 if(!todo.length||signal.aborted)return
 const second=await finalView(opts,trial,true)
 job.release20.second=second
 for(const {i,row,actionRollback}of todo){
  const item=trial[i],v=second.rows[i]
  if(v.state!=='相符'||signal.aborted)continue
  if(actionRollback&&!pass(item))continue
  if(items.some((it,k)=>k!==i&&it.copy?.split('／')[0]===row.head)||copyConflicts(cfg,items.map((it,k)=>k===i?item:it)).length)continue
  if(i===h+3){
   if(actionRollback)item.usage20={...items[i].usage20,use:false,reason:'人物候选在终审时未通过。'+first.rows[i].reason}
   else{
    if(item.live)item.live={...item.live,use:false}
    if(item.protectedLayer)item.protectedLayer={...item.protectedLayer,verified:false}
   }
  }
  items[i]=item;cfg.board.rows[i]=row
  job.release20.replaced.push(i)
 }
}
export async function releaseSet(opts){
 const {job,base,signal}=opts
 if(!enabled(job)||job.release20||signal.aborted)return
 const history=structuredClone(job.items),rows=structuredClone(job.cfg.board.rows)
 let acted
 const notes=[]
 try{
  if(nextAction(job)){
   opts.status?.('补验实际使用结果')
   try{
    const file=await makeAction(opts)
    if(file&&!signal.aborted)acted=await actionTrial(opts,file)
   }catch(e){if(!signal.aborted)notes.push('动作补验未完成。'+e.message.slice(0,100))}
  }
  if(signal.aborted)throw Error('终审已取消')
  opts.status?.('终审六张成图与商品原片')
  const first=await finalView(opts,job.items)
  const report=job.release20={notes,first,replaced:[],original:history.map(x=>x.file)}
  await repairProofs(opts,first,acted)
  if(signal.aborted)throw Error('终审已取消')
  for(const [i,item]of job.items.entries()){
   const prior=item.review,replaced=report.replaced.includes(i)
   const {state,reason}=replaced?report.second.rows[i]:first.rows[i]
   const ok=replaced||resolveEvidence(item,{state})
   const final=ok?'相符':state==='重做'||/重做/.test(prior)?'需重做':'待核'
   const text=!ok&&state==='相符'?prior+'。此次观察为'+reason:reason
   item.final20={prior,state:final,reason:text,sha:sha(path.join(base,item.file)),replaced}
   item.review=final+' · '+text
   if(final!=='相符')item.unknown=true
  }
 }catch(e){
  job.items.splice(0,job.items.length,...history)
  job.cfg.board.rows=rows
  delete job.release20
  throw e
 }
}

// An earlier explicit identity veto cannot be erased by a later, more permissive
// reading. Request a new source-based layout, then inspect those actual pixels.
export async function settleDoubts(opts){
 await replaceDoubts(opts,false)
 await resolveFacts(opts)
}
export async function resolveFacts(opts){
 if(!opts.job.release20?.doubts)return
 await replaceDoubts(opts,true)
}
async function replaceDoubts(opts,factual){
 const key=factual?'facts':'doubts'
 const {job,base,signal,run}=opts
 const r=job.release20
 if(!r||r[key]||signal.aborted||!enabled(job))return
 const ids=job.items.flatMap((it,i)=>it.final20?.state!=='相符'&&!shots(job.cfg)[i].silent&&!shots(job.cfg)[i].white?[i]:[])
 if(!ids.length)return
 const reasons=ids.map(i=>({图位:i+1,问题:job.items[i].review,...(factual?{上次静物稿:r.doubts.proposed[i]?.fix,复验意见:r.doubts.second?.rows[i]?.reason}:{})}))
 const files=[job.refs[0],...job.items.map(t=>t.file)].map(f=>path.join(base,f))
 const before=files.map(sha)
 if(before[0]!==r.first.hashes[0]||job.items.some((it,i)=>before[i+1]!==it.final20.sha))throw Error('存档与当前文件不符')
 const {answer}=await run({cwd:base,files,signal,copy:true,prompt:inspectionPrompt(job,false)+
  '以下补充要求优先。前次复核仍有疑点，须换成原片的未改动静物图，不能直接放行旧图。'+JSON.stringify(reasons)+'。请为每个有疑点的图位给出全新静物替代文案，state保留待核或重做，fix必须有head和sub。以图1能证明的实物特点解释具体好处，标题不能重复，头图含品名，选购图给明确比较方法。第四格会用原片配环境分开展示，说明生活中的选择依据，不能声称动作已经发生。其他格只复核原图，fix设为null。'+
  (factual?'最后一次静物复排，以下规定覆盖前面有关好处与动作的要求。根据上次静物稿复验意见重写，文案只写原图直接可见的两个形态事实，禁止效果、感觉、使用动作、功能推断和优劣比较。第四格原片单独展示，标题为原片可见的局部特点，副句补充原片另一个外观事实。':'')})
 const proposed=parseInspection(answer)
 if(signal.aborted||files.some((f,i)=>sha(f)!==before[i]))return
 const copy=structuredClone(job)
 copy.release20.replaced=[]
 delete copy.release20.second
 const first={rows:proposed.map((v,i)=>ids.includes(i)?v:{...v,fix:null})}
 await repairProofs({...opts,job:copy},first,null,factual?'facts20':'resolve20')
 if(signal.aborted||files.some((f,i)=>sha(f)!==before[i]))return
 const report=r[key]={ids,reasons,proposed,replaced:[],second:copy.release20.second}
 for(const i of copy.release20.replaced){
  const item=copy.items[i],digest=sha(path.join(base,item.file)),verdict=report.second.rows[i]
  if(!ids.includes(i)||digest!==report.second.hashes[i+1]||verdict.state!=='相符')continue
  item.final20={prior:job.items[i].review,state:'相符',reason:verdict.reason,replaced:true,sha:digest}
  item.review='相符 · '+verdict.reason
  job.items[i]=item;job.cfg.board.rows[i]=copy.cfg.board.rows[i];report.replaced.push(i)
  if(!r.replaced.includes(i))r.replaced.push(i)
 }
}

// A visible touch can still be a staging gesture. Keep that accepted shot
// unless a new action passes the source, whole set and final outcome checks.
export function stagingOnly(job){
 if(!enabled(job)||!job.release20||job.release20.core||!allowsPeople(job.cfg)||!supportsStory(job.cfg.board))return false
 const s=shots(job.cfg),i=s.findIndex(t=>!t.white)+3,it=job.items[i]
 if(s[i].silent||!it.live?.use||it.live.file!==it.file||it.usage20||it.protectedLayer?.verified||
    job.items.some(t=>t.final20?.state!=='相符'))return false
 return it.file==='buyer-touch.png'||/就位|就绪|挪|朝着|往里推|擦去|握住|手握|靠边|腾出|放到旁|对准|摆好|移开|靠近|摆在|比一比|旁边/.test(it.copy||'')
}
// A fallback still is not a successful interaction. Give verified V5.21 sets
// one bounded retry, with exactly the same evidence and whole-set checks.
export function staticUse(job){
 if(!enabled(job)||!job.art21||job.card21||!job.release20||job.release20.core||
    job.cfg.board.campaign.visual.studio!==21||!allowsPeople(job.cfg)||!supportsStory(job.cfg.board))return false
 const s=shots(job.cfg),i=s.findIndex(t=>!t.white)+3,it=job.items[i]
 return !!(it?.scene&&!s[i].silent&&!it.live?.use&&!it.protectedLayer?.verified&&
  /^(?:(?:safe20|resolve20|facts20)-[34]|0[45]-(?:review|scene))\.png$/.test(it.file)&&
  job.items.every(t=>t.final20?.state==='相符'))
}
export function stillPrompt(job){
 const i=shots(job.cfg).findIndex(t=>!t.white)+3,it=job.items[i]
 return outcomePrompt(job.cfg)+'本轮从静物回退图重新拍摄，必须改变先前失败的接触方式。使用非惯用手的指腹从侧面轻触无标边缘，另一手完成真实用途。可改变人物站位，不改变商品方位。手绝不覆盖紧固件、标志或独特纹理，人体与双手自然相连。拒绝假动作，不添加未证实的开口和内部。直接展示一个已发生结果。只在最上方安全区域放两行中文，绝不复用操作页的措辞。'+JSON.stringify({避免重复:job.items.map(t=>t.copy),失败点:job.release20.first.rows[i].reason,此前疑点:it.usage20?.reason,原片提示:job.cfg.board.campaign.visual.result})
}
export async function restoreUse(opts){
 if(!staticUse(opts.job))return
 return strengthenUse(opts,true)
}
export function useVeto(verify,conflict){
 const reasons=verify.rows.flatMap((v,k)=>v.state==='相符'?[]:['图 '+(k+1)+' '+v.state+' · '+v.reason])
 if(!verify.core)reasons.push('未核实直接接触和核心用途结果')
 if(conflict)reasons.push('候选文案与其他图位冲突')
 return reasons.join('。')
}
export async function strengthenUse(opts,still=false){
 const {job,base,signal,run}=opts
 if(signal.aborted||!(still?staticUse(job):stagingOnly(job)))return
 const i=shots(job.cfg).findIndex(s=>!s.white)+3,it=job.items[i]
 const file='core-use.png',dest=path.join(base,file),src=path.join(base,job.refs[0])
 const intact=()=>sha(src)===job.release20.first.hashes[0]&&job.items.every(t=>sha(path.join(base,t.file))===t.final20.sha)
 if(!intact())throw Error('使用结果复查前文件发生变化')
 const rec=job.release20.core={file,prior:it.file,use:false,reason:'未通过用途复查'}
 if(!fs.existsSync(dest)){
  const {image}=await run({cwd:base,files:[src],signal,prompt:still?stillPrompt(job):outcomePrompt(job.cfg)+
   '补拍要求优先。前稿仅有准备动作：'+it.copy+'。本次必须展示商品本身的核心用途正在实现。纸盒从原有抽口拉出纸巾，茶壶有茶水从原嘴流入杯，杯中有饮品，垃圾桶的原有开口已投入废纸，支架上有被托住的物件。只选适合本款且原片明确允许的动作，严禁为此加孔、移盖、拼装未验证的部件、改变数量或遮挡商标。道具不能写成随附。'})
  if(signal.aborted)return
  fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 }
 const candidate=structuredClone(job)
 const acted=await actionTrial({...opts,job:candidate},file)
 Object.assign(rec,candidate.items[i].usage20,{use:false})
 if(!acted||signal.aborted)return
 rec.reason='候选须在终审证明核心用途'
 const verify=rec.verify=await finalView({...opts,job:candidate},candidate.items,'core')
 if(signal.aborted||!intact()||sha(dest)!==rec.sha||verify.hashes[i+1]!==rec.sha)throw Error('使用结果复查中断或文件改变')
 const veto=useVeto(verify,copyConflicts(job.cfg,candidate.items).length)
 if(veto){
  rec.reason=veto
  return
 }
 const chosen=candidate.items[i]
 chosen.final20={prior:it.review,state:'相符',reason:verify.rows[i].reason,sha:rec.sha,replaced:true}
 chosen.review='相符 · '+chosen.final20.reason
 job.items[i]=chosen
 job.cfg.board.rows[i]=candidate.cfg.board.rows[i]
 rec.use=true;rec.reason=chosen.final20.reason
 if(!job.release20.replaced.includes(i))job.release20.replaced.push(i)
}

export function disputedUse(job){
 const a=job.release20?.core,v=a?.verify
 return !!(enabled(job)&&v&&!a.use&&!a.recheck&&!v.core&&v.rows.length===6&&v.rows.every(r=>r.state==='相符')&&
  a.verdict?.use&&a.verdict.identity&&a.verdict.outcome&&a.verdict.contact&&evidenceGain(a.before,a.after)&&
  job.items.every(t=>t.final20?.state==='相符'))
}
export async function settleUse({job,base,signal,run,check=checkFile}){
 if(signal.aborted||!disputedUse(job))return
 const i=shots(job.cfg).findIndex(s=>!s.white)+3,it=job.items[i],a=job.release20.core
 const dest=path.join(base,a.file),src=path.join(base,job.refs[0]),old=path.join(base,it.file)
 const intact=()=>a.prior===it.file&&a.file==='core-use.png'&&sha(src)===a.verify.hashes[0]&&
  sha(dest)===a.sha&&a.sha===a.verify.hashes[i+1]&&job.items.every((t,k)=>{
   const h=sha(path.join(base,t.file))
   return h===t.final20.sha&&(k===i||h===a.verify.hashes[k+1])
  })
 if(!intact())throw Error('用途复核与存档不符')
 const {head,sub}=a.verdict,report=check(dest,job.cfg,false)
 if(report.unknown||!report.size||report.problems.length||!offerAllowed(job,i,{head,sub},false))return
 const trial={...it,...report,file:a.file,previous:it.file,copy:head+'／'+sub,live:{...a.verdict,file:a.file},layout:false,unknown:false,frame:'核心使用结果 · 生成示意'}
 if(copyConflicts(job.cfg,job.items.map((v,k)=>k===i?trial:v)).length)return
 a.recheck=[];a.reason='用途判断有分歧，保留前稿'
 for(const reverse of [false,true]){
  const files=reverse?[src,dest,old]:[src,old,dest]
  const {answer}=await run({cwd:base,signal,files,copy:true,prompt:guard+
   '只做独立使用证据核验。图1实物原片。图2、3两张候选分别看原标、开孔、比例和五金是否一致，人物是否真正接触商品，是否看到商品本身用途已完成的结果。仅定位、移动、手拿其他物品、展示、握持、准备、比对或擦台面都不能算完成。核对画面物理真实性和文字。看不准填false。按图2、3顺序只返回JSON {"rows":[{"identity":true,"contact":true,"result":true,"truthful":true,"why":"直接可见证据"}]}，严格两条。'})
  const {rows}=result(answer)
  if(signal.aborted||!intact())throw Error('用途复核期间文件变更或已取消')
  if(!Array.isArray(rows)||rows.length!==2)throw Error('用途核验顺序不完整')
  const v=rows[reverse?0:1]
  a.recheck.push({reverse,rows})
  if(!['identity','contact','result','truthful'].every(k=>v?.[k]===true)||typeof v.why!=='string'||!v.why.trim())return
 }
 const reason=a.recheck.map(({rows,reverse})=>rows[reverse?0:1].why).join('。')
 trial.final20={prior:it.review,state:'相符',reason,sha:a.sha,replaced:true}
 trial.review='相符 · '+reason
 a.use=true;a.reason=reason
 job.items[i]=trial
 Object.assign(job.cfg.board.rows[i],{head,sub,tag:''})
 if(!job.release20.replaced.includes(i))job.release20.replaced.push(i)
}
