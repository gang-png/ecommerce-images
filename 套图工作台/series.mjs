// Compare immutable six-picture sets. The winning set is a separate
// recommendation; generation history and the active job stay unchanged.
import fs from 'node:fs'
import path from 'node:path'
import {digest} from './direction.mjs'
import {eligible22} from './buyer.mjs'
import {ask,checkEvidence} from './photo-audit.mjs'
import {lastClose} from './placement.mjs'
import {proofSheet} from './whole-set.mjs'
import {shots} from './public/model.mjs'

const rating=v=>Number.isInteger(v)&&v>=0&&v<=2
const label=['未确认使用','直接接触','核心用途可见']
const currentVersion=j=>{
 const v=j.cfg?.board?.campaign?.visual
 return v?.lifestyle===28?'V5.28':v?.rebuild===27?'V5.27':v?.editorial===26?'V5.26':v?.series===25?'V5.25':v?.place===24?'V5.24':v?.photo===23?'V5.23':v?.story===17&&!v.retail?'V5.17':'历史任务'
}
export const seriesWeights=Object.freeze([20,15,20,20,10,5,10])
function matchSettings(j,p){
 if(!j?.cfg||!p?.cfg||p.state!=='done'||j.id===p.id||!(j.when>p.when)||p.parent||
    !j.card21?.hashes?.[0]||p.automatic!==true||p.proof||p.redo!=null)return false
 return ['name','brief','platform','language','style','ratio','sequence','mode','smart'].every(k=>j.cfg[k]===p.cfg[k])&&
   ['checks','counts','order'].every(k=>JSON.stringify(j.cfg[k])===JSON.stringify(p.cfg[k]))&&
   shots(j.cfg).map(t=>+t.white).join('')===shots(p.cfg).map(t=>+t.white).join('')
}
export function sameBrief25(j,p){
 return matchSettings(j,p)&&j.card21.hashes[0]===p.card21?.hashes?.[0]
}
export function evidence25(audit,slot=3){
 if(!audit?.single||audit.single!==true||audit.touch!==true)return 0
 if(audit.rows?.[slot]?.risk!==0)return 0
 return audit.result===true?2:1
}
function complete25(q){
 return Array.isArray(q?.points)&&q.points.length===4&&q.points.every(rating)&&
  [q.level,q.light,q.variety].every(rating)&&typeof q.note==='string'&&q.note.trim()&&
  typeof q.conflict==='boolean'
}
export function assess25(candidate){
 const {version,files,hashes,grade:q,audit,source,slot=3}=candidate
 const row={version,id:candidate.id,files:[],hashes:[],score:null,eligible:false,reason:'',action:0}
 const fail=reason=>({...row,reason})
 if(candidate.verified!==true)return fail(candidate.reason||'无法核实六张独立原尺寸图')
 if(!Array.isArray(files)||!Array.isArray(hashes)||files.length!==6||hashes.length!==6||new Set(files).size!==6||
  files.some(f=>typeof f!=='string'||!f)||hashes.some(h=>typeof h!=='string'||!/^[a-f0-9]{64}$/.test(h))||
  new Set(hashes).size!==6)return fail('图位重复或文件不全')
 row.hashes=hashes
 if(!source||!Array.isArray(audit?.hashes)||audit.hashes.length!==7||audit.hashes[0]!==source||
    hashes.some((h,i)=>h!==audit.hashes[i+1]))return fail('复验记录与原片或成图不一致')
 if(!Array.isArray(audit.rows)||audit.rows.length!==6||!audit.rows.every(t=>rating(t?.risk)&&typeof t.reason==='string'&&t.reason.trim())||
   !['touch','single','result'].every(k=>typeof audit[k]==='boolean'))return fail('缺少逐张实物复验或动作依据')
 const issues=audit.rows.flatMap((t,i)=>t.risk?[i+1]:[])
 if(issues.length)return fail('图 '+issues.join('、')+(audit.rows.some(t=>t.risk===2)?' 存在实物偏差':' 仍需核实细节'))
 if(!complete25(q))return fail('缺少同场商业评价')
 if(q.conflict||q.points[2]===0)return fail('同场评审发现实物、文案或信任问题')
 const action=Math.min(q.level,evidence25(audit,slot))
 const scores=[...q.points,q.light,q.variety,action]
 const score=scores.reduce((sum,v,i)=>sum+v*seriesWeights[i]/2,0)
 return {...row,files,action,eligible:true,score,reason:label[action]+'。'+q.note.slice(0,130)}
}
export function chooseSeries25(candidates,current){
 if(!Array.isArray(candidates)||!candidates[current])throw Error('缺少本次六图')
 const origin=candidates[current].source
 const rows=candidates.map(t=>assess25(t.source===origin?t:{...t,verified:false,reason:'原图来源不一致'}))
 const indices=rows.map((_,k)=>k).filter(k=>rows[k].eligible)
 const result={current,winner:null,files:[],rows,reason:'暂无完整通过实物和商业复核的套图，请先核对疑点。'}
 if(!indices.length)return result
 // A verified live-use scene is protected from a purely cosmetic win.
 const live=indices.filter(k=>rows[k].action===2)
 const pool=live.length?live:indices
 const tie=k=>[rows[k].score,candidates[k].grade.points[2],candidates[k].grade.points[3],rows[k].action,k===current?1:0]
 pool.sort((a,b)=>{
  const x=tie(a),y=tie(b)
  for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i]
  return 0
 })
 const winner=pool[0],best=rows[winner]
 return {...result,winner,files:[...best.files],reason:(live.length?'优先保留两轮都能确认的真实使用结果。':'无双重确认的实际使用，按可见证据比较。')+
  (indices.length===1?'仅一套通过全部检查。':'在通过的整套中按商业分比较。')+best.version+' 得分 '+best.score+' / 100，完整保留六张。'}
}

function fileHashes(j,base){
 try{
  for(const name of [j.refs[0],...j.items.map(t=>t.file)]){
   if(!/^[\w-]+\.(?:png|jpg|webp)$/i.test(name)||!fs.lstatSync(path.join(base,name)).isFile())return false
  }
  return [j.refs[0],...j.items.map(t=>t.file)].map(f=>digest(path.join(base,f)))
 }catch{return false}
}
function checked25(j,base){
 if(!eligible22(j)||j.card21.hold)return false
 const hashes=fileHashes(j,base)
 return hashes?.length===7&&j.card21.hashes.length===7&&hashes.every((h,i)=>h===j.card21.hashes[i])
}
function entry(j,base){
 const audit=lastClose(j)
 const files=j.items.map(t=>t.file),verified=!j.confirm25?.pending&&checked25(j,base)&&checkEvidence(j,audit)
 return {id:j.id,version:currentVersion(j),files,hashes:j.card21.hashes.slice(1),source:j.card21.hashes[0],
  slot:shots(j.cfg).findIndex(t=>!t.white)+3,audit,verified,reason:'文件或逐张复核与交付不符'}
}

export async function selectPrevious(opts,history){
 const {job,base,signal}=opts
 if(job.cfg.board.campaign.visual.series!==25||job.selection25||!eligible22(job))return
 const entries=[entry(job,base)],origins=[{prior:job,location:base}]
 const seen=new Set([job.id])
 for(const source of history){
  const {prior,location}=source
  if(seen.has(prior?.id))continue
  const row=await historical25(opts,prior,location)
  if(!row)continue
  entries.push(row);origins.push(source);seen.add(prior.id)
  // Fit one common blind review. Never compare scores from separate reviews.
  if(entries.length===(job.cfg.board.campaign.visual.lifestyle===28?8:job.cfg.board.campaign.visual.rebuild===27?7:6))break
 }
 for(const [i,{prior,location}] of origins.entries()){
  if(reviewHold25(prior,location)){
   entries[i].verified=false
   entries[i].reason='人工复核未放行整套'
  }
 }
 const eligible=entries.map((r,i)=>i).filter(i=>{
  const r=entries[i]
  return r.verified&&r.audit.rows.every(t=>t.risk===0)
 })
 if(eligible.length){
  const seed=job.card21.hashes[0]
  const order=eligible.slice().sort((a,b)=>parseInt(seed.slice(a*2,a*2+2),16)-parseInt(seed.slice(b*2,b*2+2),16))
  const sheets=[]
  for(const k of order){
   const items=entries[k].files.map(file=>({file}))
   sheets.push(await proofSheet(base,items,'series25-'+sheets.length+'.png',origins[k].location))
  }
  const hashes=sheets.map(digest)
  const {sets}=await ask(opts,[path.join(base,job.refs[0]),...sheets],
   '第一张为白底原片，其余为该商品的完整六格套图，按两列三行读。'+(entries[0].slot===4?'首格白底。':'末格白底。')+
   '按照首图一秒点击意愿、利益能否看懂、实物及文案可信度、是否有明确买前选择依据四项打0至2整数，0缺失、1一般、2有力。light摄影光影与接触阴影、variety景别丰富度也各0到2。level只看营销第4张，0无直接接触或有小窗分栏，1手接触商品但停在观察准备，2单一实景手触本品且核心用途已实现。实物或文案有明确偏差时conflict为true。相同画面同分，不按位置偏好。只返回JSON {"sets":[{"points":[2,1,2,1],"light":1,"variety":2,"level":0,"conflict":false,"note":"可见优势及不足"}]}，严格按附件顺序，共'+order.length+'组，不含白底原片。')
  signal.throwIfAborted()
  if(!Array.isArray(sets)||sets.length!==order.length||!sets.every(complete25))throw Error('同场选优缺少完整评审')
  if(sheets.some((f,i)=>hashes[i]!==digest(f)))throw Error('同场样张已变化')
  for(const [pos,k] of order.entries()){
   entries[k].grade=sets[pos]
   const actual=fileHashes(origins[k].prior,origins[k].location)
   if(reviewHold25(origins[k].prior,origins[k].location)||actual?.length!==7||actual[0]!==entries[k].source||entries[k].hashes.some((h,i)=>h!==actual[i+1]))throw Error('同场评审期间交付文件发生变化')
  }
 }
 job.selection25=chooseSeries25(entries,0)
 job.selection25.source=job.card21.hashes[0]
 job.selection25.grades=entries.map(e=>e.grade||null)
 job.selection25.rechecked=entries.map(e=>e.rechecked?e.audit:null)
}

// An older job with no recorded large-file audit must earn one against the
// current source. Never re-score a previous failed audit to try to clear it.
export async function historical25(opts,p,base){
 const {job,signal}=opts
 if(!matchSettings(job,p)||p.refs?.length!==1||p.items?.length!==6)return
 const source=job.card21.hashes[0]
 const version=currentVersion(p)
 if(reviewHold25(p,base))return
 if(version==='V5.17'){
  if(p.card21||!p.items.every(t=>t.review?.startsWith('相符')&&!t.unknown&&!t.problems?.length))return
 }else{
  if(!sameBrief25(job,p)||!eligible22(p))return
  const row=entry(p,base)
  if(row.audit||p.confirm25?.pending||!checked25(p,base))return row
 }
 const hashes=fileHashes(p,base)
 if(hashes?.length!==7||hashes[0]!==source)return
 const files=p.items.map(t=>t.file),slot=shots(job.cfg).findIndex(t=>!t.white)+3
 const row={id:p.id,version,files,hashes:hashes.slice(1),slot,source,rechecked:true,verified:false,reason:'缺少完整历史大图复验'}
 try{
  const {closeBrief}=await import('./photo-audit.mjs')
  const q=await ask(opts,[path.join(opts.base,job.refs[0]),...files.map(f=>path.join(base,f))],
    closeBrief.replace('附件第5张','附件第'+(slot+2)+'张'))
  const actual=fileHashes(p,base)
  if(actual?.length!==7||actual.some((h,i)=>h!==hashes[i]))return row
  row.audit={...q,hashes}
  row.verified=checkEvidence({card21:{hashes}},row.audit)
 }catch{signal.throwIfAborted()}
 return row
}

export function reviewHold25(job,base){
 try{
  const file=path.join(base,'复核.json')
  if(!fs.existsSync(file))return false
  if(!fs.lstatSync(file).isFile())return true
  const decisions=JSON.parse(fs.readFileSync(file,'utf8'))
  return job.items.some((item,i)=>decisions[i]?.file===item.file&&decisions[i].result!=='保留')
 }catch{return true}
}

// The stored decision is a snapshot. Invalidate a stale recommendation for
// display without rewriting the original production record or its scores.
export function readSelection25(job,lookup){
 const pick=job.selection25
 if(!Number.isInteger(pick?.winner))return pick
 const row=pick.rows?.[pick.winner]
 const fail=reason=>({...pick,winner:null,files:[],reason,rows:(pick.rows||[]).map((r,i)=>
  i===pick.winner?{...r,eligible:false,reason,files:[]}:r)})
 const changed='入选任务的原片、文件或图序有变化，请重新复核。'
 try{
  if(!row?.eligible||pick.rows[pick.current]?.id!==job.id||row.files?.length!==6||
     row.hashes?.length!==6||new Set(row.hashes).size!==6)return fail(changed)
  const {prior,location}=lookup(row.id)
  const actual=fileHashes(prior,location),source=pick.source||job.card21?.hashes?.[0]
  if(prior.id!==row.id||prior.state!=='done'||actual?.length!==7||actual[0]!==source||
    row.files.some((f,i)=>prior.items[i].file!==f||row.hashes[i]!==actual[i+1]))return fail(changed)
  if(row.id!==job.id){
   const now=lookup(job.id)
   if(fileHashes(now.prior,now.location)?.[0]!==source)return fail(changed)
  }
  if(reviewHold25(prior,location))return fail('入选稿有人工复核限制，请核实后再导出。')
  return pick
 }catch{return fail(changed)}
}
