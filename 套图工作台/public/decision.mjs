import {autoDetails} from './auto.mjs'
import {shots,copyConflicts} from './model.mjs'

export async function prepareSet(src,cfg,result,choose){
 const next={...cfg,board:result.board}
 const plan=shots(next)
 const layout=()=>autoDetails(src,plan,next.board,result.boxes,cfg,result.face,result.cleanWhite||result.padPhoto)
 let parts=await layout()
 if(parts.variants?.length===3){
  const reviewed=await choose(next,parts.variants)
  next.board=reviewed.board
  const hero=plan.findIndex(s=>!s.white)
  const clean=await layout()
  if(clean.locked[hero]!==parts.variants[next.board.campaign.winner])throw Error('首图与评审版本不一致')
  parts=clean
 }
 const conflicts=copyConflicts(next,next.board.rows.map(r=>({copy:[r.head,r.sub,r.tag].join('，')})))
 if(conflicts.length)throw Error(conflicts.join('，')+'，请核对后再制作。')
 return {next,...parts}
}
