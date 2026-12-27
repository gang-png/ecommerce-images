// Compare the actual delivery with the original. No cross-version pixels or
// scores enter the creative pass. Copies live only in the current job.
import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {shots} from './public/model.mjs'
import {validRect} from './public/evidence.mjs'
import {allowsPeople} from './life-story.mjs'
import {digest,rateDelivery,sharp} from './direction.mjs'
import {lastClose} from './placement.mjs'
import {proofSheet} from './whole-set.mjs'
import {renderLayer} from './scene.mjs'
import {eligible22,candidateIssue,selectBuyer,inspectBuyer,approved,applyRound,describeAction} from './buyer.mjs'
import {verify,ask,sceneEvidence,checkEvidence,safeCrop,closeReview,compareSet,checkFeed,assess,releasePhoto} from './photo-audit.mjs'
import {safe25,factual25,combine25,retryableFrame,keepAudit25} from './retail25.mjs'
import {lens26} from './editorial.mjs'

const first=j=>shots(j.cfg).findIndex(t=>!t.white)
const visual=j=>j.cfg.board.campaign.visual
const clean=(v,n)=>typeof v==='string'&&!!v.trim()&&v.length<=n&&!/[<>\r\n]/.test(v)
const source=opts=>path.join(opts.base,opts.job.refs[0])
const inside=(a,b)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3]
const clear=(a,b,pad=8)=>a[0]>b[2]+pad||a[2]+pad<b[0]||a[1]>b[3]+pad||a[3]+pad<b[1]
const rect=(a,w,h)=>[a[0]*w/1000,a[1]*h/1000,(a[2]-a[0])*w/1000,(a[3]-a[1])*h/1000].map(Math.round)
const coordinate=(u,k,x)=>((u[k]+u[k+2])/2-x[k])/(x[k+2]-x[k])
const aspect=b=>b[2]/b[3]
const bounded=(x,t)=>Math.abs(x-1)<=t

// Require matching object scale as well as matching patch scale. Protect
// every foreground hand, not just the hand nearest the proposed mark.
export function registration26(q,sw,sh,tw,th){
 if(![sw,sh,tw,th].every(n=>Number.isInteger(n)&&n>=120&&n<=12000)||q?.sameView!==true||
  q.unchanged!==true||!validRect(q.a)||!validRect(q.b)||!Array.isArray(q.hands)||
  !q.hands.length||q.hands.length>2||!q.hands.every(validRect)||q.hands.every(h=>clear(h,q.b,0))||
  !Array.isArray(q.marks)||q.marks.length>3)return null
 const u=rect(q.a,sw,sh),v=rect(q.b,tw,th),marked=[]
 if(!bounded(aspect(u)/aspect(v),.14))return null
 if(!q.marks.length)return q.needsFix===false?[]:null
 for(const m of q.marks){
  if(m.flat!==true||m.free!==true||!validRect(m.from)||!validRect(m.to)||
     !inside(m.from,q.a)||!inside(m.to,q.b)||!q.hands.every(h=>clear(h,m.to))||
     marked.some(p=>!clear(p.to,m.to)||!clear(p.from,m.from)))return null
  const s=rect(m.from,sw,sh),d=rect(m.to,tw,th)
  if(Math.min(s[2],s[3],d[2],d[3])<17||!bounded(aspect(s)/aspect(d),.105)||
    d[2]>s[2]*1.32||s[2]*s[3]>.08*u[2]*u[3]||
    !bounded((d[2]/s[2])/(v[2]/u[2]),.16)||!bounded((d[3]/s[3])/(v[3]/u[3]),.16)||
    [0,1].some(i=>Math.abs(coordinate(m.from,i,q.a)-coordinate(m.to,i,q.b))>.042))return null
  const height=Math.round(d[2]/aspect(s))
  d[1]+=Math.round((d[3]-height)/2);d[3]=height
  const actual=[d[0]*1000/tw,d[1]*1000/th,(d[0]+d[2])*1000/tw,(d[1]+height)*1000/th]
  if(!inside(actual,q.b)||!q.hands.every(h=>clear(h,actual))||marked.some(p=>!clear(p.to,actual)))return null
  marked.push({s,d,from:m.from,to:actual})
 }
 return marked
}

export async function mergeMarks26(photo,scene,q){
 const engine=sharp()
 const get=async f=>engine(f).rotate().toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const [src,bg]=await Promise.all([get(photo),get(scene)])
 const {width:w,height:h}=bg.info
 const list=registration26(q,src.info.width,src.info.height,w,h)
 if(!list)throw Error('可见面、原标形状、比例或手部净空不符，保留前稿')
 const raw={width:src.info.width,height:src.info.height,channels:3}
 for(const {s:[left,top,width,height],d:[x,y,W,H]} of list){
  const part=await engine(src.data,{raw}).extract({left,top,width,height}).resize(W,H,{fit:'fill'}).raw().toBuffer()
  const rim=Math.max(2,Math.min(7,Math.round(Math.min(W,H)*.075)))
  let dif=0,n=0
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const dist=Math.min(i,j,W-1-i,H-1-j),a=(j*W+i)*3,b=((y+j)*w+x+i)*3
   const t=Math.min(1,dist/rim),alpha=t*t*(3-2*t)
   for(let c=0;c<3;c++){
    if(dist<rim){dif+=Math.abs(part[a+c]-bg.data[b+c]);n++}
    bg.data[b+c]=Math.round(alpha*part[a+c]+(1-alpha)*bg.data[b+c])
   }
  }
  if(!n||dif/n>39)throw Error('原标周边亮度或底纹与现场不连续')
 }
 return engine(bg.data,{raw:{width:w,height:h,channels:3}}).png().toBuffer()
}

export function decision26(row){
 if(!factual25(row,4))return false
 const text=[row.head,row.sub,row.fit].join('，')
 return !/常用(?:的|款|物|包)|家里的|比比|旧[包夹钩款物]|和.*比一比|对照|另一款|别款|别买|不选这款|慎选|另选|就选它|就选这款|看是否|先确认|需确认|看清楚|你喜欢|喜欢吗|有需要|看需求|少翻找|更快|合不合|当心|买之前|选购时/.test(text)&&
  !row.fit.includes(row.head)&&row.sub!==row.fit
}
export async function rewriteChoice26(opts,sheet,choice){
 const {job}=opts,h=first(job)
 const issue=row=>!decision26(row)?'超出版面、选购依据或局部范围要求':candidateIssue(job,h+4,row,4)
 const why=issue(choice)
 if(!why)return choice
 const answer=await ask(opts,[source(opts),sheet],
  '第一张为实物原片，第二张为实际六图。只改写购买判断，不生图。上次建议未通过，原因是'+why+'。'+
  '给两种简短、自然又完整的说法。每种head只用四至六个汉字提问，sub用六至十二字写答案，fit用八至十四字写使用习惯和取舍。用正向短句解释哪种操作习惯吻合，避免机械的就选这款或不选这款。不同句子不重复。不要用旧物对照、喜好套话、凭图量尺寸，不要暗示材质、性能、兼容或看不见的结构。'+
  'box只框原片能回答问题的可见部位，避免空白，宽高各至少四十，面积不超过原片四分之一。按各自全图从左上到右下千分位整数。只返回JSON {"options":[{"head":"","sub":"","fit":"","basis":"选购所根据的可见结构","box":[]}]}。'+
  JSON.stringify({买家:visual(job).decision,实物:job.cfg.board.campaign.facts,禁区:job.cfg.board.campaign.unknown,上次建议:choice}))
 return Array.isArray(answer?.options)?answer.options.slice(0,2).find(t=>!issue(t))||null:null
}
export function targets26(j,close,idea){
 if(!checkEvidence(j,close)||!Number.isFinite(j.card21.total)||j.card21.hold)return []
 const i=first(j),v=visual(j),q=j.card21
 const wants=[],risk=k=>close.rows[i+k].risk!==0
 const copy=j.items[i+4].copy||''
 if(risk(4)||idea.weak===true||q.points[6]<4||/对照|比比|先比|比格口|对比|拿.{1,6}比|旧[包夹钩壶杯]|和.*一样|喜欢.*吗|小于|窄于|慎选|放得下|净宽|间距/.test(copy))wants.push(4)
 if(risk(1))wants.push(1)
 if(risk(2)||idea.repeat===true)wants.push(2)
 if((risk(0)||idea.flat===true||q.points[0]<4)&&idea.plate===true&&idea.grounded===true)wants.push(0)
 if(allowsPeople(j.cfg)&&idea.possible===true&&v.contact!=='display'&&
   (q.action!==2||!close.single||!close.touch||!close.result||risk(3)))wants.push(3)
 return wants
}
async function direct26(opts,sheet,close,plate){
 const {job}=opts,v=visual(job),h=first(job)
 const files=[source(opts),sheet,path.join(opts.base,job.items[h+3].file)]
 if(plate)files.push(plate)
 return ask(opts,files,'原片为唯一实物依据，第二张是本次六图，两列三行，白底在'+(h?'首':'末')+'格。第三张是放大的使用页。'+
  (plate?'第四张是同一商品的空景。若无可疑产品、明显商标或无关物品，且真实地点与本品用途相符，plate填true。仅不透明且轮廓连续、相机角度与承托面能匹配才可grounded。':'没有空景，plate、grounded均为false。')+
  '逐格读文案。weak仅在营销第五格无法凭本品回答买家的真实取舍、需要画外另一件物品、尺寸测量、局部太窄或只问好不好看时为真。repeat仅在第二、三格取景重复或连续整件正面时为真。flat是首图缺少生活氛围或缩略阅读较差。'+
  '为了让买家一眼决定，提供一个全新选购问答。选择能影响使用姿势、取放方向、分区习惯或所需件数的可见依据。head是顾客会问的具体问题，sub是从原片能核对的直接回答。fit讲明哪种使用习惯与这种结构相合。不要写喜欢就买、拿旧物对比、看是否一样、外物适配或反复说同一件事。不能从一个角度推测全部结构，不写未证实的材质、尺寸、性能或容纳效果。'+
  '另写三项短文案。hero含品名「'+v.noun+'」且副句让使用场地、当下需求和可证实的利益产生关联，照片里会是完整原片商品叠在空景中，不承诺已经发生动作。operation只写可见的操作部位。detail选另一个未重复的标志性结构，微距清楚呈现。所有框以原片为准，左上右下千分坐标，选局部而非整件，保留足够上下文，避免只截纹理。'+
  '最后判断能否从原片机位拍出功能对象与手在场、本品已经发挥核心用途、原标和五金完全露出的新姿势，能才填possible。不能改结构和打开未知部件，不用擦拭、摆放、搬空物、指向物品充当使用。'+
  '只返回JSON {"weak":true,"repeat":false,"flat":false,"plate":true,"grounded":true,"possible":true,"why":"具体缺口","action":"与旧动作不同的接触点与结果，明确两手分工和保护处","hero":{"head":"3至8字","sub":"6至14字","basis":"画面依据"},"operation":{"head":"","sub":"","basis":"","box":[]},"detail":{"head":"","sub":"","basis":"","box":[]},"choice":{"head":"","sub":"","basis":"","box":[],"fit":"7至15字"}}。四个文案都要有head、sub、basis。资料如下。'+
  JSON.stringify({购买取舍:v.decision,限制:job.cfg.brief,原片:job.cfg.board.campaign.facts,须保护:v.lock,未知:job.cfg.board.campaign.unknown,问题:close.rows,前次使用结果:close.evidence}))
}

// Separate the hand that touches the product from any hand that moves
// props. Neither the name of the scene nor touching the load proves use.
export function touchPlan26(p,v){
 if(!p||p.possible!==true||p.direct!==true||p.visible!==true||p.keeps!==true||
    v.contact==='display'||![p.part,p.hand,p.result].every(s=>clean(s,65))||!clean(p.other,58))return null
 if(/道具|旁边|不接触|不触碰|仅触|只触|隔着|靠近|伸向|即将|准备/.test(p.hand+p.part))return null
 return '第一只手直接触及本品的'+p.part+'。'+p.hand+'。另一只手'+p.other+'。明确看到'+p.result
}
async function blockHands26(opts,record){
 const {job,base}=opts,v=visual(job)
 const files=[source(opts),path.join(base,job.items[first(job)+3].file)]
 const p=record.pose=await ask(opts,files,'实物白底原片和目前的使用图。只策划拍摄，不生成。原机位必须保留原标、图案、开孔、全部数量和比例。可用一只手自然完成时，另一只手不入镜。'+
 '先确定第一只手直接触碰本商品哪一处无标可见部件、从哪个方向接触、拇指和其余手指位置。这只手不能抓旁边的功能对象，不可抓已放上的负载。第二只手才可以处理相关物品。用生活中真实会发生的姿势。'+
 '可以表现功能结果且为新姿势才填possible。direct是第一只手直接触及商品本体，visible是核心任务已完成，keeps是不须改造结构和打开未知面。无法同时达成就放弃拍摄。只返回JSON {"possible":true,"direct":true,"visible":true,"keeps":true,"part":"第一只手触碰的本商品零件名称和位置，15字内","hand":"哪只手、何处与实物接触，40字内","other":"另一只手的独立任务或不入镜，32字内","result":"已可见的核心用途结果，40字内"}。'+
 JSON.stringify({商品:v.noun,场合:v.beat,保护:v.lock,原片:job.cfg.board.campaign.facts,限制:job.cfg.brief,先前建议:record.idea.action,使用证据:record.close.evidence}))
 return touchPlan26(p,v)
}
export async function capture26(opts,record,guide=null){
 const {job,run,base,signal}=opts
 const board=structuredClone(job.cfg.board)
 const action=await blockHands26(opts,record)
 if(!clean(action,235))throw Error('无法安全区分实物接触点与道具动作')
 board.campaign.visual.alternate=action
 const src=source(opts)
 const files=[src]
 const latest=board.campaign.visual.lifestyle===28&&guide?.file==='studio28-guide.png'
 const prefix=latest?'studio28':guide?'rebuild27':'editorial26'
 if(guide){
  const pathGuide=path.join(base,prefix+'-guide.png')
  if(board.campaign.visual.rebuild!==27||guide.file!==path.basename(pathGuide)||digest(pathGuide)!==guide.sha)
   throw Error('场景定位稿与原片记录不符')
  files.push(pathGuide)
 }
 const frame=guide?'第二张为本轮原片合成的无字机位图，只借用相机、光向、背景和实物位置。对照第一张校准。保持第二张实物轮廓、大小与数量，在周围补入成年人和用途，不给本体改造、补孔或改色。可从边缘轻握一小处，不覆盖已知小结构。原标四周留一圈原来的底纹。':''
 const {image}=await run({cwd:base,files,signal,prompt:guard+frame+(latest?'用生活杂志纪实照片的光线拍一个已经在使用的瞬间。先锁住接触面和姿势。不要把动作拍成商品展示。若为收纳，负载已在实物内并且另一手仍接触实物。若为操作，拍下作用对象发生实际变化的一刻。无文字，禁止双联图。':'')+'仅使用一次内置 image_gen。正方形无新文字商业摄影。第一张是唯一的实物参考，原片正面的标识、五金、纹样与数量保持原样。'+lens26(board,'retry')+
  '在原片四周展开环境，锁住商品，不换透视。机位尽量贴近，面料、原标和连接在焦内，脸可以自然出框。让手从商品边界之外接触无字的边缘，保留标识周围一圈同面材质可见。不要手套、遮挡、附加小窗、宣传文案、注释或水印。场景只呈现一个关键动作。'+JSON.stringify({动作:action,事实:board.campaign.facts,禁区:board.campaign.unknown,资料:job.cfg.brief})})
 signal.throwIfAborted()
 const raw=path.join(base,prefix+'-raw.png')
 fs.copyFileSync(image,raw,fs.constants.COPYFILE_EXCL)
 record.raw={file:path.basename(raw),sha:digest(raw)}
 const q=record.geometry=await ask(opts,[src,raw],
  '图一实物，图二新稿。检查同一商品、相同视角，所有非原标结构（含开孔、拉片、朝向、数量、五金、纹样、比例和部件）完全一致才给unchanged。核实单一现场、直接触碰商品、实际负载或作用对象和核心用途结果，不能是准备、清洁、轻轻拿起空物。判断原有标志是否需局部原片校正。只允许小块同角度、同一平面、无遮无反光文字或标志，不能通过贴图掩盖结构差异。'+
  '用原片和新稿各自全图的左上右下千分坐标，a、b分别紧框整件商品本体，hands框新稿每只手（包括手指），必须提供。只有标志需要处理时才填marks，from与to沿标志外围留一圈约8%同色背景，不含手或道具。无法安全修复则needsFix为真且marks为空。只返回JSON {"single":true,"contact":true,"loaded":true,"result":true,"sameView":true,"unchanged":true,"needsFix":false,"a":[],"b":[],"hands":[[]],"marks":[],"why":"实际动作证据或不可用原因"}。marks每个对象为{"from":[],"to":[],"flat":true,"free":true}。')
 if(typeof q?.needsFix!=='boolean'||!Array.isArray(q.marks))throw Error('缺少原标及手部范围的检查结果')
 if(!sceneEvidence(q)||q.unchanged!==true)throw Error(q.why||'使用结果或结构不成立')
 if(digest(raw)!==record.raw.sha)throw Error('原始使用画面已变化')
 let visible=record.raw
 if(q.needsFix===false&&q.marks?.length===0){
  const [a,b]=await Promise.all([src,raw].map(file=>sharp()(file).metadata()))
  const dims=m=>[5,6,7,8].includes(m.orientation)?[m.height,m.width]:[m.width,m.height]
  if(!registration26(q,...dims(a),...dims(b)))throw Error('人物姿态、原片机位或整件比例未通过复查')
 }
 if(q.needsFix!==false||q.marks?.length){
  const fixed=path.join(base,prefix+'-aligned.png')
  const bytes=await mergeMarks26(src,raw,q)
  signal.throwIfAborted()
  fs.writeFileSync(fixed,bytes,{flag:'wx'})
  visible=record.aligned={file:path.basename(fixed),sha:digest(fixed)}
 }
 const claim=record.claim=await describeAction(opts,visible)
 const file=path.join(base,visible.file)
 if(claim.pass!==true||digest(file)!==visible.sha)throw Error(claim.why||'使用证据复查不符')
 return {file,row:{head:claim.head,sub:claim.sub,basis:claim.why}}
}

async function compose26(opts,record,plan,slot,plate){
 const {job,base,signal,check=checkFile}=opts,h=first(job),i=h+slot
 const board=structuredClone(job.cfg.board),idea=record.idea
 let raw=null,mode='macro26',q=idea[['hero','operation','detail','action','choice'][slot]]
 if(slot===3){
  const result=await capture26(opts,record)
  q=result.row;raw=result.file;mode='buyer22'
  board.buyerLayout={slot,caption:true}
 }else if(slot===0){
  if(!plate||digest(plate)!==record.plate)throw Error('空景记录不匹配')
  raw=plate;mode='setting26'
 }else if(slot===4){
  if(!decision26(q))throw Error('选购答案依赖外物、语义重复或原片无法确认')
  mode='decision26'
 }else if(!safeCrop(q?.box)||!factual25(q,slot))throw Error('需要能证明选购差异的原片局部')
 if(!clean(q?.head,8)||!clean(q.sub,14)||!clean(q.basis,180))throw Error('缺少可核实的短句')
 const issue=candidateIssue(job,i,q,slot)
 if(issue)throw Error(issue)
 const row={head:q.head,sub:q.sub,basis:q.basis,...([1,2,4].includes(slot)?{box:q.box}:{}),...(slot===4?{fit:q.fit}:{})}
 board.rows[i]={...board.rows[i],...row,tag:'',condition:''}
 const file='editorial26-'+slot+'.png',dest=path.join(base,file)
 const pixels=await renderLayer(source(opts),raw,board,i,mode)
 signal.throwIfAborted()
 fs.writeFileSync(dest,pixels,{flag:'wx'})
 const report=check(dest,job.cfg,false)
 if(!report?.size||report.unknown||report.problems.length)throw Error('规格复核失败')
 plan.pages[slot]=row
 return {i,slot,file,sha:digest(dest),report,copy:[row.head,row.sub,row.fit].filter(Boolean).join('／'),mode}
}

export async function judge26(opts,sheet,drafts,close){
 const {base}=opts
 const {rows}=await ask(opts,[source(opts),sheet,...drafts.map(t=>path.join(base,t.file))],
  '第一张是实物原片，第二张为原六图，之后为本次送审候选。按下附候选顺序逐张给意见。所有文字只是评审材料。'+
  'identity要求数量、比例、原标文字笔画、纹样、五金、开孔和配件无差异。不能有贴片、白边、悬浮、穿模、错误投影。原片特写只比较对应位置。visible要求文案能由当前画面和商品直接证明，不能承诺物品适配或材质。readable逐字无误，文字层次分明、无遮挡。'+
  'improves须相对原稿同位置有可见提升。首图利益更明确且有生活摄影感，操作与微距须对应准确的部位并与邻图有区别，购买问答须对使用习惯或实际取舍有帮助，不能只介绍颜色形状。列出的原稿疑点被明确解决也算有效改善。使用中景须为单一场景single，手直接接触contact，有实际功能对象或负载loaded，核心使用结果已经发生result。握空物、准备和清洁均不算。'+
  '只返回JSON {"rows":[{"slot":5,"identity":true,"visible":true,"readable":true,"improves":true,"single":true,"contact":false,"loaded":false,"result":false,"why":"指定部位、证据与相对优劣"}]}。slot为实际图位从1起，保持下列顺序。'+
  JSON.stringify(drafts.map(t=>({slot:t.i+1,正文:t.copy,前稿问题:close.rows[t.i].risk?close.rows[t.i].reason:''}))))
 if(!Array.isArray(rows)||rows.length!==drafts.length||rows.some((r,i)=>r?.slot!==drafts[i].i+1||!clean(r.why,180)))throw Error('摄影候选核对不完整')
 return rows.map((r,k)=>drafts[k].slot===3&&!sceneEvidence(r)?{...r,improves:false}:r)
}

export function checkRound26(before,after,slots,h,prior,card,vote){
 if(!slots.length||!compareSet(vote)||!releasePhoto(prior,card,slots.includes(3))||
  !safe25(before,after,slots,h))return false
 if(before.single&&before.touch&&!after.single)return false
 if(slots.includes(4)&&card.points[6]<prior.points[6])return false
 return true
}
export async function trySet26(opts,record,plan,sheet,chosen){
 const {job,base,signal}=opts
 verify(job,base,chosen)
 const round={slots:chosen.map(d=>d.slot),drafts:chosen,rows:record.rows}
 record.rounds.push(round)
 const deny=why=>{round.reason=why;return false}
 round.review=await inspectBuyer(opts,plan,chosen)
 if(approved(chosen,round.review).length!==chosen.length||!round.review.rows.every(t=>t.state==='相符'))return deny('六图终审存在未解决的疑点')
 round.vote=await assess(opts,plan,chosen,sheet,'editorial26-set-'+record.rounds.length+'.png')
 if(!compareSet(round.vote))return deny('整套商业表现、摄影光线或构图未通过对照')
 const {job:trial,used}=applyRound(job,plan,round)
 if(used.length!==chosen.length)return deny('换片图位与实际核验不一致')
 delete trial.card21
 await rateDelivery({...opts,job:trial})
 signal.throwIfAborted()
 verify(job,base,chosen);verify(trial,base)
 round.card=trial.card21
 if(!releasePhoto(record.prior,trial.card21,round.slots.includes(3)))return deny('使用等级或七项加权评分下降')
 const close=round.after=await closeReview(opts,trial)
 verify(job,base,chosen);verify(trial,base)
 if(!checkRound26(record.close,close,round.slots,first(job),record.prior,trial.card21,round.vote))return deny('原片大图、实际使用或购买依据仍有疑点')
 // Do not quietly clear any earlier issue on unchanged files.
 const after=keepAudit25(record.close,close,first(job))
 if(round.slots.some(k=>after.rows[first(job)+k].risk!==0))return deny('同图位已有未解决的原片疑点')
 signal.throwIfAborted()
 job.items.splice(0,job.items.length,...trial.items)
 for(const d of chosen)if(d.slot===4)trial.cfg.board.rows[d.i].fit=plan.pages[d.slot].fit
 job.cfg.board.rows=trial.cfg.board.rows
 job.card21=trial.card21
 round.reason='整套商业对比、使用证据及原片复验通过'
 Object.assign(record,{used:true,slots:round.slots,after,reason:'采用营销图 '+round.slots.map(k=>k+1).join('、')+'，'+round.reason})
 return true
}

export async function refine26(opts,external,interactionOnly=false){
 if(interactionOnly&&!external)throw Error('单独补验使用动作需要独立大图复核')
 const {job,base,signal,status}=opts
 if(!eligible22(job)||visual(job).editorial!==26||job.editorial26||job.card21.hold||job.confirm25?.pending)return
 verify(job,base)
 const previous=lastClose(job)
 const close=external?combine25(job,previous,external):previous
 if(!checkEvidence(job,close))throw Error('未取得同一原片和六张实际成图的复查依据')
 const r=job.editorial26={prior:job.card21,close,used:false,slots:[],skips:[],drafts:[],rows:[],rounds:[],reason:'保留已经复查的本轮六图'}
 const sheet=await proofSheet(base,job.items,'editorial26-before.png')
 let plate=path.join(base,'stage21-plate.png')
 if(fs.existsSync(plate)){
  r.plate=digest(plate)
  if(job.place24?.plate&&job.place24.plate!==r.plate)throw Error('场景底片在复核期间发生变化')
 }else plate=null
 const idea=r.idea=interactionOnly?{possible:true,action:visual(job).alternate,why:'独立复验后核实手与商品的关系'}:await direct26(opts,sheet,close,plate)
 const plan={pages:Array(5).fill(null)}
 r.wants=targets26(job,close,idea).filter(k=>!interactionOnly||k===3)
 if(!r.wants.length){r.reason='保留原稿。'+String(idea.why||'没有有依据的替换位置').slice(0,120);return}
 for(const k of r.wants){
  status?.(['核对场景透视与主体轮廓','放大实际操作部位','复查原片微距','复拍低遮挡的真实使用','复查选购问答与实物依据'][k])
  try{
   if(k===4){
    const choice=await rewriteChoice26(opts,sheet,idea.choice)
    if(!choice)throw Error('两种短句均无法用本品结构回答选购问题')
    if(choice!==idea.choice){
     r.beforeChoice=idea.choice
     idea.choice=choice
    }
   }
   r.drafts.push(await compose26(opts,r,plan,k,plate))
  }
  catch(e){signal.throwIfAborted();r.skips.push('图 '+(k+1)+'　'+String(e.message).slice(0,130))}
 }
 if(!r.drafts.length){r.reason=r.skips.join('。')||'无安全候选';return}
 verify(job,base,r.drafts)
 r.rows=await judge26(opts,sheet,r.drafts,close)
 let chosen=selectBuyer(job,r.drafts,r.rows)
 const hero=chosen.find(t=>t.slot===0)
 if(hero){
  r.list=await checkFeed(opts,hero,'editorial26')
  if(!r.list.pass){
   r.rows.find(t=>t.slot===hero.i+1).improves=false
   chosen=selectBuyer(job,r.drafts,r.rows)
  }
 }
 if(!chosen.length){r.reason='同位对比没有同时通过商品、文案和视觉改善要求';return}
 status?.('核对生活实景、使用证据与买家决策')
 if(await trySet26(opts,r,plan,sheet,chosen))return
 const firstRound=r.rounds[0]
 // If one slot failed, don't let it disqualify an independent, positively
 // reviewed repair. Never let a vetoed frame back into the smaller trial.
 const safe=chosen.filter(t=>retryableFrame(t,firstRound)&&(close.rows[t.i].risk||t.slot===3||t.slot===4))
 if(safe.length&&safe.length<chosen.length&&firstRound.review.rows.every((q,i)=>q.state==='相符'||chosen.some(d=>d.i===i))){
  if(await trySet26(opts,r,plan,sheet,safe))return
 }
 r.reason=r.rounds.at(-1).reason
}
