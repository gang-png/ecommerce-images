import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {guard,checkFile} from './codex.mjs'
import {renderLayer} from './scene.mjs'
import {writeProof} from './finish-cover.mjs'
import {offerAllowed} from './conversion.mjs'
import {shots} from './public/model.mjs'
import {proofSheet} from './whole-set.mjs'
import {crossCheck} from './calibration.mjs'
import {createRequire} from 'node:module'
import os from 'node:os'
const require=createRequire(import.meta.url)
const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
export function needsTitle(job){
 const v=job.cfg?.board?.campaign?.visual
 if(!job.release20||job.release20.title||v?.calibrate!==20||!v.noun||job.parent||!job.automatic)return false
 const s=shots(job.cfg),h=s.findIndex(x=>!x.white),it=job.items[h]
 return h>=0&&!s[h].silent&&!!job.items[h+3]?.scene&&!!it?.final20&&
  (it.final20.replaced||!(it.copy||'').split('／')[0].includes(v.noun)||it.final20.state!=='相符')
}
export function titleValid(head,sub,noun){
 return typeof head==='string'&&typeof sub==='string'&&!!noun&&head.includes(noun)&&head.length<=8&&sub.length>=5&&sub.length<=14&&
  !/素白|外观简洁|一目了然|清晰可见|分界清晰|两端易分辨|建议另选|看得清|更显眼|辨识度|尽收眼底|好看|一眼可见/.test(sub)
}
export async function restoreBenefit(opts){
 if(!needsTitle(opts.job)||opts.signal.aborted)return
 await reviewBenefit(opts,false)
 await ensureNoun(opts)
}
export function namedClaim(copy,noun){
 const [title,sub]=(copy||'').split('／')
 if(!title||!sub||!noun||title.includes(noun)||title.length+noun.length>8||/[？?！!]$/.test(title))return
 const max=Math.min(title.length,noun.length)
 let length=0
 for(let i=1;i<=max;i++)if(title.endsWith(noun.slice(0,i)))length=i
 return {head:title+noun.slice(length),sub}
}
export async function ensureNoun(opts){
 const {job,signal}=opts,r=job.release20
 if(!r?.title||r.noun||r.title.used||signal.aborted)return
 const h=shots(job.cfg).findIndex(s=>!s.white)
 if(job.items[h]?.final20?.state!=='相符'||!job.items[h].final20.replaced)return
 const pitch=namedClaim(job.items[h].copy,job.cfg.board.campaign.visual.noun)
 if(pitch)await reviewBenefit(opts,true,pitch)
}
async function reviewBenefit({job,base,run,signal,check=checkFile},plain,named){
 const prefix=plain?'noun-':'name-'
 const {cfg,items}=job,board=structuredClone(cfg.board),c=board.campaign,v=c.visual
 const h=shots(cfg).findIndex(s=>!s.white),it=items[h]
 const record=job.release20[plain?'noun':'title']={before:it.file,priorCopy:it.copy,used:false,why:'未取得合格的新文案',passes:[],drafts:[]}
 const src=path.join(base,job.refs[0]),old=path.join(base,it.file),plate=path.join(base,items[h+3].scene)
 const ask=async(files,prompt)=>{
  const {answer}=await run({cwd:base,signal,copy:true,files,prompt:guard+'只审图，不生图。'+prompt})
  return JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
 }
 const valid=()=>sha(src)===job.release20.first.hashes[0]&&items.every(q=>sha(path.join(base,q.file))===q.final20.sha)
 if(!valid())throw Error('终审后图片已变化')
 const prior=await proofSheet(base,items,prefix+'prior.png')
 const pitch=named||await ask([src,prior,plate],'第1张为商品原片，第2张为当前六图，第3张是生活场景。补救首图丢失品名和利益的情况。只返回JSON {"head":"带品名的差异短标题","sub":"一个看得见的好处"}。标题完整保留“'+v.noun+'”，总长4到8字。副句6到13字。让看到商品静物的顾客直接明白一个具体使用好处，以原片能证明的设计说明能省什么麻烦。无需展示动作也能成立，避免许诺效果、尺寸、适配、场景中没有的物品、空泛美感、自说显眼或计数部件。不要重复后五格。'+JSON.stringify({商品:cfg.name,可见:c.facts,未知:c.unknown,顾虑:board.sales?.doubt,其他标题:board.rows.map(x=>x.head)}))
 const {head,sub}=pitch
 if((!plain&&!titleValid(head,sub,v.noun))||!offerAllowed(job,h,{head,sub},false)||signal.aborted)return
 record.copy=head+'／'+sub
 Object.assign(board.rows[h],{head,sub,tag:'',condition:''})
 c.proof19={tone:job.commerce?.tone||'warm'}
 const keys=['original'],files={original:old},proofs={original:prior},offers={}
 for(const mode of (plain?['day','setting']:['day','counter'])){
  if(signal.aborted)return
  const bytes=await renderLayer(src,plate,board,h,mode)
  if(!bytes)continue
  const file=prefix+mode+'.png',dest=path.join(base,file)
  writeProof(dest,bytes)
  const report=check(dest,cfg,false)
  if(!report.size||report.unknown||report.problems.length)continue
  const draft={file,key:mode,sha:sha(dest)}
  record.drafts.push(draft)
  offers[mode]={...it,...report,file,copy:record.copy,previous:it.file,layout:true,frame:mode==='day'?'实拍主体 · 购买利益':mode==='setting'?'实拍主体 · 场景分栏':'实拍主体 · 生活台面',unknown:false}
  keys.push(mode);files[mode]=dest
  proofs[mode]=await proofSheet(base,items.map((q,k)=>k===h?offers[mode]:q),prefix+'page-'+mode+'.png')
 }
 if(keys.length===1)return
 const sharp=require(require.resolve('sharp',{paths:[process.cwd(),path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
 const order=keys.slice()
 if(parseInt(job.release20.first.hashes[0].slice(-1),16)%2)order.reverse()
 for(const [turn,size]of [144,216].entries()){
  if(signal.aborted)return
  if(turn)order.reverse()
  const strip=path.join(base,prefix+'thumb-'+turn+'.png')
  const layers=await Promise.all(order.map(async(k,i)=>({input:await sharp(files[k]).resize(size,size,{fit:'contain',background:'white'}).png().toBuffer(),left:i*(size+8)+4,top:4})))
  writeProof(strip,await sharp({create:{width:(size+8)*keys.length,height:size+8,channels:3,background:'#ddd'}}).composite(layers).png().toBuffer())
  const {rows}=await ask([strip,src,...order.map(k=>files[k]),...order.map(k=>proofs[k])],
   '第1张为匿名列表，按商品一眼辨识、明确购买好处、场景自然程度综合排名，1最好、相同可并列。第2张唯一实物依据。接下来'+keys.length+'张是对应首图大图，最后'+keys.length+'张是对应完整六图，均与列表左到右同序。逐张核对大图并结合完整套图。identity原标纹样、五金、外形比例和数量完全一致，grounded边缘自然无残留白块、锯齿、悬浮，legible标题清楚且有准确品名，evidence副句利益有眼前可见依据且不夸大，coherent整套统一而不丢证据。拿不准填false。score按吸引、理解、信任、购买决策各0至5整数。只返回JSON {"rows":[{"rank":1,"score":[4,4,4,4],"identity":true,"grounded":true,"legible":true,"evidence":true,"coherent":true,"why":"对照原标与使用利益，40字内"}]}。rows严格'+keys.length+'条。')
  record.passes.push({size,order:[...order],rows})
 }
 const vote=crossCheck(keys,record.passes,{counter:true,day:true,setting:true})
 Object.assign(record,vote,{why:vote.reason})
 if(vote.winner==='original'||signal.aborted||!valid())return
 const draft=record.drafts.find(q=>q.key===vote.winner)
 if(sha(files[draft.key])!==draft.sha)throw Error('终审后候选已改变')
 const reason=record.passes.map(p=>p.rows[p.order.indexOf(draft.key)].why).join('。')
 const candidate=offers[draft.key]
 candidate.review='相符 · '+reason
 candidate.final20={state:'相符',sha:draft.sha,reason,replaced:true,prior:it.review}
 items[h]=candidate;cfg.board.rows[h]=board.rows[h]
 record.used=true
}
