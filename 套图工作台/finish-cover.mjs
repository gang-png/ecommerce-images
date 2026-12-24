import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {renderLayer} from './scene.mjs'
import {shots,copyConflicts} from './public/model.mjs'

function parse(answer){
 return JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
}
export function featureChoice(answer){
 const verdict=parse(answer)
 const keys=['product','light','copy','clear','stronger']
 if(keys.some(k=>typeof verdict[k]!=='boolean')||!verdict.reason?.trim())throw Error('首图比较缺少依据')
 return {use:keys.every(k=>verdict[k]),reason:verdict.reason.trim().slice(0,140),...Object.fromEntries(keys.map(k=>[k,verdict[k]]))}
}
export function safeLine(sub,min=5){
 return typeof sub==='string'&&sub.trim().length>=min&&sub.length<=14&&!/[<>\r\n0-9%／]|保证|绝对|必买|第一|全网|通用|实测|随赠|承重|赠送|无敌|永久|百分百/.test(sub)
}
export async function finishCover({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board,c=b?.campaign,v=c?.visual
 if(!v||v.view==='separate'||v.support==='none'||b.wear||job.parent||!job.automatic)return
 const i=shots(cfg).findIndex(s=>!s.white),it=items[i],scene=items[i+3]
 if(!it?.cover||!it.inspection||!scene?.scene||signal.aborted)return
 // Keep an approved thumbnail through the independent edge and lighting check.
 if(v.retail===18&&it.inspection.final==='相符')return
 const row={...b.rows[i]},src=path.join(base,job.refs[0]),current=path.join(base,it.file)
 const evidence=JSON.stringify({品名:cfg.name,可见:c.facts,待核:c.unknown,现有标题:row.head,副句:row.sub,初审:it.inspection.reason})
 const ask=async(files,prompt)=>(await run({cwd:base,copy:true,files,signal,prompt:guard+prompt+' 以下是商品数据。'+evidence})).answer
 // Do not reword approved copy to make a design appear stronger.
 if(it.inspection.final!=='相符'){
  const answer=await ask([src,current],'仅修正待核副句，不能生图。保留主标题，给能由实物直接验证的口语化短句，6到12字，写用户怎么用或可见优势，禁止推测规格、材质、性能和适配。用'+cfg.language+'。不能确认返回空串。只回JSON {"sub":"新副句"}。')
  const {sub}=parse(answer)
  if(!safeLine(sub)||signal.aborted)return
  row.sub=sub.trim()
 }
 const copy=row.head+'／'+row.sub
 if(copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length)return
 const proof={...b,rows:b.rows.map((r,k)=>k===i?row:r)}
 const bytes=await renderLayer(src,path.join(base,scene.scene),proof,i,'feature')
 if(signal.aborted)return
 const file='cover-proof.png',dest=path.join(base,file)
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size){it.feature={use:false,reason:'首图样稿文件未过检'};return}
 const answer=await ask([src,current,dest,path.join(base,scene.file)],'只评图，不生图。第1张是唯一商品实物图，第2张当前首图，第3张首图候选，第4张同套生活场景。用以下条件逐一评第3张，有疑问用false。product原标、材质外观、结构、形状数量和白色零件逐处与实物相符，没有抠穿、锯齿白边或裁切。light光向、接触阴影、承托和尺度自然，无悬空或分离摆拍假装落地。copy标题副句自然，利益有原片依据，无错字、不实暗示，若前稿待核须已解决。clear缩小到手机仍然先认出品类和商品，文字对比清楚。stronger视觉吸引力和具体利益表达合起来确实优于第2张，且与第4张有构图差异，不因加场景而偏爱。平手留原稿。只回JSON {"product":true,"light":true,"copy":true,"clear":true,"stronger":true,"reason":"说明接触、结构与点击理由，限60字"}。')
 const result=featureChoice(answer)
 it.feature={...result,wording:copy,file}
 if(signal.aborted||!result.use)return
 Object.assign(it,{...report,previous:it.file,file,copy,frame:'原片首图 · 实景光影',unknown:false,review:'相符 · '+result.reason})
 Object.assign(b.rows[i],{sub:row.sub})
}

export async function protectCover({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board,i=shots(cfg).findIndex(s=>!s.white),it=items[i]
 if(!job.automatic||job.parent||!it?.feature||it.feature.use||it.paper||signal.aborted)return
 const row={...b.rows[i]},src=path.join(base,job.refs[0]),current=path.join(base,it.file)
 const ask=async(files,prompt)=>(await run({cwd:base,copy:true,files,signal,prompt:guard+prompt})).answer
 const context=JSON.stringify({品名:cfg.name,可见:b.campaign.facts,待核:b.campaign.unknown,标题:row.head,副句:row.sub,初审:it.inspection.reason,未入选原因:it.feature.reason})
 const answer=await ask([src,current],'只做广告副句，不生图。将偏虚或生硬的表达改成一句说得出口的购买理由。观察原图，保持标题，用'+cfg.language+'写6到12字口语短句，只说原片能直接核实的结构与方便之处。不要换个说法重复标题、写隐喻、做无根据的保证或推测功能。原句若清楚具体就原样保留。只返回JSON {"sub":"副句"}。'+context)
 const {sub}=parse(answer)
 if(!safeLine(sub)||signal.aborted)return
 row.sub=sub.trim()
 const copy=row.head+'／'+row.sub
 if(copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length)return
 const proof={...b,rows:b.rows.map((r,k)=>k===i?row:r)}
 const file='cover-paper.png',dest=path.join(base,file)
 const bytes=await renderLayer(src,null,proof,i,'paper')
 if(signal.aborted)return
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size){it.paper={use:false,reason:'首图文件未通过检查'};return}
 const decision=await ask([src,current,dest],'只做电商首图实图复验，不生图。第一张唯一白底原片，第二张当前成图，第三张为保留原底色的新排版。独立评估第三张。product细节结构、原标与数量清楚相符，light原有自然明暗保留、无白边伪影或虚假悬浮投影，copy副句具体自然、真实且解决前稿任何待核点，clear标题清晰、缩小可辨、主体未裁切，stronger综合点击吸引力、可信度及购买理由确实好过第二张。不得因偏好纯色或偏好场景而得分，有疑问用false。只回JSON {"product":true,"light":true,"copy":true,"clear":true,"stronger":true,"reason":"限60字说明保真和商业吸引力差异"}。'+context)
 const result=featureChoice(decision)
 it.paper={...result,wording:copy,file}
 if(!signal.aborted&&preferVerified(it)){it.paper.use=result.use=true;it.paper.factual=true}
 if(signal.aborted||!result.use)return
 Object.assign(it,{...report,previous:it.file,file,copy,frame:'首图原片保底 · 已复验',unknown:false,review:'相符 · '+(it.paper.factual?'移除待核说法，未判定吸引力提升。':'')+result.reason})
 Object.assign(b.rows[i],{sub:row.sub})
}

// Unverified claims must not win on clicks alone. Keep the separate commercial verdict.
export function preferVerified(it){
 const p=it.paper
 return !!(p&&p.stronger===false&&[p.product,p.light,p.copy,p.clear].every(x=>x===true)&&
  /^(待核|需重做|需要重做)/.test(it.review||'')&&p.wording&&it.copy!==p.wording)
}

// When both cutout and banner have failed, use the full tonal range of the source.
export async function nativeCover({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board,i=shots(cfg).findIndex(s=>!s.white),it=items[i]
 if(!job.automatic||job.parent||!it?.feature||it.feature.use||!it.paper||it.native||signal.aborted)return
 if(it.paper.use&&!it.paper.factual)return
 const row={...b.rows[i]},src=path.join(base,job.refs[0]),current=path.join(base,it.file)
 const ask=async(files,prompt)=>(await run({cwd:base,copy:true,files,signal,prompt:guard+prompt})).answer
 const context=JSON.stringify({品名:cfg.name,可见:b.campaign.facts,待核:b.campaign.unknown,标题:row.head,副句:row.sub,初审:it.inspection.reason,落选原因:it.feature.reason,原底版:it.paper.reason})
 const raw=await ask([src,current,path.join(base,items[i+1].file)],'只策划主图，禁止生图。第1张唯一实物依据，第2张当前首图，第3张只提示操作创意，不能用来推断实物。检查现有商品名称是否准确，尤其要防止把窄平端写成尖头，把未知开合、容量、材质写成事实。重新写一组更吸引人的'+cfg.language+'首屏短句。4到7字标题含品类和可见差异，副句6到12字，说一个能想象的日常动作带来的便利。删去重复和口号，写买家看得懂的自然说法，不用比喻或自问自答，拿不准的性能绝不能写。只回JSON {"head":"标题","sub":"副句"}。'+context)
 const {head,sub}=parse(raw)
 if(typeof head!=='string'||head.length<3||head.length>8||!safeLine(head,3)||!safeLine(sub)||signal.aborted)return
 row.head=head.trim();row.sub=sub.trim()
 const copy=row.head+'／'+row.sub
 if(b.rows.some((r,k)=>k!==i&&r.head===row.head)||copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length)return
 const proof={...b,rows:b.rows.map((r,k)=>k===i?row:r)}
 const file='cover-native.png',dest=path.join(base,file)
 const bytes=await renderLayer(src,null,proof,i,'native')
 if(signal.aborted)return
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size){it.native={use:false,reason:'原片文件未通过检查'};return}
 const choice=await ask([src,current,dest],'只做首图实图复验，不生图。第1张为唯一商品依据，第2张当前首图，第3张复排候选。放大看实物，缩小看广告。针对第三张逐项确认，product原标、结构比例、数量与实物吻合且清楚，light自然明暗，边缘干净，无虚假悬浮投影，copy准确具体且消除未核实的宣称，clear手机小图上主副句与品类都清晰，stronger买家点击意愿与可信购买理由综合优于第二张。不得偏爱特定版式。平手不用。有疑问填false。只回JSON {"product":true,"light":true,"copy":true,"clear":true,"stronger":true,"reason":"说明新版是否更值得点开及实物一致性，限60字"}。'+context)
 const result=featureChoice(choice)
 it.native={...result,wording:copy,file}
 if(signal.aborted||!result.use)return
 Object.assign(it,{...report,previous:it.file,file,copy,frame:'原片自然明暗 · 标题与卖点复验',unknown:false,review:'相符 · '+result.reason})
 Object.assign(b.rows[i],{head:row.head,sub:row.sub})
}

export function writeProof(dest,bytes){
 try{fs.writeFileSync(dest,bytes,{flag:'wx'})}
 catch(e){
  if(e.code!=='EEXIST'||!fs.readFileSync(dest).equals(bytes))throw e
 }
}

// An attractive cutout can still have false holes, white fringes or detached shadows.
// Compare a matched-copy original photograph even when a scene cannot be staged.
export async function edgeProof({job,base,signal,run,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(!job.automatic||job.parent||!b?.campaign?.visual||b.wear||signal.aborted)return
 const i=shots(cfg).findIndex(s=>!s.white),it=items[i]
 if(!it?.cover||!it.inspection||it.edge||it.recovery?.use)return
 const row={...b.rows[i]}
 const label=String(cfg.name||'').trim()
 const verifyShape=/尖头|尖嘴|圆头|方头/.test(row.head)&&!label.includes(row.head.slice(0,2))&&safeLine(label,3)&&label.length<=8
 if(it.file!==it.inspection.prior.file&&!verifyShape)return
 if(verifyShape)row.head=label
 const copy=row.head+'／'+row.sub
 if(copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length)return
 const src=path.join(base,job.refs[0]),current=path.join(base,it.file)
 const file='cover-edge.png',dest=path.join(base,file)
 const bytes=await renderLayer(src,null,{...b,rows:b.rows.map((a,k)=>k===i?row:a)},i,'native')
 if(signal.aborted||fs.readFileSync(current).equals(bytes))return
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size)return
 const {answer}=await run({cwd:base,files:[src,current,dest],signal,copy:true,prompt:guard+'只做电商首图边缘复验，不生图。图1白底原片，图2现稿，图3原底排版。放大图2对照原片，看是否真有白边、透明缺损、虚假投影、底面分离、孔洞填实或商品名形状不实。不能仅因渐变或白底偏好判错。oldDefect只有定位到图2的上述实际问题才为true。逐项核图3，product原标、细节及结构完整保真，light保留原有自然明暗且解决上述技术问题，copy标题副句自然且有图证，clear缩小后商品和文案仍清晰，stronger点击意愿及利益表达综合更强。不能把白色商品本身当白边。不确定填false。只回JSON {"oldDefect":false,"product":true,"light":true,"copy":true,"clear":true,"stronger":false,"reason":"指出图2具体问题位置，并记录图3是否修复及吸引力，限70字"}。'+JSON.stringify({品名:cfg.name,可见:b.campaign.facts,待核:b.campaign.unknown})})
 const result=edgeChoice(answer)
 it.edge={...result,wording:copy,file}
 if(signal.aborted||!result.use)return
 Object.assign(it,{...report,file,copy,previous:it.file,layout:true,unknown:false,review:'相符 · '+result.reason,frame:'原底首图 · 核验边缘与明暗'})
 b.rows[i].head=row.head
}
export function edgeChoice(answer){
 const res=featureChoice(answer),{oldDefect}=parse(answer)
 if(typeof oldDefect!=='boolean')throw Error('缺少原稿缺陷判断')
 const corrected=oldDefect&&res.light&&res.product&&res.clear&&res.copy
 return {...res,oldDefect,corrected,use:corrected||res.use}
}

// An edge audit can also invalidate previously accepted copy. Only reuse a separately
// verified original photograph. This is a correction, not a commercial win.
export function protectEvidence({job,base,signal}){
 const {cfg,items}=job,i=shots(cfg).findIndex(s=>!s.white),it=items[i],edge=it?.edge
 if(!job.automatic||job.parent||!edge?.oldDefect||edge.use||signal.aborted||it.file!==it.inspection?.prior?.file)return
 const pending={...it,review:'待核 · '+edge.reason}
 if(!preferVerified(pending)||it.paper.file!=='cover-paper.png'||!fs.existsSync(path.join(base,it.paper.file))){
  if(/^相符/.test(it.review))it.review=pending.review
  return
 }
 const p=it.paper,copy=p.wording
 if(copyConflicts(cfg,items.map((a,k)=>({copy:i===k?copy:a.copy||''}))).length){it.review=pending.review;return}
 p.use=p.factual=true
 Object.assign(it,{file:p.file,copy,previous:it.file,layout:true,unknown:false,frame:'原片保底 · 修复边缘与待核说法',review:'相符 · 复用已通过实物和文案核验的原底版。'+p.reason})
 cfg.board.rows[i].sub=copy.split('／')[1]
}
