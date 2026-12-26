import {lens} from './photography.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {denseArtwork,readChoice} from './in-context.mjs'

import {safeLine,writeProof} from './finish-cover.mjs'
import {renderLayer} from './scene.mjs'

export function allowsPeople(cfg){
 return !/(?:无人(?:物|像|出镜|场景)|(?:不(?:要|用|许|可|能)?|避免|禁止|拒绝|去掉).{0,5}(?:真人|人物|人像|模特|出镜|人脸)|(?:纯|仅|只要)静物|静物限定|no people)/i.test(cfg.brief||'')
}
export function supportsStory(board){
 const c=board?.campaign,v=c?.visual
 return !!(v?.story===17&&v.moment&&v.touch&&v.result&&!board.wear&&!denseArtwork(board))
}
export function storyPrompt(cfg,i,feedback=''){
 const v18=cfg.board.campaign.visual.retail===18
 const b=cfg.board,c=b.campaign,v=c.visual
 const retry=v18&&feedback&&(v.place===24?v.alternate:v.backup)
 return guard+lens(b,feedback?'retry':'use')+'只用内置image_gen一次，制作一张独立1:1真人使用场景广告。附件一是商品唯一外观依据。拍成一张自然的环境人像，真实使用中景，成年使用者上半身或侧脸、前臂和手连贯可见，视线或身体朝向任务，不看镜头。结合此场合选择合适的成年使用者和自然衣着，避免千篇一律的米色家居服与摆拍。人物在后景一侧，商品在前景另一侧占画宽约一半，身份特征清楚，完整，不能裁掉主要部件。真实地点以少量陈设交代，使用者的手必须在商品的明确部位真实发力且产生可见的结果。不让手只靠近，不用指点代替使用。动作优先于摆拍。若有小物，需看到物品已进入开口、落在托面或被夹住，而非悬空。小件与手掌保持真实相对尺寸，不为构图而放大商品。不得以性别刻板印象指定商品受众。禁止在未知部位开盖、造孔、添加不可见五金。原片视角、轮廓、颜色、方向、原标文字图案、压纹、扣件和数量完全保留。套组全部入镜，不能把支撑物当附件；分离视图的配件按物理常识单独放在台面上，不准凭空装配。镜头透视、桌面和商品接触阴影、握持皮肤受力及主光方向统一。不要拼贴、框线、第二个同款或缩略图。仅排两行'+cfg.language+'广告文案，标题约4到8字，副句6到14字。优先采用给出的标题和副句，若与真实动作不符，改成只说画面当下真实作用的短句。不能虚构数据、适配、性能或承诺。留出干净空间，文字与四边均留12%以上距离，字形清晰，色板与整套协调。完成后据实描述看到的接触点和画面的文案。'+
 (v.studio===21?'本轮必须拍核心功能已发生的那一刻。第二格已拍局部，第四格只用不同机位的中景。不能把摆好、挪位、清洁周围或手握空物当使用。收纳件要装入少量合适物品，提包应有离地、肩背或实际出行证据，夹具看见食物离开盘子，取纸看到纸穿过已有开口。动作符合原片结构与物理，不为表现功能添加开孔或改变标识。文案只写能直接看到的使用结果。':'')+
 (v.calibrate===20?'按原图相机的俯仰和商品朝向搭建环境，让人物迁就商品。商品全貌和原标面保留在镜头近侧，手从另一侧以指腹轻压无标边沿，真实皮肤接触与作用结果必须能同时辨认。先按物体尺度选人到相机的距离，手腕、肘、肩、头连成一个自然姿势。一个动作一个结果，不为展示添加容器、变形开口或造零件。现场物与售卖品材质不同，远离标识。背景有生活痕迹，接触处短暗影，投影沿台面由实到虚。':'')+
 (v18?'先锁定商品实际比例、易错部位和标识再安排手。不要把小件做成巨物。让人和商品在相近焦平面，机位贴近动作，手从侧后方进入，指肚自然压住远离商标、孔位的小段边缘，人物与前臂不能出框断开。小字区域与镜头尽量平行，商品位置留出看清原标的空间，不能为了展示手指扩大孔洞。画面中只说可见结果，禁止先后动作和第二只手的推断。'+(feedback?'重拍仅按原片另取低遮挡动作。舍弃前次构图，不要重画原标，标题和副句相应重写。':''):feedback?'附件二为落选稿，要改正下面列明的问题，有冲突一律以附件一为准。':'')+
 JSON.stringify({品名:cfg.name,资料:cfg.brief,可见:c.facts,未知:c.unknown,时刻:v.moment,触点:retry||v.touch,动作结果:retry?'仅描述新动作已经达成的可见结果':v.result,必须保留:v.avoid,机位:v.angle,环境色:v.surface,标题:b.rows[i].head,副句:b.rows[i].sub,避免重复近景:b.rows[i-2].head,主色:b.sales.ink,修正:feedback})
}

export function interactionVerdict(answer){
 const proof=readChoice(answer)
 const raw=JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
 const keys=['person','grounded','outcome','distinct']
 if(keys.some(k=>typeof raw[k]!=='boolean'))throw Error('缺少人物、落地、动作或镜头证据')
 return {...proof,...Object.fromEntries(keys.map(k=>[k,raw[k]])),use:proof.use&&keys.every(k=>raw[k])}
}
export function interactionJudge(cfg,i){
 const v=cfg.board.campaign.visual
 return guard+'只做严格的实图复核，禁止生图。图1为唯一实物，图2为当前场景页，图3是拟用的真实使用中景，图4为同一套的第二格近景。只评图3。identity要求外观、部件数量、形状朝向、金属件、原标文字与图案逐处相符。对照拉片相对织带的宽度、把手内空与主体的比例，不能为了手指穿过而扩大开口。不要用人物或场景掩盖失真。contact须见手指与实物本人接触，姿势可实现，无悬停、穿模或多指。person须见真人身体或侧脸与手臂自然相连，不只见孤手。grounded比例正常，商品有承托或被握住，透视阴影一致。outcome必须看得见动作效果，若文案仅说拿取，确实握牢或提起就可以。只在旁边摆弄无关物品不能通过。distinct要有环境中景且不重复图4特写。benefit生活便利看得懂，copy文字可读无错字、文案有依据、没有误导件数和未知性能。better须比图2更可信、更助选购。任一证据不清填false。只返回JSON {"identity":true,"contact":true,"benefit":true,"copy":true,"better":true,"person":true,"grounded":true,"outcome":true,"distinct":true,"head":"图3实际标题逐字","sub":"图3实际副句逐字","reason":"列明原标、接触位置、结果及主要疑点，限80字"}。'+JSON.stringify({品名:cfg.name,可见:cfg.board.campaign.facts,风险:v.avoid,未知:cfg.board.campaign.unknown})
}
export async function directLife({job,base,signal,run,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(!job.automatic||job.parent||!allowsPeople(cfg)||!supportsStory(b)||signal.aborted)return
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(!it?.scene||!it.inspection||it.live?.use)return
 const photo=path.join(base,job.refs[0])
 const history=it.lifeProofs??=[]
 for(let n=history.length;n<2;n++){
  const file=n?'life-repair.png':'life-story.png',candidate=path.join(base,file)
  const prior=history[0]
  if(!fs.existsSync(candidate)){
   const files=n&&b.campaign.visual.retail!==18?[photo,path.join(base,prior.file)]:[photo]
   const {image}=await run({cwd:base,files,signal,prompt:storyPrompt(cfg,i,prior?.reason)})
   if(signal.aborted)return
   fs.copyFileSync(image,candidate,fs.constants.COPYFILE_EXCL)
  }
  const report=check(candidate,cfg,false)
  if(report.problems.length||report.unknown||!report.size){
   it.live={use:false,file,reason:'文件未通过检查'};history.push(it.live);return
  }
  const {answer}=await run({cwd:base,signal,copy:true,files:[photo,path.join(base,it.file),candidate,path.join(base,items[i-2].file)],prompt:interactionJudge(cfg,i)})
  const result=interactionVerdict(answer),copy=result.head+'／'+result.sub
  if(copyConflicts(cfg,items.map((a,k)=>({copy:i===k?copy:a.copy||''}))).length||b.rows.some((r,k)=>k!==i&&r.head===result.head)){
   result.use=false;result.reason='文字冲突或重复标题'
  }
  it.live={...result,file};history.push(it.live)
  if(signal.aborted)return
  if(!result.use)continue
  Object.assign(it,{...report,file,previous:it.file,layout:false,unknown:false,frame:'真人使用中景 · 已复验人物、触点与动作结果',copy,review:'相符 · '+result.reason})
  Object.assign(b.rows[i],{head:result.head,sub:result.sub})
  return
 }
}


// Multi-piece packshots can be valid source photos even when the single-item gate fails.
export async function confirmSetPhoto({board,source,cwd,run,signal,check=checkFile,cfg}){
 if(board?.campaign?.visual?.story!==17||board.wear||cfg.ratio!=='1:1'||!/(组合|套组|套装|件套|同售|套件)/.test(JSON.stringify(board.item)))return false
 const report=check(source,cfg,true)
 if(!report.size||report.unknown||report.problems.length)return false
 const prompt=guard+'只核验这一张实物原片，禁止生图。仅当白底完整、多件同一商品或关联套组同框、无其他物品、无额外文字或图形、无人物、非多角度拼图时才可作为白底套组原片。是否同售仍待商家核对，不推断赠品。只返回 JSON {"white":true,"related":true,"complete":true,"clean":true,"reason":"可见依据"}。商品信息 '+JSON.stringify(board.item)
 try{
  const {answer}=await run({cwd,signal,copy:true,files:[source],prompt})
  const a=JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
  return !!(typeof a.reason==='string'&&a.reason.trim()&&['white','related','complete','clean'].every(k=>a[k]===true))
 }catch(e){if(signal.aborted)throw e;return false}
}

export function evidencePrompt(task,offset,unknown,copy,titles){
 return guard+'只评图，禁止生图。首图为原片，图2旧稿，图3候选。只判断图3。'+task+'。source要求原图外观边缘与件数一致。legible要求缩略图仍能读清主次。'+(offset===0?'首图必须有准确品名。':'非首图应突出该格的具体部位或选购动作，不强求重复整件品名。')+'claim要求文字能由画面直接证实，不能把放在旁边说成已放入，不能承诺适配。distinct不能重复其他标题。better必须理由更准确，或原稿无错时第一眼更有购买吸引力且没有损失信任，拿不准保留旧稿。只回 JSON {"source":true,"legible":true,"claim":true,"distinct":true,"better":true,"reason":"明确取舍原因，60字以内"}。'+JSON.stringify({未知:unknown,候选:copy,其他标题:titles})
}
export function factualVerdict(answer){
 const v=JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
 const keys=['source','legible','claim','distinct','better']
 if(!keys.every(k=>typeof v[k]==='boolean')||typeof v.reason!=='string'||!v.reason.trim())throw Error('缺少商品、文字和购买依据')
 return {...Object.fromEntries(keys.map(k=>[k,v[k]])),reason:v.reason.slice(0,120),use:keys.every(k=>v[k])}
}

// Keep accepted interactions. A still photograph can prove a visible feature, never performance.
export async function polishEvidence({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board,c=b?.campaign
 if(signal.aborted||!job.automatic||job.parent||b?.wear||c?.visual?.story!==17)return
 const start=shots(cfg).findIndex(s=>!s.white)
 const source=path.join(base,job.refs[0])
 for(const offset of [0,1,2,3,4]){
  const i=start+offset,it=items[i]
  if(signal.aborted||!it?.inspection||it.retail||it.live?.use)continue
  const pending=/^(待核|需(要)?重做|重做)/.test(it.review||'')
  if(offset===2&&!c.focus)continue
  const reset=offset===0&&it.file!==it.inspection.prior?.file&&!it.feature?.use
  if(!pending&&!reset)continue
  const old=path.join(base,it.file),files=[source,old]
  const task=offset===0?'首图突出一处可见差异，标题含准确品名，短副句说购买理由':offset===1?'只有原片，说明与使用有关的可见构造，不写手势、动作或已演示':offset===2?'只描述图二局部在图一中可核对的形状和位置，绝不能推断握持、受力或使用结果':offset===3?'生活环境与实物分栏，说明哪种场合需要留意这个构造，不说人在用或效果已达成':'教买家如何按原片可见部件对照自己已有物品，不能标注数值、适配或销售组合'
  let {head,sub}=b.rows[i]
  if(pending){
   const {answer}=await run({cwd:base,files,copy:true,signal,prompt:guard+'只核对商品和改写两行文案，禁止生图。图一实物为唯一依据，图二旧稿存在以下风险。'+task+'。不把推测当事实，不暗示赠品、尺寸、同售或实际效果。只回 JSON {"head":"3至8字","sub":"5至14字"}。'+JSON.stringify({品名:cfg.name,问题:it.review,实物:c.facts,未证实:c.unknown,避开:b.rows.map(r=>r.head)})})
   const revised=JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
   head=revised.head;sub=revised.sub
  }
  if(!safeLine(head,3)||head.length>8||!safeLine(sub)||signal.aborted)continue
  const copy=head+'／'+sub
  if(b.rows.some((r,k)=>k!==i&&r.head===head)||copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length)continue
  const board=structuredClone(b)
  Object.assign(board.rows[i],{head,sub,tag:''})
  const mode=offset===0?'retail':offset===2?'detail':offset===3?'spread':'still'
  const file='proof-'+offset+'.png',dest=path.join(base,file)
  const plate=offset===3?path.join(base,it.scene):null
  const bytes=await renderLayer(source,plate,board,i,mode)
  if(signal.aborted)return
  writeProof(dest,bytes)
  if(fs.readFileSync(old).equals(bytes))continue
  const report=check(dest,cfg,false)
  if(report.unknown||report.problems.length||!report.size)continue
  const {answer}=await run({cwd:base,files:[...files,dest],copy:true,signal,prompt:evidencePrompt(task,offset,c.unknown,copy,b.rows.filter((_,k)=>k!==i).map(r=>r.head))})
  const v=factualVerdict(answer)
  it.retail={...v,file,mode,copy,prior:it.review}
  if(!v.use||signal.aborted)continue
  Object.assign(it,{...report,file,previous:it.file,copy,layout:true,unknown:false,frame:offset===0?'原片首图 · 品名与差异复验':offset===2?'原片定位放大 · 仅说明可见结构':offset===3?'实物与环境分栏 · 使用示意':'原片结构说明 · 未演示动作',review:'相符 · '+v.reason})
  Object.assign(b.rows[i],{head,sub,tag:''})
 }
}

export function needsFitCheck(it){
 return !!(it?.scene&&it.inspection&&!it.live?.use&&!it.placement?.use&&!it.choice?.use&&!it.retake?.use&&!it.fitCheck)
}

// When there is no verified product interaction, photograph a purchase decision instead.
export async function fitScene({job,base,signal,run,check=checkFile}){
 const {cfg,items}=job,b=cfg.board,c=b?.campaign
 if(signal.aborted||!job.automatic||job.parent||b?.wear||c?.visual?.story!==17||!allowsPeople(cfg))return
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(!needsFitCheck(it))return
 const source=path.join(base,job.refs[0]),plate=path.join(base,'buyer-room.png')
 const info=JSON.stringify({品名:cfg.name,用途:c.facts,购买顾虑:c.unknown,避免重复:b.rows.map(r=>r.head)})
 if(!fs.existsSync(plate)){
  const prompt=guard+'只用内置image_gen生成一张方形无文字写实生活摄影。附件是购买意向，画中绝对不能出现该商品或它的替身。拍普通成年人下单前在家或使用地点做准备，真实侧面中景，手和上身连贯，在检查准备放这件商品的位置或对照将要收纳的小物。用直观动作展示留多少空间、哪儿可能挡住或需要先挪开什么。不得用想象尺寸画轮廓、卷尺数字或标注。选择与该类别直接相关的有用动作，避免无关家务和道具。左侧八成会被用作竖幅照片，人物和任务都要居中稍偏左，右边留空。无字无图标无拼贴。'+info
  const {image}=await run({cwd:base,files:[source],prompt,signal})
  if(signal.aborted)return
  fs.copyFileSync(image,plate,fs.constants.COPYFILE_EXCL)
 }
 const files=[source,plate]
 const {answer}=await run({cwd:base,files,signal,copy:true,prompt:guard+'只看图写选购建议。第二张必须是在现场做购买准备，且没有第一张商品及其替身。给图2的可见动作配一条具体的购买建议，与旁边的图1实物呼应。禁止暗示商品出现、实际接触、实测、承诺尺寸、适配或同售。只回 JSON {"ready":true,"head":"3至8字","sub":"5至14字"}。'+info})
 const p=JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
 if(signal.aborted||p.ready!==true||!safeLine(p.head,3)||p.head.length>8||!safeLine(p.sub)||b.rows.some(r=>r.head===p.head))return
 const copy=p.head+'／'+p.sub
 if(copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length)return
 const proof=structuredClone(b),file='buyer-fit.png',dest=path.join(base,file)
 Object.assign(proof.rows[i],{head:p.head,sub:p.sub,tag:''})
 const bytes=await renderLayer(source,plate,proof,i,'spread')
 if(signal.aborted)return
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size)return
 const result=await run({cwd:base,files:[source,path.join(base,it.file),dest,path.join(base,items[i+1].file)],signal,copy:true,prompt:guard+'只看图。图1是原片、图2为原场景、图3候选、图4是下一张选购卡。只评图3。source要求商品原标、件数与外观未变。legible要求字和人手动作清楚。claim要求照片确有真人为选购做直接相关的准备，文案贴合，不得冒充已在操作商品。distinct要求与图4互补而非重复。better必须比原场景更可信、具体有用。只回 JSON {"source":true,"legible":true,"claim":true,"distinct":true,"better":true,"reason":"实际可见的动作及选片依据"}。'+info})
 const v=factualVerdict(result.answer)
 it.fitCheck={...v,file,prior:it.review}
 if(!v.use||signal.aborted)return
 Object.assign(it,{...report,file,copy,previous:it.file,unknown:false,layout:true,frame:'真人选购准备与原片分栏 · 未演示商品接触',review:'相符 · '+v.reason})
 Object.assign(b.rows[i],proof.rows[i])
}

export function twoHandClaim(text=''){
 return (/左手/.test(text)&&/右手/.test(text))||/另一只手|另一手|腾出一只手/.test(text)
}
// An available hand is not evidence of a second action. Never repaint the working hand.
export async function checkGesture({job,base,signal,run,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(!job.automatic||job.parent||signal.aborted||b?.wear||b?.campaign?.visual?.story!==17)return
 const i=shots(cfg).findIndex(s=>!s.white)+1,it=items[i]
 if(!it?.inspection||it.gesture||!twoHandClaim(it.copy))return
 const source=path.join(base,job.refs[0]),old=path.join(base,it.file),files=[source,old]
 const {answer}=await run({cwd:base,signal,copy:true,files,prompt:guard+'只看图。图2操作文案提到另一只手，若双手和对应动作同时清楚可见才算 supported。否则用实际能看到的接触点写两行文案，不分左右、不推断下一步。若原文字全在画面底部36%且下方36%不涉及商品或操作部位，bottom 为 true。只回 JSON {"supported":false,"bottom":true,"head":"3至8字","sub":"5至14字","reason":"画面证据"}。'+JSON.stringify({文案:it.copy,避免重复:b.rows.map(r=>r.head)})})
 const v=JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
 if(typeof v.supported!=='boolean'||typeof v.reason!=='string'||!v.reason.trim()||signal.aborted)return
 it.gesture={use:false,reason:v.reason.slice(0,120)}
 if(v.supported)return
 it.review='待核 · '+it.gesture.reason
 const {head,sub}=v,copy=head+'／'+sub
 if(v.bottom!==true||!safeLine(head,3)||head.length>8||!safeLine(sub)||twoHandClaim(copy)||b.rows.some(r=>r.head===head)||copyConflicts(cfg,items.map((a,k)=>({copy:i===k?copy:a.copy||''}))).length)return
 const board=structuredClone(b),file='gesture-proof.png',dest=path.join(base,file)
 Object.assign(board.rows[i],{head,sub,tag:''})
 const bytes=await renderLayer(old,null,board,i,'gesture')
 if(signal.aborted)return
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(report.unknown||report.problems.length||!report.size)return
 const result=await run({cwd:base,signal,copy:true,files:[source,old,dest],prompt:evidencePrompt('确认图3原商品、操作手及接触点完整，旧字已去净，分区没有压到商品。',1,b.campaign.unknown,copy,b.rows.filter((_,k)=>k!==i).map(r=>r.head))})
 const verdict=factualVerdict(result.answer)
 it.gesture={...verdict,file,prior:it.review}
 if(!verdict.use||signal.aborted)return
 Object.assign(it,{...report,unknown:false,copy,file,previous:it.file,frame:'操作近景 · 仅说明可见动作',review:'相符 · '+verdict.reason})
 Object.assign(b.rows[i],board.rows[i])
}
