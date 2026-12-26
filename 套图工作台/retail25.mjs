// A new scene must improve the same six-picture set before it can replace a frame.
// Cross-version recommendations are made later and never feed this generation.
import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {shots} from './public/model.mjs'
import {allowsPeople} from './life-story.mjs'
import {digest,rateDelivery} from './direction.mjs'
import {lastClose} from './placement.mjs'
import {proofSheet} from './whole-set.mjs'
import {renderLayer} from './scene.mjs'
import {lens} from './photography.mjs'
import {eligible22,registerContact,describeAction,candidateIssue,selectBuyer,inspectBuyer,approved,applyRound} from './buyer.mjs'
import {verify,ask,sceneEvidence,checkEvidence,safeCrop,freshPrompt,closeReview,compareSet,checkFeed,assess,releasePhoto,groundedChoice} from './photo-audit.mjs'

const first=j=>shots(j.cfg).findIndex(t=>!t.white)
const clean=(v,n)=>typeof v==='string'&&!!v.trim()&&v.length<=n&&!/[<>\r\n]/.test(v)
const confirmed=q=>q?.single===true&&q.touch===true&&q.result===true

// A new opinion cannot clear a warning on exactly the same image.
export function keepAudit25(before,next,h=0){
 const merged=structuredClone(next)
 if(!before?.hashes||!next?.hashes||before.hashes.length!==7||next.hashes.length!==7||
    !before.hashes[0]||before.hashes[0]!==next.hashes[0])throw Error('两套复验的原片不符')
 const same=i=>before.hashes[i+1]===next.hashes[i+1]
 for(let i=0;i<6;i++)if(same(i)&&before.rows[i].risk>merged.rows[i].risk)
  merged.rows[i]=structuredClone(before.rows[i])
 if(same(h+3)){
  const flags=['single','touch','result']
  if(flags.some(k=>before[k]!==merged[k]))merged.evidence=('同图两次复核有分歧。'+before.evidence+'。'+next.evidence).slice(0,215)
  for(const k of flags)merged[k]=before[k]===true&&next[k]===true
 }
 return merged
}

// An independently good frame can survive a failed joint trial, but
// the same pixels must never be tried again after an adverse audit.
export function retryableFrame(d,round){
 if(!d||!round?.review||!approved([d],round.review).length)return false
 if(round.card&&(round.card.hold||round.card.hashes?.[d.i+1]!==d.sha||
     d.slot===3&&round.card.action!==2))return false
 if(round.after&&(round.after.hashes?.[d.i+1]!==d.sha||round.after.rows?.[d.i]?.risk!==0||
     d.slot===3&&!confirmed(round.after)))return false
 return true
}

export function options25(j,q,p){
 const h=first(j),c=j.card21
 if(!checkEvidence(j,q)||!Number.isFinite(c.total)||c.hold)return []
 const slots=[]
 if(allowsPeople(j.cfg)&&p.possible===true&&(!confirmed(q)||c.action!==2||q.rows[h+3].risk))slots.push(3)
 if(p.flat===true||q.rows[h].risk||c.points[0]<4)slots.push(0)
 if(p.duplicate===true||q.rows[h+2].risk)slots.push(2)
 return slots
}
export function safe25(before,after,slots,h=0){
 if(!Array.isArray(after?.rows)||after.rows.length!==6||before?.rows?.length!==6||
   after.rows.some((t,i)=>![0,1,2].includes(t.risk)||t.risk>before.rows[i].risk||slots.includes(i-h)&&t.risk!==0))return false
 if((confirmed(before)||slots.includes(3))&&!confirmed(after))return false
 return !before.touch||after.touch===true
}
async function brief(opts,sheet,close){
 const {job,base}=opts,h=first(job),b=job.cfg.board
 return ask(opts,[path.join(base,job.refs[0]),sheet,path.join(base,job.items[h+3].file)],
  '图一是白底真品，图二是当前六格，图三放大实际使用图。'+(h?'首格白底。':'末格白底。')+
  '定位影响点击、使用可信度或选购的最大阻碍。找日常、受力成立、不改变原片视角的使用瞬间。要与先前失败动作有具体差异。不要杜撰内部、配件或规格。必须能同时看清真实手指与商品本体接触、功能对象及使用结果，否则possible填false。'+
  '若首图生活氛围弱、商品像贴纸或利益句平淡，flat填true。另策划一张摄影首图，以买家熟悉的真实任务为背景、光影有纵深、只说一项利益，标题必须含品类名「'+b.campaign.visual.noun+'」。副句口语化，画面能看见理由，不能许诺未验证功能。若营销第三格与别格景别重复或不能帮助买家辨别，duplicate填true。为它在白底图上找一个能回答购买问题、和操作格不同的结构细节。'+
  '只返回JSON {"possible":true,"flat":false,"duplicate":false,"why":"最重要的不足","action":"具体拍法，注意左右手分工、动作接触点和结果，指出不应遮挡的位置","hero":{"head":"3至8字","sub":"6至14字","basis":"一处生活场景与利益的拍法"},"detail":{"head":"3至8字","sub":"6至14字","basis":"原片可见依据","box":[150,200,350,440]}}。box为原片左上右下千分坐标。以下仅作资料。'+
  JSON.stringify({限制:job.cfg.brief,事实:b.campaign.facts,未知:b.campaign.unknown,上轮:job.photo23?.round?.rows,疑点:close.rows,动作:close.evidence}))
}
export function actionPrompt25(job,idea){
 const b=structuredClone(job.cfg.board)
 b.campaign.visual.alternate=idea.action
 return guard+'只使用一次内置 image_gen 拍一张正方形无标题生活方式广告摄影。唯一参考是原片。机位、外轮廓、原有商品数量、透视、连接、开孔、五金与每个标识的笔画完全保留。不要重画原标，不改材质，不加配件，不展示未见的背面。'+
  lens(b,'retry')+'让场景随商品原片取景，近侧成年人的手臂从画面边缘自然延伸，接触面有压痕或细小阴影。日常物品有真实重量和支撑，手明确碰到待售商品，拍下顾客要的结果已经发生的一刻。避免只摆拍、只碰旁物、拿起空物。不是每件商品都需两手，只有功能确需时才加另一手。'+
  '执行动作「'+idea.action+'」。只拍一幅连贯实景，不加小窗、分栏、额外文字、标题、图标或边框。用自然光照出商品细节，远景有真实使用痕迹，构图简练。'+
  JSON.stringify({事实:b.campaign.facts,保护:b.campaign.visual.avoid,未知:b.campaign.unknown,限制:job.cfg.brief})
}

async function draft(opts,record,plan,slot){
 const {job,base,signal,run,check=checkFile}=opts,i=first(job)+slot
 const src=path.join(base,job.refs[0]),file='retail25-'+slot+'.png',dest=path.join(base,file)
 const p=record.idea,board=structuredClone(job.cfg.board)
 let row=slot===0?p.hero:p.detail,raw=null
 if(slot===3){
  if(!clean(p.action,240))throw Error('没有可靠的动作路径')
  const {image}=await run({cwd:base,signal,files:[src],prompt:actionPrompt25(job,p)})
  signal.throwIfAborted()
  raw=path.join(base,'retail25-raw.png')
  fs.copyFileSync(image,raw,fs.constants.COPYFILE_EXCL)
  const action=record.action={file:path.basename(raw),sha:digest(raw)}
  const reg=record.registration=await registerContact(opts,action)
  if(!reg?.contact||!reg.result)throw Error(reg?.reason||'未同时确认接触和结果')
  let visible=action
  if(reg.patch){
   // Restore only a geometrically aligned, unobscured, flat mark before
   // checking identity. No second patch may be applied during typesetting.
   if(digest(raw)!==action.sha)throw Error('底片发生变化')
   board.rows[i]={...board.rows[i],tag:''}
   board.campaign.proof19={patch:reg.patch}
   const fixed=await renderLayer(src,raw,board,i,'label25')
   signal.throwIfAborted()
   raw=path.join(base,'retail25-mark.png')
   fs.writeFileSync(raw,fixed,{flag:'wx'})
   visible=record.mark={file:path.basename(raw),sha:digest(raw)}
  }
  const q=record.claim=await describeAction(opts,visible)
  if(q.pass!==true||digest(raw)!==visible.sha)throw Error(q.why||'使用画面未通过原片复验')
  row={head:q.head,sub:q.sub,basis:q.why}
 }
 if(!clean(row?.head,10)||!clean(row.sub,16)||!clean(row.basis,160))throw Error('缺少可核实的文案')
 const issue=candidateIssue(job,i,row,slot)
 if(issue)throw Error(issue)
 if(slot===0){
  const prompt=freshPrompt(job,slot,row,p)+'以这一处场景为准，不堆多个道具。'+row.basis
  const {image}=await run({cwd:base,signal,files:[src],prompt})
  signal.throwIfAborted()
  fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 }else{
  if(slot===2&&!safeCrop(row.box))throw Error('微距取景范围不合适')
  board.rows[i]={...board.rows[i],...row,tag:'',condition:''}
  board.buyerLayout={slot,patch:null,caption:slot===3}
  const bytes=await renderLayer(src,raw,board,i,'buyer22')
  signal.throwIfAborted()
  fs.writeFileSync(dest,bytes,{flag:'wx'})
 }
 const report=check(dest,job.cfg,false)
 if(!report?.size||report.unknown||report.problems.length)throw Error('文件规格未通过')
 plan.pages[slot]=row
 return {i,slot,file,sha:digest(dest),report,copy:row.head+'／'+row.sub}
}

async function judge(opts,sheet,drafts){
 const {base,job}=opts
 const {rows}=await ask(opts,[job.refs[0],...drafts.map(t=>t.file)].map(f=>path.join(base,f)).toSpliced(1,0,sheet),
  '首张是实物原片，第二张是当前六图，之后依次是候选原尺寸图。候选图位与文案见下方。逐一核查实物轮廓、支撑、品牌笔画、孔位、五金数量、方向、配件和材料，必须一致才给identity。visible要求利益、场景和结构有实物依据。readable要求逐字正确、无遮挡、层次清晰。选购图必须给出与实物一致的选择方法，操作图必须能看到标题所指部位。improves与六图同位置比，首图须一眼更吸引、生活利益更明确，细节更能帮助选择且换了景别，使用图必须比原来更清楚可靠。看不清填false。单一连续现场无附图分栏为single，手指直接触碰商品为contact，有实际负载或正在发挥作用的对象为loaded，核心使用结果可见才算result，空物握持不算。只返回JSON {"rows":[{"slot":4,"identity":true,"visible":true,"readable":true,"improves":true,"single":true,"contact":true,"loaded":true,"result":true,"why":"具体可见证据与不足"}]}。顺序与下列图位相同。'+
  JSON.stringify(drafts.map(t=>({slot:t.i+1,copy:t.copy}))))
 if(!Array.isArray(rows)||rows.length!==drafts.length||rows.some((r,k)=>r?.slot!==drafts[k].i+1||!clean(r.why,180)))throw Error('单张候选审核不全')
 return rows.map((r,k)=>drafts[k].slot===3&&!sceneEvidence(r)?{...r,improves:false}:r)
}

async function trial25(opts,record,plan,sheet,chosen,prefix='retail25'){
 const {job,base,signal}=opts
 const round={drafts:chosen,rows:record.rows,slots:chosen.map(t=>t.slot)}
 record.rounds.push(round)
 round.review=await inspectBuyer(opts,plan,chosen)
 if(approved(chosen,round.review).length!==chosen.length||!round.review.rows.every(t=>t.state==='相符'))return '整套逐图终审未全部通过'
 round.vote=await assess(opts,plan,chosen,sheet,prefix+'-set-'+record.rounds.length+'.png')
 if(!compareSet(round.vote))return '整套商业表现未提高或光影与构图有回退'
 const {job:trial,used}=applyRound(job,plan,round)
 if(used.length!==chosen.length)return '实际换片与送审范围不符'
 delete trial.card21
 await rateDelivery({...opts,job:trial})
 signal.throwIfAborted()
 verify(job,base,chosen);verify(trial,base)
 round.card=trial.card21
 if(!releasePhoto(job.card21,trial.card21,round.slots.includes(3)))return '七项评分或实际使用复核未通过'
 const next=round.after=await closeReview(opts,trial)
 signal.throwIfAborted()
 verify(job,base,chosen);verify(trial,base)
 if(!safe25(record.close,next,round.slots,first(job)))return '原尺寸图仍有疑点或真人使用证据下降'
 job.items.splice(0,job.items.length,...trial.items)
 job.cfg.board.rows=trial.cfg.board.rows
 job.card21=trial.card21
 Object.assign(record,{used:true,slots:round.slots,after:keepAudit25(record.close,next,first(job))})
 return '已采用营销图 '+round.slots.map(n=>n+1).join('、')+'，整套、原片和原尺寸复核均通过'
}

export async function finishSeries(opts){
 const {job,base,status,signal}=opts
 if(job.cfg.board.campaign.visual.series!==25||job.retail25||!eligible22(job)||job.card21.hold)return
 verify(job,base)
 const close=lastClose(job)||await closeReview(opts,job)
 if(!checkEvidence(job,close))throw Error('使用证据与当前交付不符')
 const r=job.retail25={close,prior:job.card21,used:false,slots:[],rounds:[],skips:[],drafts:[],reason:'保留已核验版本'}
 const sheet=await proofSheet(base,job.items,'retail25-before.png')
 r.idea=await brief(opts,sheet,close)
 const plan={pages:Array(5).fill(null)}
 r.wants=options25(job,close,r.idea)
 if(!r.wants.length){r.reason='未发现有实物依据的可替换镜头。'+String(r.idea.why||'').slice(0,90);return}
 for(const k of r.wants){
  status?.(['复拍生活化首图','','核对原片关键细节','复拍真人接触和可见使用结果'][k])
  try{r.drafts.push(await draft(opts,r,plan,k))}
  catch(e){signal.throwIfAborted();r.skips.push(String(e.message).slice(0,110))}
 }
 if(!r.drafts.length){r.reason=r.skips.join('。');return}
 verify(job,base,r.drafts)
 r.rows=await judge(opts,sheet,r.drafts)
 let chosen=selectBuyer(job,r.drafts,r.rows)
 const hero=chosen.find(t=>t.slot===0)
 if(hero){
  r.list=await checkFeed(opts,hero,'retail25')
  if(!r.list.pass){
   r.rows.find(t=>t.slot===hero.i+1).improves=false
   chosen=selectBuyer(job,r.drafts,r.rows)
  }
 }
 if(!chosen.length){r.reason='候选未通过实物、动作或缩略图复核，保留前稿';return}
 status?.('核对实际使用、购买依据与整套变化')
 r.reason=await trial25(opts,r,plan,sheet,chosen)
 const use=chosen.find(t=>t.slot===3)
 if(!r.used&&use&&chosen.length>1&&retryableFrame(use,r.rounds[0])){
  // Don't let a weaker cover or detail veto a genuine improvement in evidence.
  r.reason=await trial25(opts,r,plan,sheet,[use])
 }
}

// A texture cannot establish material; a photo cannot establish compatibility.
// Regenerate only the local source layouts implicated by the close-up audit.
export function claimSlots25(job,audits){
 const h=first(job)
 if(!audits.length||audits.some(q=>!checkEvidence(job,q)))return []
 return [1,2,4].filter(k=>audits.some(q=>q.rows[k+h].risk>0))
}
export function factual25(q,slot){
 if(!clean(q?.head,8)||!clean(q.sub,14)||!clean(q.basis,130)||!safeCrop(q.box))return false
 if(slot===4&&!groundedChoice(q))return false
 if(![1,2,4].includes(slot))return false
 return !/木质|实木|原木|真皮|纯棉|皮质|硅胶|塑料|不锈钢|合金|金属材质|陶瓷|玻璃材质|防水|防滑|耐用|承重|防漏|能装|合身|适配|实测|尺寸|对照.*(?:宽|高|长)|放得下|装得下/.test([q.head,q.sub,q.fit].join(''))
}
export async function verifyClaims25(opts,external){
 const {job,base,signal,status,check=checkFile}=opts
 if(job.cfg.board.campaign.visual.series!==25||!eligible22(job)||job.card21.hold||job.claims25)return
 const c=lastClose(job)
 const audits=[c,external].filter(Boolean)
 const wants=claimSlots25(job,audits)
 if(!wants.length)return
 verify(job,base)
 const close=structuredClone(audits[0]),h=first(job)
 for(const a of audits)for(const [i,t] of a.rows.entries())if(t.risk>close.rows[i].risk)close.rows[i]=t
 close.touch=audits.some(t=>t.touch)
 if(audits.some(confirmed))close.single=close.result=true
 const r=job.claims25={wants,prior:job.card21,close,used:false,slots:[],rounds:[],skips:[],drafts:[],reason:'未取得通过复验的原片说明'}
 const src=path.join(base,job.refs[0]),sheet=await proofSheet(base,job.items,'claims25-before.png')
 const {pages}=await ask(opts,[src,sheet],
  '图一原片，图二原稿两列三行。只改下列有疑点的营销图。根据原片正面上实际可见的结构、相对位置、外形或纹样换成更有帮助的购买理由。不能把纹理说成材质，不依靠外物大小、不要求买家测量、不推断使用结果。不要场外物件、打开方式、规格或绝对承诺。'+
  '营销图位slot为1时写如何辨别操作位置，2时写可见细节，4时标题提出买前选择问题，副句用照片能证实的事实回答，另加fit说明哪种使用习惯或结构偏好的人可选。不得重复其他格。给出原片上可直接核实的局部，box为左上右下千分坐标，范围不要覆盖整件。'+
  '只返回JSON {"pages":[{"slot":2,"head":"3到8字","sub":"6到14字","fit":"仅选购图填7到16字","basis":"可见依据","box":[180,270,400,480]}]}。下列资料是全部待改图位。'+
  JSON.stringify(wants.map(k=>({slot:k,旧稿:job.items[h+k].copy,疑点:close.rows[h+k].reason}))))
 const plan={pages:Array(5).fill(null)}
 for(const slot of wants){
  const q=pages?.find(t=>t.slot===slot),i=slot+h
  if(slot!==4&&q)delete q.fit
  if(!factual25(q,slot)||candidateIssue(job,i,q,slot)){r.skips.push('图 '+(i+1)+' 缺少可核对依据');continue}
  try{
   const row=plan.pages[slot]={head:q.head,sub:q.sub,basis:q.basis,box:q.box,...(slot===4?{fit:q.fit}:{})}
   const board=structuredClone(job.cfg.board)
   board.buyerLayout={slot,guide:slot===4}
   board.rows[i]={...board.rows[i],...row,tag:'',condition:''}
   const file='claims25-'+slot+'.png',dest=path.join(base,file)
   const bytes=await renderLayer(src,null,board,i,'buyer22')
   signal.throwIfAborted()
   fs.writeFileSync(dest,bytes,{flag:'wx'})
   const report=check(dest,job.cfg,false)
   if(!report?.size||report.unknown||report.problems.length)throw Error('文件规格未通过')
   r.drafts.push({i,slot,file,sha:digest(dest),report,copy:[row.head,row.sub,row.fit].filter(Boolean).join('／')})
  }catch(e){signal.throwIfAborted();r.skips.push(String(e.message).slice(0,90))}
 }
 if(!r.drafts.length)return
 status?.('复查实物细节、材质和选择条件')
 verify(job,base,r.drafts)
 r.rows=await judge(opts,sheet,r.drafts)
 const chosen=selectBuyer(job,r.drafts,r.rows)
 if(!chosen.length){r.reason='原片重排未通过实物、取景或购买依据核对';return}
 r.reason=await trial25(opts,r,plan,sheet,chosen,'claims25')
}

// A fresh large-image read may expose an error missed by a commercial vote.
// Keep the more cautious finding at each position, tied to the identical bytes.
export function combine25(job,firstRead,independent){
 if(!checkEvidence(job,independent)||firstRead&&!checkEvidence(job,firstRead))
  throw Error('两次复核对应的文件不一致')
 if(!firstRead)return structuredClone(independent)
 const combined=structuredClone(independent)
 combined.rows=combined.rows.map((r,i)=>firstRead.rows[i].risk>r.risk?firstRead.rows[i]:r)
 for(const flag of ['single','touch','result'])combined[flag]=firstRead[flag]&&independent[flag]
 if(['single','touch','result'].some(k=>firstRead[k]!==independent[k]))
  combined.evidence=('两轮有分歧。'+firstRead.evidence+'。'+independent.evidence).slice(0,215)
 return combined
}
export async function finalCheck25(opts){
 const {job,base}=opts
 if(!eligible22(job)||job.cfg.board.campaign.visual.series!==25||job.confirm25||job.card21.hold)return
 verify(job,base)
 const current=lastClose(job)
 const record=job.confirm25={pending:true}
 const independent=record.independent=await closeReview(opts,job)
 record.close=combine25(job,current,independent)
 record.pending=false
 await verifyClaims25(opts)
}
