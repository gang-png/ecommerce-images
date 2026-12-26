import fs from 'node:fs'
import {purchase26} from './editorial.mjs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {renderLayer} from './scene.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {validRect} from './public/evidence.mjs'
import {writeProof,safeLine} from './finish-cover.mjs'
import {allowsPeople,supportsStory,interactionJudge,interactionVerdict} from './life-story.mjs'

function json(answer){
 return JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
}
export function commercialVerdict(result){
 const keys=['identity','clear','evidence','useful','better']
 if(!result||typeof result.reason!=='string'||!result.reason.trim()||keys.some(k=>typeof result[k]!=='boolean'))throw Error('首图或选购复验缺少明确结论')
 return {use:keys.every(k=>result[k]),reason:result.reason.trim().slice(0,130),...Object.fromEntries(keys.map(k=>[k,result[k]]))}
}
export function offerAllowed(job,i,row,decision){
 if(!row||!safeLine(row.head,3)||row.head.length>8||!safeLine(row.sub)||job.cfg.board.rows.some((r,k)=>k!==i&&r.head===row.head))return false
 const copy=row.head+'／'+row.sub
 if(decision&&/另选|再下单|不建议买|选别|换款|选别的|请咨询|看详情|另购/.test(copy))return false
 return !copyConflicts(job.cfg,job.items.map((x,k)=>({copy:k===i?copy:x.copy||''}))).length
}
export function closingNeeded(it,isBuy){
 if(!it?.inspection||it.closing)return false
 const bad=!it.review?.startsWith('相符')
 return bad||(isBuy?/另选|合用|就合适|换款|再选|另购/.test(it.copy):it.visibility?.use===false)
}
export const closeSale=opts=>reviewOffer({...opts,closing:true})
export async function reviewOffer({job,base,signal,run,check=checkFile,closing=false}){
 const {cfg,items}=job,b=cfg.board,c=b?.campaign,v=c?.visual
 if(!job.automatic||job.parent||b?.wear||v?.retail!==18||signal.aborted)return
 const h=shots(cfg).findIndex(s=>!s.white),end=h+4
 if(h<0||![h,end].every(i=>items[i]?.inspection))return
 const field=closing?'closing':'offer'
 const needed=i=>closing?closingNeeded(items[i],i===end):!items[i].offer
 if(!needed(h)&&!needed(end))return
 const ref=path.join(base,job.refs[0])
 const before=[ref,...[h,end].map(i=>path.join(base,items[i].file))]
 const ask=async(files,prompt)=>json((await run({cwd:base,files,signal,copy:true,prompt:guard+prompt})).answer)
 const facts=JSON.stringify({商品:cfg.name,用户信息:cfg.brief,核心品名:v.noun,买家顾虑:b.sales.doubt,事实:c.facts,未知:c.unknown,对照思路:v.choice,已有文案:items.map(t=>t.copy)})
 const note=closing?'本轮专门纠正上次候选的不足。'+JSON.stringify([items[h].visibility?.reason,items[h].offer?.reason,items[end].offer?.reason])+'。首图用短而完整的品类和当下可见的实际用处，副句一口气读完，不写原图没有的附件。选购卡替消费者说出具体顾虑，并用原片可见的部件、形状或相对位置回答。'+(v.editorial===26?purchase26:'用家中已有物件做买前对照，不要求先把新品拿在手里测试。')+'不下合用结论，不推消费者另选。不拼凑数字。':''
 const pitch=await ask(before,'只做商业文案复审，不生图。原片、首图、选购卡依次附上。第一张是唯一商品依据。为这两页各写一个更具体的版本。首图标题含通用品名，区别词在前，不多于8字。副句说出买家立刻能想象的好处，避免生硬描述或发明性能。最后一页回答哪类人适合选这一款。'+(v.editorial===26?purchase26:'取可见部位给正向判断，告诉顾客拿什么对照，满足什么条件就合用。如存在限制，写成先核实的条件。')+'不编造尺寸、件数、适配或演示，不回避已知限制，不以劝退、另选、问客服收尾。两页不要重复。只返回JSON {"cover":{"head":"3至8字品名","sub":"5至14字"},"buy":{"head":"3至8字实际顾虑","sub":"5至14字对照依据","box":[左,上,右,下]}}。box必须是原片可核部位，0到1000，避免裁到空白，没有就填null。'+facts+note)
 const options=[]
 for(const [i,k,mode] of [[h,'cover','market'],[end,'buy','buying']]){
  const it=items[i],proposal=pitch[k]
  if(!needed(i)||signal.aborted||!offerAllowed(job,i,proposal,i===end))continue
  const {head,sub}=proposal
  if(closing&&i===end&&/合用|就合适|另选|再选|都适用/.test(head+sub))continue
  if(options.some(z=>z.head===head))continue
  const board=structuredClone(b)
  Object.assign(board.rows[i],{head,sub,tag:''})
  if(i===end)board.campaign.checkFocus=validRect(proposal.box)?proposal.box:null
  const file=(closing?(i===h?'tonal':'choice-card'):mode)+'-proof.png',dest=path.join(base,file)
  const bytes=await renderLayer(ref,null,board,i,closing&&i===h?'tonal':mode)
  if(signal.aborted)return
  writeProof(dest,bytes)
  const report=check(dest,cfg,false)
  if(!report.size||report.unknown||report.problems.length)continue
  options.push({i,k,head,sub,file,dest,report,box:board.campaign.checkFocus})
 }
 if(!options.length||signal.aborted)return
 const names=options.map((o,k)=>'图'+(4+k)+'评为'+o.k).join('，')
 const review=await ask([...before,...options.map(x=>x.dest)],'只做实图选优，不生图。图1唯一原片，图2当前首图，图3当前选购卡，'+names+'。分别比较同一图位。identity 商品完整、原标和比例不变；clear 边界、文字清晰不截断；evidence 表达有原图依据、框选准确、无虚假效果；useful 首图在160像素列表中能认货和吸引，选购卡让买家理解具体适用条件；better 候选比同位原稿更有助于点击或选购。任何不确定保留已审版本。只回JSON，每个候选名返回一项，如 {"cover":{"identity":true,"clear":true,"evidence":true,"useful":true,"better":true,"reason":"具体原因"},"buy":{...}}。'+facts)
 const verdicts=options.map(o=>commercialVerdict(review[o.k]))
 if(signal.aborted)return
 options.forEach(({i,head,sub,file,report,box},n)=>{
  const result=verdicts[n],it=items[i],copy=head+'／'+sub
  it[field]={...result,file,copy,prior:it.review}
  if(!result.use)return
  Object.assign(it,{...report,copy,file,previous:it.file,layout:true,unknown:false,frame:i===h?'商业首图 · 原片与缩略图复验':'选购判断 · 对照原片部位',review:'相符 · '+result.reason})
  Object.assign(b.rows[i],{head,sub,tag:''})
  if(i===end)c.checkFocus=box
 })
}


export function retryPerson(job,it){
 const b=job.cfg?.board
 return !!(job.automatic&&!job.parent&&b?.campaign?.visual?.retail===18&&allowsPeople(job.cfg)&&supportsStory(b)&&it?.inspection&&it.scene&&!it.live?.use&&!it.handling&&it.lifeProofs?.length===2)
}

// Final attempt has a different task: a shopper checks the product before taking it home.
export async function buyerHandling({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(signal.aborted||!retryPerson(job,it))return
 const c=b.campaign,ref=path.join(base,job.refs[0])
 const file='buyer-touch.png',dest=path.join(base,file)
 const prompt=guard+'只用内置image_gen生成单张方形电商真人广告。附件一是唯一实物原片，保留完整原视角和精确结构。前两次演示有疑点。这次拍成年买家在真实使用地点检查实物的瞬间。场景与该品类密切相关。人从后侧俯身入镜，头、肩、手臂、手自然连贯，指腹压在无标识的清楚可见外沿，手在稳住商品，另一只手正在对照已有物品或整理旁边使用空间，视线落在接触部位。商品要真实受力，不做悬空的比划。近大远小，实物清楚占主导，手掌与物件真实比例，避免放大尺寸。所有原标、字样、开口、纹路、朝向、组件数量均与原片一一对应，不得移动原本分离的配件。只说实际接触和可见的判断依据，不得声称已经适用、已经装下或已测量。不能凭空补配件。画面中仅两行'+cfg.language+'短文案，标题4到8字、副句5到14字，整组文案置于安全区，避开已使用的标题。完成后据实描述画面。'+JSON.stringify({品名:cfg.name,依据:c.facts,风险:c.visual.avoid,买前判断:c.visual.choice,上次问题:it.lifeProofs.map(x=>x.reason),禁用标题:b.rows.map(r=>r.head)})
 if(!fs.existsSync(dest)){
  const {image}=await run({cwd:base,signal,files:[ref],prompt})
  if(signal.aborted)return
  fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 }
 const report=check(dest,cfg,false)
 if(report.unknown||!report.size||report.problems.length){it.handling={file,use:false,reason:'文件规格未通过'};return}
 const {answer}=await run({cwd:base,signal,copy:true,files:[ref,path.join(base,it.file),dest,path.join(base,items[i-2].file)],prompt:interactionJudge(cfg,i)+'本轮判断买前现场检查。必须确实接触待售商品并有可见结果，仅同框、比较空气、比例放大或手部遮挡关键部件都应拒绝。'})
 const v=interactionVerdict(answer),copy=v.head+'／'+v.sub
 if(b.rows.some(r=>r.head===v.head)||copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length){v.use=false;v.reason='标题或商品描述冲突'}
 it.handling={...v,file}
 if(!v.use||signal.aborted)return
 it.live=it.handling
 Object.assign(it,{...report,file,previous:it.file,layout:false,unknown:false,frame:'真人选购检查 · 已核对实物接触和结果',copy,review:'相符 · '+v.reason})
 Object.assign(b.rows[i],{head:v.head,sub:v.sub,tag:''})
}
export function onlyMargins(review){
 return /边距|留白|偏左|偏右|偏低|安全区|文字贴边/.test(review)&&
 !/结构|偏差|不一致|不符|不清|错字|异常|遮|悬|遗漏|不全|缺|不对|多余|变形|错误|接触不|不自然|比例|手指|五金|拉片|原标|压印|色差|疑似|方向|翻转|错位|扭|误导|多画|无法|失真|不准|原物|有误|文案不|改变|冒用|反向|破损|不完整|不合理|不通|连贯性|标志|商标|不实/.test(review.replace(/(?:边距|留白)不足/g,''))
}

export function needsResult(item){
 if(!item?.live?.use||item.handling||item.outcome)return false
 return /腾|挪|移到|移开|放旁|放在一旁|对准|让出|挪开|拿稳|摆好|靠近|旁边|推到|轻抬/.test(item.copy||'')
}
export async function showOutcome({job,base,signal,run,check=checkFile}){
 const {cfg,items}=job,b=cfg.board,c=b?.campaign
 if(!job.automatic||job.parent||signal.aborted||!allowsPeople(cfg)||!supportsStory(b)||c.visual.retail!==18)return
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(!needsResult(it))return
 const file='use-result.png',dest=path.join(base,file),ref=path.join(base,job.refs[0])
 if(!fs.existsSync(dest)){
  const prompt=guard+'用内置image_gen仅拍一张独立正方形写实广告。附件为唯一实物图。前一版人物仅在靠近、移动商品，没有说明为什么买。新图用真人使用的决定性一刻交代便利。成年人上半身或侧脸、双臂和手势自然连贯。必须有一只手真实接触待售商品，另一手可做相关动作，结果清楚入镜。仅限原片可实现的动作：夹子已夹住食物；纸从原抽口被抽出且手扶盒体；架上已放稳一罐调料；车架腾出空间时旁边机门已经打开；为了擦拭而挪动物品要拍到抹布同时在擦。按本品选择一个最直接、已实现的用途，不能只提起、挪近、对准或单纯握住。不要增加开口、揭盖、拆装、凭空增加附件或改动外观。严格保留原标、纹路、孔洞比例、结构朝向和件数。商品在前景与人物同一场景，透视手掌大小自然，接触阴影和重心真实。只排两行'+cfg.language+'广告语，标题4至8字，副句6至14字，描述当下所见，不写效果保证。文案距离边缘12%以上。'+JSON.stringify({商品:cfg.name,事实:c.facts,风险:c.visual.avoid,未知:c.unknown,不能重复:b.rows.map(r=>r.head)})
  const {image}=await run({cwd:base,files:[ref],signal,prompt})
  if(signal.aborted)return
  fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 }
 const report=check(dest,cfg,false)
 if(report.unknown||report.problems.length||!report.size){it.outcome={file,use:false,reason:'规格不合格'};return}
 const {answer}=await run({cwd:base,copy:true,signal,files:[ref,path.join(base,it.file),dest,path.join(base,items[i-2].file)],prompt:interactionJudge(cfg,i)+'图3必须把用途结果展示得比图2更清楚，不能仅提起、挪近或握住。手与商品必须实际接触，场景再好也不得牺牲比例和原标。'})
 const v=interactionVerdict(answer),copy=v.head+'／'+v.sub
 if(b.rows.some(r=>r.head===v.head)||copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length){v.use=false;v.reason='标题或文案重复'}
 it.outcome={...v,file}
 if(!v.use||signal.aborted)return
 it.live=it.outcome
 Object.assign(it,{...report,file,previous:it.file,layout:false,unknown:false,frame:'真人使用中景 · 已核对动作结果',copy,review:'相符 · '+v.reason})
 Object.assign(b.rows[i],{head:v.head,sub:v.sub,tag:''})
}

export async function verifyVisibility({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(signal.aborted||!job.automatic||job.parent||b?.wear||b?.campaign?.visual?.retail!==18)return
 const i=shots(cfg).findIndex(s=>!s.white),it=items[i]
 if(!it?.inspection||it.visibility)return
 const ref=path.join(base,job.refs[0]),file='clear-proof.png',dest=path.join(base,file)
 const bytes=await renderLayer(ref,null,b,i,'visibility')
 if(!bytes||signal.aborted)return
 if(it.review?.startsWith('相符')){
  // Approved pale cutouts are safer on their original background. Still compare tonal contrast.
  it.visibility={use:false,deferred:true,reason:'已核实原片，浅色或细边直接比较原底明暗，跳过高反差抠图'}
  return
 }
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(!report.size||report.problems.length||report.unknown)return
 const {answer}=await run({cwd:base,signal,copy:true,files:[ref,path.join(base,it.file),dest],prompt:guard+'只审图，附件1原片，图2已审首图，图3是同文案的光影版。对图3逐项给结论：identity 外形、原标、色泽及配件数量一致，逐根比对细杆、孔隙与支撑，空隙白块、断杆、孔洞缺失、锯齿或违背重力就拒绝；clear 160像素下主体与底色分开、文字与商品互不遮挡；evidence 副句有实物依据；useful 能一眼认清品类和差异；better 在没有引入任何结构问题时优于图2。只回JSON {"identity":true,"clear":true,"evidence":true,"useful":true,"better":true,"reason":"具体核验依据"}。'+JSON.stringify({事实:b.campaign.facts,风险:b.campaign.visual.avoid})})
 const proof=commercialVerdict(json(answer))
 it.visibility={...proof,file}
 if(proof.use&&!signal.aborted)Object.assign(it,{...report,file,previous:it.file,layout:true,unknown:false,frame:'首图 · 轮廓与缩略图复验',review:'相符 · '+proof.reason})
}

export async function compareWindow({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(signal.aborted||!job.automatic||job.parent||b?.wear||b?.campaign?.visual?.retail!==18)return
 const i=shots(cfg).findIndex(s=>!s.white),it=items[i]
 if(!it?.inspection||it.review?.startsWith('相符')||it.windowProof||!it.copy||it.copy!==b.rows[i]?.head+'／'+b.rows[i]?.sub)return
 const ref=path.join(base,job.refs[0]),file='window-proof.png',dest=path.join(base,file)
 const bytes=await renderLayer(ref,null,b,i,'window')
 if(!bytes||signal.aborted)return
 writeProof(dest,bytes)
 const report=check(dest,cfg,false)
 if(!report.size||report.problems.length||report.unknown)return
 const {answer}=await run({cwd:base,signal,copy:true,files:[ref,path.join(base,it.file),dest],prompt:guard+'只做货架首图比较，不生图。图1是唯一原片，图2是现稿，图3是同文案自然光版本。严格核对图3：identity 商品轮廓、比例、原标、数量、颜色与细节一致，放大检查细杆、开孔、亮白边缘，误抠、锯齿、残留白块、悬浮感、错误承托或投影均不通过。clear 缩到160像素也能一眼认清品类，字图分离，没断词。evidence 文字与原片一致。useful 使用利益具体。better 比起图2更想点击图3，按商品突出程度、光影真实感和品名识别综合比较。不要仅凭底色和个人偏好判断。无明确优势保留图2。只返回JSON {"identity":true,"clear":true,"evidence":true,"useful":true,"better":true,"reason":"具体原因"}。'+JSON.stringify({事实:b.campaign.facts,风险:b.campaign.visual.avoid})})
 const proof=commercialVerdict(json(answer))
 it.windowProof={...proof,file}
 if(proof.use&&!signal.aborted)Object.assign(it,{...report,file,previous:it.file,layout:true,unknown:false,frame:'首图 · 原片窗光对照',review:'相符 · '+proof.reason})
}

// Context photos can also contain hands. Do not count incidental contact as a verified interaction.
export async function auditContext({job,base,run,signal}){
 const {cfg,items}=job,b=cfg.board
 if(signal.aborted||!job.automatic||job.parent||!allowsPeople(cfg)||!supportsStory(b)||b.campaign.visual.retail!==18)return
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(!it?.inspection||it.live?.use||it.contextProof||!it.previous||!['scene-action.png','in-context.png'].includes(it.file))return
 const files=[job.refs[0],it.previous,it.file,items[i-2].file].map(f=>path.join(base,f))
 const {answer}=await run({cwd:base,signal,copy:true,files,prompt:interactionJudge(cfg,i)+'独立核验环境图的实际接触。区分手指触碰旁边道具和操作售卖商品。人物只有手、接触位置不明、姿势与物体错位、只摸旁边硬币或文案声称已经装入而实际看不到，均不能认证真人互动。'})
 const v=interactionVerdict(answer)
 if(signal.aborted)return
 if(it.copy!==v.head+'／'+v.sub){v.use=false;v.reason='画面文字与记录不一致。'+v.reason}
 it.contextProof={...v,file:it.file}
 if(v.use)it.frame='场景中景 · 已另验商品接触和动作结果'
}

export async function labelContact({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(signal.aborted||!job.automatic||job.parent||!allowsPeople(cfg)||!supportsStory(b)||b.campaign.visual.retail!==18||
  !it?.inspection||it.live?.use||it.contextProof?.use||it.labelTouch||it.handling?.identity!==false||!/原标|商标|标牌/.test(b.campaign.facts))return
 const c=b.campaign,ref=path.join(base,job.refs[0])
 const file='label-touch.png',dest=path.join(base,file)
 const prompt=guard+'请用内置image_gen做一张1:1真实生活摄影广告。用图像编辑方式以唯一原片中的实物为不可改动的前景，原片的机位、实物大小比例及朝向全部保留，用替换白底的方法在主体后面补齐场景与人。原标要完整保留原图像素，不要重新设计文字、飞机图案或图形，不遮挡五金、拉片、扣和纹理。商品尽量占满画幅宽度，人物从背景靠近，人物上半身、手臂和手自然连接，比例服从手掌与实物的真实相对大小。成人用指腹在没有标识的外边缘稳稳扶着商品，另一只手自然地执行看得见的日常收纳或使用任务，清楚呈现已完成的好处。真实桌面与接触阴影，不能悬空或合成感，不要另做小窗，不加无关道具。画面上方留足边距，远离结构，仅排两行'+cfg.language+'广告语，短标题4到8字，短副句5到14字，具体写可见结果，禁写没有展示的容量、材质与功能。'+JSON.stringify({商品:cfg.name,依据:c.facts,风险:c.visual.avoid,任务:c.visual.moment,不得重复:b.rows.map(r=>r.head)})
 if(!fs.existsSync(dest)){
  const {image}=await run({cwd:base,signal,files:[ref],prompt})
  if(signal.aborted)return
  fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 }
 const report=check(dest,cfg,false)
 if(report.unknown||!report.size||report.problems.length){it.labelTouch={file,use:false,reason:'文件规格未通过'};return}
 const {answer}=await run({cwd:base,signal,copy:true,files:[ref,path.join(base,it.file),dest,path.join(base,items[i-2].file)],prompt:interactionJudge(cfg,i)+'尤其要逐处核实原标的字体、字形、图案和颜色。小字无法看清或图案局部有差别则拒绝。必须确实接触待售商品并有可见结果，仅同框、比较空气、比例放大或手部遮挡关键部件都应拒绝。'})
 const v=interactionVerdict(answer),copy=v.head+'／'+v.sub
 if(b.rows.some(r=>r.head===v.head)||copyConflicts(cfg,items.map((a,k)=>({copy:k===i?copy:a.copy||''}))).length){v.use=false;v.reason='标题或商品描述冲突'}
 it.labelTouch={...v,file}
 if(!v.use||signal.aborted)return
 it.live=it.labelTouch
 Object.assign(it,{...report,file,previous:it.file,layout:false,unknown:false,frame:'真人原标同角度使用 · 已核对实物接触和结果',copy,review:'相符 · '+v.reason})
 Object.assign(b.rows[i],{head:v.head,sub:v.sub,tag:''})
}

export function protectContext({job,base,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(signal.aborted||!job.automatic||job.parent||b?.campaign?.visual?.retail!==18)return
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i],v=it?.contextProof
 if(!v||it.file!==v.file||it.live?.use||v.identity&&v.copy)return
 const a=it.inspection,row=a?.first?.fix
 it.contextFallback={use:false,reason:v.reason,file:it.file}
 it.review='待核 · '+v.reason
 if(!a?.candidate||a.mode!=='scene'||!a.used||a.recheck?.state!=='相符'||!row?.head||!row.sub)return
 const copy=row.head+'／'+row.sub
 if(copyConflicts(cfg,items.map((x,k)=>({copy:k===i?copy:x.copy||''}))).length)return
 const report=check(path.join(base,a.candidate),cfg,false)
 if(report.unknown||!report.size||report.problems.length)return
 Object.assign(it,{...report,file:a.candidate,previous:it.file,layout:true,unknown:false,frame:'场景 · 退回已核实的原片分栏',copy,review:'相符 · '+a.recheck.reason})
 Object.assign(b.rows[i],{head:row.head,sub:row.sub,tag:''})
 it.contextFallback.use=true
}
