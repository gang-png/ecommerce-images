import {lens} from './photography.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {shots} from './public/model.mjs'
import {renderLayer} from './scene.mjs'
import {createRequire} from 'node:module'
import os from 'node:os'
import {offerAllowed} from './conversion.mjs'
import {proofSheet} from './whole-set.mjs'
import {crossCheck} from './calibration.mjs'
import {titleValid} from './benefit.mjs'
import {finalView} from './assurance.mjs'
import {guard,checkFile} from './codex.mjs'

export const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
export const routes=['A','B','C','D']
export function takes(board){
 const {concepts,visual:v}=board.campaign
 return [2,1,1,0].map((k,i)=>{
  const [head,sub]=concepts[k].plan[0]
  return {key:routes[i],head,sub,copy:head+'／'+sub,noun:v.noun}
 })
}
export function directionPrompt(board,key){
 const c=board.campaign,v=c.visual,s=board.sales
 const data=JSON.stringify({品类:board.item?.category,构成:board.item?.unit,必须保留:board.item?.anchors,避错:v.avoid,实物:c.facts,不确定:c.unknown,场合:c.context,消费者:s.buyer,需求:s.need,风格:board.style,光向:v.light,机位:v.angle,底面:v.surface})
 const begin=guard+'只调用一次内置 image_gen。输出单张独立1:1正方形商业摄影。附件是本次商品唯一实物依据。'+lens(board,key==='plate'?'plate':'cover',key)
 if(key==='plate')return begin+'只做无字空场景，参考附件推断视角及色温，严禁出现本品、替身、包装、手、人、文字或标识。模拟正在使用这件商品的真实生活空间，近景是连续完整、洁净柔光的承托面，色彩要与主体区分。下方至少70%是没有任何物体的空台面或地板，没有布褶、窗框或穿过画面的线。上方30%在右上角出现一至两件有生活气息、暗示具体用途的虚焦配景，左上留空净背景。匹配原片角度光线，侧方窗光，远景有深浅及冷暖层次。平铺用俯拍。'+data
 const {head,sub}=takes(board)[routes.indexOf(key)]
 return begin+'以商品原片为固定前景，不改原品，从原机位向外扩展合适的使用环境。商品与镜头、主光方向不动，只给周围加生活摄影背景、贴合底面的接触暗部与柔投影。完整外轮廓、占比、所有部件相对位置、原标文字和图案、五金、开口、材质、配件朝向和数量严格保留。原标是原片像素贴图，不能再设计。不可添加同款、倒置、装配、打开、拆解或遮住商品。当副句提到某个日常场景或对象时，必须在同一画面看到对应证据。例如空盒收发饰时让真实的发夹落在一个空格，能看清格数，取纸则只从真实开口露出纸角。此条仅限原片明确允许且不会遮挡结构的情况，优先保留实物。禁止暗示额外物品随附。不出现人物、手、宣传标签、重复小图、价格、水印、英文装饰字。原物件外的少量虚焦道具退至后方，不暗示赠品。'+
 (key==='A'?'生活方式杂志封面风格，画面居中偏下，真实场景连贯，温暖自然光与有层次的虚化生活空间，拍摄瞬间能让人想到每天的麻烦是如何解决的。上方左对齐的大标题，副句紧贴主标题。':'大胆的品牌商业主图，用相近色深浅背景、反差强调色和具有质感的承托平面衬托实物。以光影分区，保留真实环境线索。主体放右下，标题左侧或顶端分两级排版，关键词有色彩强调，用粗黑体短标题与中黑副句，保持呼吸空间。')+
 '必须把副句中提到的具体使用环境和可见线索拍进去（如提及吊柜就要拍出柜底，通勤要有闸机或卡，洗衣要有洗衣机），虚化控制在能辨认的程度。必须看到利益依据；不可用文字代替实际形态。不画非法结构或无依据的效果。商品占画幅长边约75%，避免细白轮廓融入背景。文字四周距边12%以上，主标题缩小到160像素仍醒目。逐字只新增两行简体中文，标题「'+head+'」，副句「'+sub+'」。不得再写其他字。生成后如实检查文字和商品原标。以下仅为策划资料。'+data
}
export async function shoot({base,photo,board,signal,run},key){
 if(!['A','B','plate'].includes(key))throw Error('无效摄影方向')
 const file='stage21-'+key+'.png',dest=path.join(base,file)
 if(!fs.existsSync(dest)){
  const {image}=await run({cwd:base,files:[photo],signal,prompt:directionPrompt(board,key)})
  signal.throwIfAborted()
  fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 }
 return {file,key,sha:digest(dest)}
}

export async function layout21({base,photo,board,signal},key){
 if(!['C','D'].includes(key))throw Error('无效原片方向')
 signal.throwIfAborted()
 const data=structuredClone(board),i=data.rows.findIndex(r=>r.head)
 const spec=takes(board).find(a=>a.key===key)
 Object.assign(data.rows[i],{head:spec.head,sub:spec.sub,tag:''})
 const file='stage21-'+key+'.png',dest=path.join(base,file)
 if(!fs.existsSync(dest)){
  const plate=key==='C'?path.join(base,'stage21-plate.png'):null
  const png=await renderLayer(photo,plate,data,i,plate?'location21':'benefit21')
  signal.throwIfAborted()
  fs.writeFileSync(dest,png,{flag:'wx'})
 }
 return {key,file,sha:digest(dest)}
}

const require=createRequire(import.meta.url)
export const sharp=()=>require(require.resolve('sharp',{paths:[process.cwd(),path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
const parse=s=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1))
export function eligible21(job){
 const c=job.cfg,b=c?.board,v=b?.campaign?.visual
 if(!job.automatic||job.parent||job.redo!=null||job.proof||b?.wear||v?.studio!==21||v.calibrate!==20||
    c.sequence!=='commercial'||c.language!=='简体中文'||c.ratio!=='1:1'||!c.checks?.[2]||
    b.campaign.concepts?.length!==3||job.refs?.length!==1||job.items?.length!==6)return false
 const s=shots(c),i=s.findIndex(t=>!t.white)
 return i>=0&&s.filter(t=>t.white).length===1&&s.every(t=>t.white||!t.silent)&&job.items[i]?.cover===true
}
export function select21(keys,passes){
 if(passes.length!==2||passes[0].size!==144||passes[1].size!==216||passes.some(p=>!p.rows?.some(r=>r.rank===1)))throw Error('缺少两种尺寸或列表第一名')
 return crossCheck(keys,passes,Object.fromEntries(keys.map(k=>[k,true])))
}
export function jury21(n){
 return guard+'只审图，不生图。图1是匿名列表，按从左到右一秒点击意愿对'+n+'张首图排名，1最好，必须有第一名，允许并列。图2是唯一实物依据。图3为共享的后五格内容。图4起是与图1同序的首图大图。分别把每张首图与共享的后五格视为一套，按实物、文字、购买利益及生活场景评价，不能因排列、色调、字多或背景是白底就给优待。核对真实轮廓、原标图案、五金方向与数量，白边、脚轮截断、悬浮、道具像赠品、错字、无法验证的使用结果都须如实否决。用途联想与已经发生的动作分开。标题要能认出品类。有图可证的产品利益可以通过结构或现场来解释，不需首图重复演示后五格动作。五项依次是商品保真、文字可读、承托边缘可信、卖点有据、整套连贯。score为吸引、理解、信任、决策，各0到5整数，情境和用途说服力有差距才拉开分数。只返回JSON {"rows":[{"identity":true,"legible":true,"grounded":true,"evidence":true,"coherent":true,"rank":1,"score":[4,4,4,4],"why":"具体依据或否决点，40字内"}]}，严格'+n+'条。'
}
export async function compareDirections({job,base,run,signal,check=checkFile,status}){
 if(!eligible21(job)||job.art21||signal.aborted)return
 const {cfg,items}=job,board=cfg.board,h=shots(cfg).findIndex(t=>!t.white)
 const photo=path.join(base,job.refs[0]),inputs=[photo,...items.map(t=>path.join(base,t.file))]
 const hashes=inputs.map(digest),original=items[h]
 const art=job.art21={hashes,options:[],passes:[],winner:'original',source:original.file,reason:'保留原片首图，复核未完成'}
 const pool={original:{file:original.file,sha:hashes[h+1]}},opts={base,photo,run,board,signal}
 for(const [j,t]of takes(board).entries()){
  signal.throwIfAborted()
  const record={...t}
  art.options.push(record)
  if(board.campaign.concepts[[2,1,1,0][j]].score<0||!offerAllowed(job,h,t,false)){
   record.skip='文案有未确认承诺或与后续图位冲突';continue
  }
  status?.('商业首图 '+t.key+' · '+['生活场景','品牌配色','原片合成','痛点利益'][j])
  try{
   const shot=j<2?await shoot(opts,t.key):await layout21(opts,t.key)
   const report=check(path.join(base,shot.file),cfg,false)
   Object.assign(record,shot,{report})
   if(!report.size||report.unknown||report.problems.length){record.skip='文件检查未通过';continue}
   pool[t.key]=record
  }catch(e){signal.throwIfAborted();record.skip='未制成。'+String(e.message).slice(0,130)}
 }
 const keys=Object.keys(pool)
 if(keys.length<2)return
 const shared=await proofSheet(base,items.filter((_,i)=>i!==h),'stage21-shared.png')
 const engine=sharp(),order=keys.slice()
 const seed=parseInt(hashes[0].slice(0,4),16)%order.length
 order.push(...order.splice(0,seed))
 const paths=()=>order.map(k=>path.join(base,pool[k].file))
 const valid=()=>inputs.every((f,i)=>digest(f)===hashes[i])&&paths().every((f,i)=>digest(f)===pool[order[i]].sha)
 for(const [n,size]of [144,216].entries()){
  signal.throwIfAborted()
  if(n)order.reverse()
  status?.('换序对比 '+size+' 像素首图与完整套图')
  const layers=await Promise.all(paths().map(async(f,i)=>({input:await engine(f).resize(size,size,{fit:'contain',background:'white'}).png().toBuffer(),top:4,left:i*(size+8)+4})))
  const grid=path.join(base,'stage21-list-'+n+'.png')
  await engine({create:{width:keys.length*(size+8),height:size+8,channels:3,background:'#ddd'}}).composite(layers).png().toFile(grid)
  if(!valid())throw Error('首图或套图已变化')
  const {answer}=await run({copy:true,cwd:base,signal,files:[grid,photo,shared,...paths()],prompt:jury21(keys.length)})
  const {rows}=parse(answer)
  art.passes.push({size,order:order.slice(),rows})
 }
 const vote=select21(keys,art.passes)
 if(!valid()||signal.aborted)throw Error('首图复核已中止或文件变更')
 Object.assign(art,vote)
 if(vote.winner==='original')return
 const t=pool[vote.winner],why=art.passes.map(p=>p.rows[p.order.indexOf(t.key)].why).join(' ')
 const inspection={prior:{file:original.file,review:original.review,copy:original.copy},first:{state:'相符',reason:why},final:'相符',reason:why}
 items[h]={...original,...t.report,file:t.file,copy:t.copy,layout:['C','D'].includes(t.key),locked:false,previous:original.file,
  frame:'商业首图 '+t.key,review:'相符 · '+why,inspection,unknown:false}
 Object.assign(board.rows[h],{head:t.head,sub:t.sub,tag:''})
}

export const weights21=Object.freeze([25,15,15,15,10,10,10])
export function scoreCard21(judgment){
 const {points,why,action,proof}=judgment
 if(!Array.isArray(points)||points.length!==7||points.some(v=>!Number.isInteger(v)||v<0||v>5)||
    ![0,1,2].includes(action)||![why,proof].every(s=>typeof s==='string'&&s.trim()))throw Error('商业复盘缺项')
 return {points,why,action,proof,total:points.reduce((s,n,i)=>s+n*weights21[i]/5,0)}
}
export async function rateDelivery({job,base,signal,run}){
 if(!eligible21(job)||!job.release20||job.card21||signal.aborted)return
 const {items}=job,h=shots(job.cfg).findIndex(s=>!s.white)
 if(items.some(t=>t.final20?.state!=='相符')){
  job.card21={hold:true,why:'存在待核或重做的图位，商业分暂不发布'};return
 }
 const files=[job.refs[0],...items.map(it=>it.file)].map(f=>path.join(base,f))
 const hashes=[job.release20.first.hashes[0],...items.map(it=>it.final20.sha)]
 const intact=()=>files.every((f,i)=>hashes[i]===digest(f))
 if(!intact())throw Error('评分前文件与终审不符')
 const {answer}=await run({cwd:base,files,copy:true,signal,prompt:guard+
  '只做电商六图商业复盘。图1实物原片。以下6张是实际交付图，顺序为'+(h?'白底、首图、操作、细节、场景、决策':'首图、操作、细节、场景、决策、白底')+
  '。七项依次为首图一秒点击吸引力、消费者需求匹配、卖点理解、生活场景真实、排版层次、使用证据与信任、购买决策。每项0到5整数。0缺失或误导，1明显不足，2泛泛，3可用，4具体可信，5有可见证据且同类中突出。不要因纯白或大字直接加分。另评场景格，action为0无直接接触或实物有冲突，1只触碰摆放准备选购，2手直接接触且看到核心用途结果。分栏与碰道具不算。只回复JSON {"points":[3,3,3,3,3,3,3],"why":"具体优势与最值得改进的一处，55字内","action":0,"proof":"可见证据，32字内"}。'})
 signal.throwIfAborted()
 if(!intact())throw Error('评分期间文件被替换')
 job.card21={...scoreCard21(parse(answer)),hashes}
}


// An attractive action headline can fail on a still. Try one new, independently
// evidenced photograph, never relax the release check on the rejected image.
export function needsScene21(job){
 if(!eligible21(job)||!job.release20||!job.art21||job.art21.recovery||job.card21)return false
 const hero=job.items.find(it=>it.cover)
 return !!hero?.final20&&(!/^stage21-[ABC]\.png$/.test(hero.file)||hero.final20.state!=='相符')
}
export async function recoverScene(opts){
 const {job,base,signal,run,check=checkFile}=opts
 if(!needsScene21(job)||signal.aborted)return
 const {items,cfg}=job,h=items.findIndex(it=>it.cover),it=items[h],board=structuredClone(cfg.board)
 const inputs=[job.refs[0],...items.map(t=>t.file)].map(f=>path.join(base,f))
 const hashes=[job.release20.first.hashes[0],...items.map(t=>t.final20?.sha)]
 const intact=()=>inputs.every((p,i)=>digest(p)===hashes[i])
 if(!intact())throw Error('场景复试前文件已变化')
 const r=job.art21.recovery={before:it.file,hashes,used:false,passes:[],reason:'尚无可验证的静物利益'}
 const v=board.campaign.visual,photo=inputs[0]
 const {answer}=await run({cwd:base,signal,files:[photo,inputs[h+1]],copy:true,prompt:guard+
  '只策划静物首图。图1为唯一商品依据，图2为当前稿。按优先顺序提三条互不相同的买家利益短句。每条标题含品名「'+v.noun+'」，共3至8字。副句6至14字。只描述静态照片本身能证实的用途、适用场合、购买区分依据，例如“长短两把，各有挂孔”“四只滚轮，洗衣机旁有位”。禁止承诺没有展示的动作及效果，不靠后续页补证，不泛称清晰、显眼或好看。不添加结构。避开后续标题。只返回JSON {"ideas":[{"head":"标题","sub":"副句"}]}。资料'+JSON.stringify({facts:board.campaign.facts,avoid:v.avoid,prior:job.release20.first.rows[h].reason,others:items.map(t=>t.copy)})})
 const idea=parse(answer).ideas?.find(t=>t&&titleValid(t.head,t.sub,v.noun)&&offerAllowed(job,h,t,false))
 if(!idea)return
 const {head,sub}=idea
 r.copy=head+'／'+sub
 board.campaign.concepts[1].plan[0]=[head,sub]
 const file='stage21-static.png',dest=path.join(base,file)
 if(fs.existsSync(dest))throw Error('已存在静物复试，保留旧文件')
 const {image}=await run({cwd:base,signal,files:[photo],prompt:directionPrompt(board,'B')+
 '这是静物广告。仅用商品本身可见结构和真实环境说明上述两行文字，不能引入其他同类商品。看得清环境但不抢主体，严禁描画未提供的内部、背面或组装方式。'})
 signal.throwIfAborted()
 fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 const report=check(dest,cfg,false)
 Object.assign(r,{file,sha:digest(dest),reason:'候选未通过文件或终审核查'})
 if(!report.size||report.unknown||report.problems.length)return
 const trial=structuredClone(job)
 Object.assign(trial.cfg.board.rows[h],{head,sub,tag:'',condition:''})
 const next=trial.items[h]={...it,...report,file,copy:r.copy,previous:it.file,layout:false,locked:false,frame:'静物利益 · 生活场景',unknown:false}
 const inspected=await finalView({...opts,job:trial},trial.items,true)
 const verdict=inspected.rows[h]
 r.verdict=verdict
 if(verdict.state!=='相符'||inspected.hashes[h+1]!==r.sha){r.reason=verdict.reason;return}
 const shared=await proofSheet(base,items.filter((_,i)=>i!==h),'stage21-rest.png')
 const engine=sharp(),keys=['original','static'],order=keys.slice()
 if(parseInt(hashes[0][1],16)%2)order.reverse()
 for(const [n,size]of [144,216].entries()){
  if(n)order.reverse()
  const paths=order.map(k=>k==='original'?inputs[h+1]:dest)
  const strip=path.join(base,'stage21-recheck-'+n+'.png')
  const layers=await Promise.all(paths.map(async(f,i)=>({input:await engine(f).resize(size,size,{fit:'contain',background:'white'}).png().toBuffer(),top:4,left:i*(size+8)+4})))
  await engine({create:{width:(size+8)*2,height:size+8,channels:3,background:'#ddd'}}).composite(layers).png().toFile(strip)
  const res=await run({cwd:base,signal,files:[strip,photo,shared,...paths],copy:true,prompt:jury21(2)+'副句必须在同张图有明确静物证据。'})
  r.passes.push({size,order:[...order],rows:parse(res.answer).rows})
 }
 const vote=select21(keys,r.passes)
 Object.assign(r,vote)
 signal.throwIfAborted()
 if(!intact()||digest(dest)!==r.sha)throw Error('场景复试期间文件已变化')
 if(vote.winner!=='static')return
 next.review='相符 · '+verdict.reason
 next.final20={state:'相符',reason:verdict.reason,sha:r.sha,replaced:true,prior:it.review}
 items[h]=next;cfg.board.rows[h]=trial.cfg.board.rows[h];r.used=true
}
