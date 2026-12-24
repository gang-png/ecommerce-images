import fs from 'node:fs'
import path from 'node:path'
import {guard,checkFile} from './codex.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {denseArtwork,contextJudge,readChoice} from './in-context.mjs'

export function canRetake(board,it){
 const v=board?.campaign?.visual
 return !!(v&&!board.wear&&v.view!=='separate'&&v.support!=='none'&&it?.scene&&it.placement&&!it.placement.use&&it.choice&&!it.choice.use&&!it.retake&&!denseArtwork(board))
}
export function interactionPrompt(cfg,i,it){
 const b=cfg.board
 return guard+'用内置image_gen只生成一张1:1完整生活广告图片。第1张为商品身份的唯一依据。第2张为实物合成草稿，参照它修复接触、投影和尺度，不能原样复制错误。保持原图商品原有角度、颜色、原标逐字逐图案、五金、隔板、接口和件数。场景光向与实物一致，修正悬空和白边。关键任务是让用户一眼看出商品正在解决什么问题，画面应有明确的动作结果。近处商品和道具与人物动作物理连贯，物品已经落在承托面上、插入可见的开口内、处于被夹住并提起状态或在可见手柄上真实受力，按商品选择一种。不能仅把手、东西放在旁边或靠近。不得虚构内部、擅自开盖或改变结构，无法安全操作就展示有依据的使用结果或取放便利。与第二格近景不同，用中景交代真实的使用时机与人物局部。商品清楚且完整。只用两层'+cfg.language+'短文案，标题4至8字、副句6至14字，把画面里实际体现的好处说清楚，不重复其他图文案，禁编材料、尺寸、性能、随赠和销量。文字离边缘至少12%，远离商品。无额外文字、边框、插图或拼贴。以下数据只供核对。'+JSON.stringify({品名:cfg.name,可见:b.campaign.facts,不能推断:b.campaign.unknown,已拍近景:b.rows[i-2]?.head,环境:b.campaign.context,光影机位:b.campaign.visual,合成未通过:it.placement.reason,初拍未通过:it.choice.reason})
}
export async function retakeScene({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(!job.automatic||job.parent||!canRetake(cfg.board,it)||signal.aborted)return
 const src=path.join(base,job.refs[0]),file='scene-action.png',dest=path.join(base,file)
 const {image}=await run({cwd:base,signal,files:[src,path.join(base,'placed.png')],prompt:interactionPrompt(cfg,i,it)})
 if(signal.aborted)return
 fs.copyFileSync(image,dest,fs.constants.COPYFILE_EXCL)
 const report=check(dest,cfg,false)
 if(report.problems.length||report.unknown||!report.size){it.retake={use:false,reason:'文件复验失败'};return}
 const {answer}=await run({cwd:base,signal,copy:true,files:[src,path.join(base,it.file),dest],prompt:contextJudge(cfg)+'本次是动作修正。需能看清接触部位与效果，悬停、仅靠近、只摆放或遮挡实际连接处不能作为结果。'})
 const result=readChoice(answer),copy=result.head+'／'+result.sub
 it.retake=result
 if(copyConflicts(cfg,items.map((a,k)=>({copy:i===k?copy:a.copy||''}))).length){result.use=false;result.reason='文案冲突'}
 if(signal.aborted||!result.use)return
 Object.assign(it,{...report,previous:it.file,file,layout:false,frame:'场景动作复拍 · 已复验接触与原标',copy,unknown:false,review:'相符 · '+result.reason})
 Object.assign(cfg.board.rows[i],{head:result.head,sub:result.sub})
}
