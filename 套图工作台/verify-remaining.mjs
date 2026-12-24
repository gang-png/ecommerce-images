import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {renderLayer,layerPrompt} from './scene.mjs'
import {readChoice} from './in-context.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {inspectionPrompt,parseInspection} from './inspect-set.mjs'

// A failed interaction must not become evidence just because it is attractive.
export function needsContact(it){
 return !!(it?.demo&&!it.demo.use&&it.demo.contact===false&&it.demo.identity===true&&!it.layout&&
  !it.contactProof&&/^(待核|需要重做|需重做)/.test(it.review||''))
}
export async function verifyRemaining({job,base,signal,run,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(!job.automatic||job.parent||!b?.campaign?.visual||b.wear||signal.aborted)return
 const hero=shots(cfg).findIndex(s=>!s.white),near=hero+1,life=hero+3
 const photo=path.join(base,job.refs[0])
 for(const i of [hero,life,near]){
  if(signal.aborted)return
  const it=items[i],action=i===near
  if(!it.inspection||it.recovery||(action?!needsContact(it):!/^需(要)?重做/.test(it.review||'')))continue
  const file=action?'contact-result.png':i===hero?'cover-safe.png':'life-safe.png'
  const dest=path.join(base,file)
  if(action){
   const prompt=guard+'只生成一张1:1电商操作特写。首图是唯一商品实物依据，第二张是接触失败稿。必须修正第二张中的接触问题。成人两指必须正在捏住、握实可见部位，若展示收纳，手指仍捏着收纳物上端，下端已经落在可见的格底。不要展示松手后或即将接触的瞬间。原标、结构、部件及方向逐一保留，不能擅自打开。用'+cfg.language+'两行短文案，8字内标题和14字内副句写可见动作与好处，距边缘至少12%，不承诺效果、尺寸或随附。'+JSON.stringify({品名:cfg.name,事实:b.campaign.facts,问题:it.demo.reason,禁用标题:b.rows.map(r=>r.head)})
   const {image}=await run({cwd:base,files:[photo,path.join(base,'demonstration.png')],signal,prompt})
   if(signal.aborted)return
   fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
  }else{
   let plate=null
   if(i===life){
    const {image,answer}=await run({cwd:base,files:[photo],signal,prompt:layerPrompt(b)+' 针对上稿问题重新构图。'+JSON.stringify({避免:it.review})})
    if(signal.aborted||/需(要)?重做/.test(answer||''))continue
    plate=path.join(base,'life-plate.png')
    fs.copyFileSync(image,plate,fs.constants.COPYFILE_EXCL)
   }
   const png=await renderLayer(photo,plate,b,i,i===hero?'native':'scene')
   if(signal.aborted)return
   fs.writeFileSync(dest,png,{flag:'wx'})
  }
  const report=check(dest,cfg,false)
  if(report.problems.length||report.unknown||!report.size)continue
  let verdict,copy=it.copy
  if(action){
   const {answer}=await run({cwd:base,files:[photo,path.join(base,it.file),dest],signal,copy:true,prompt:guard+'仅比对首张实物、第二张现稿和第三张补拍。第三张商品结构标志和件数完全一致、可见手指牢牢接触且受力、动作带来可证的好处、标题副句真实清楚、整图比旧稿准确有说服力才采用。任何不确定或悬空均不通过。只回JSON {"identity":true,"contact":true,"benefit":true,"copy":true,"better":true,"head":"逐字标题","sub":"逐字副句","reason":"可见依据和取舍，限60字"}。'})
   verdict=readChoice(answer)
   copy=verdict.head+'／'+verdict.sub
   if(copyConflicts(cfg,items.map((a,k)=>({copy:i===k?copy:a.copy||''}))).length){verdict.use=false;verdict.reason='文案冲突'}
   it.contactProof=verdict
  }else{
   const files=[photo,...items.map((a,k)=>k===i?dest:path.join(base,a.file))]
   const {answer}=await run({cwd:base,files,signal,copy:true,prompt:inspectionPrompt(job,true)+'尤其确认上一轮第'+(i+1)+'格的风险已消除。'+JSON.stringify(it.review)})
   const result=parseInspection(answer)[i]
   verdict={use:result.state==='相符',reason:result.reason}
  }
  it.recovery={...verdict,file,prior:it.review}
  if(!verdict.use||signal.aborted)continue
  if(action)Object.assign(b.rows[i],{head:verdict.head,sub:verdict.sub})
  Object.assign(it,{...report,copy,file,previous:it.file,layout:!action,unknown:false,review:'相符 · '+verdict.reason,
   frame:action?'操作特写 · 验证受力':i===hero?'原底复排 · 核验结构':'生活环境重拍 · 商品原片分层'})
 }
}

export async function sceneSpread({job,base,signal,run,check=checkFile}){
 const {cfg,items}=job,b=cfg.board
 if(!job.automatic||job.parent||!b?.campaign?.visual||b.wear||signal.aborted)return
 const i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(!it?.scene||it.spread||!it.inspection||!/^需(要)?重做/.test(it.review)||!/留白|空位|承托面|下方|地面/.test(it.review))return
 const src=path.join(base,job.refs[0]),file='scene-spread.png',dest=path.join(base,file)
 const bytes=await renderLayer(src,path.join(base,it.scene),b,i,'spread')
 if(signal.aborted)return
 fs.writeFileSync(dest,bytes,{flag:'wx'})
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size)return
 const files=[src,...items.map((a,k)=>k===i?dest:path.join(base,a.file))]
 const {answer}=await run({cwd:base,files,signal,copy:true,prompt:inspectionPrompt(job,true)+'第四张为分栏候选，原空景底部未能预留完整承托面，不能用于直接合成。复验新构图的环境是否与实物明确隔开、人物和环境是否完整可信、产品与文案能否互证。若仍有遮挡、误导、明显不合理或使用效果无依据，不得通过。'})
 const result=parseInspection(answer)[i]
 it.spread={use:result.state==='相符',reason:result.reason,file,prior:it.review}
 if(!it.spread.use||signal.aborted)return
 Object.assign(it,{...report,file,previous:it.file,layout:true,unknown:false,review:'相符 · '+result.reason,frame:'生活场景与原片分栏复验'})
}
