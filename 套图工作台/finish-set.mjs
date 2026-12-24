import fs from 'node:fs'
import path from 'node:path'
import {renderLayer} from './scene.mjs'
import {guard,checkFile} from './codex.mjs'
import {shots,copyConflicts} from './public/model.mjs'
import {contextPrompt,contextJudge,readChoice,placementJudge,denseArtwork} from './in-context.mjs'
export function actionMode(it){
 if(it?.inspection?.final!=='重做')return ''
 const {prior,first}=it.inspection
 if(first.state!=='重做'&&!it.problems?.length&&/边距|留白|偏左|偏低|偏右|安全区/.test(prior.review)&&
 !/变形|偏差|差异|不一致|错位|不准确|缺失|遮挡|多出|悬空|错误|不符|画错|错字|不一致|失真|多了|少了|穿模/.test(prior.review))return 'margin'
 return 'still'
}
// A safety frame can repair spacing only. A separate visual check is mandatory.
export async function resolveAction({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,i=shots(cfg).findIndex(s=>!s.white)+1,it=items[i]
 const mode=actionMode(it)
 if(!mode)return
 const ask=async(files,prompt)=>{
  const {answer}=await run({cwd:base,files,signal,prompt:guard+prompt,copy:true})
  return JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1))
 }
 const ref=path.join(base,job.refs[0]),before=path.join(base,it.file)
 const board=structuredClone(cfg.board),row=board.rows[i]
 let copy=it.copy
 if(mode==='still'){
  const answer=await ask([ref],'只做图文核对。退回原片静物展示，针对'+cfg.name+'的实际使用需求写原图能直接证明的结构和购买好处，不能暗示已经演示操作。不写未知信息、数字、材料和性能。与这些已有标题不同：'+JSON.stringify(board.rows.map(r=>r.head))+'。用'+cfg.language+'，只返回JSON {"head":"8字内具体短标题","sub":"14字内通顺副句"}')
  if(!answer.head||!answer.sub||typeof answer.head!=='string'||typeof answer.sub!=='string'||answer.head.length>8||answer.sub.length>14||/[<>%\n0-9]|实测|承重|保证|绝对|赠送/.test(answer.head+answer.sub))throw Error('实拍回退文案未通过核对')
  row.head=answer.head;row.sub=answer.sub
  copy=row.head+'／'+row.sub
  if(copyConflicts(cfg,items.map((v,j)=>({copy:i===j?copy:v.copy||''}))).length)throw Error('实拍回退文案有冲突')
 }
 const file='action-'+mode+'.png',candidate=path.join(base,file)
 const png=await renderLayer(mode==='still'?ref:before,null,board,i,mode)
 if(signal.aborted)return
 fs.writeFileSync(candidate,png,{flag:'wx'})
 const checked=check(candidate,cfg,false)
 if(checked.problems.length||checked.unknown||!checked.size)return
 const v=await ask([ref,candidate],'只复核实图。第一张是'+cfg.name+'原片，第二张是'+(mode==='margin'?'完整操作图加留白边框，已在四边各加8%以上留白':'商品实拍静物排版，不是操作演示')+'。检查商品结构、标识、零件、手势与文字。明确结构冲突才标重做，看不清或未验证的卖点应标待核。对照文案'+JSON.stringify(copy)+'。只返回JSON {"state":"相符或待核或重做","reason":"具体依据，40字内"}')
 it.actionCheck={mode,file,state:v.state,reason:String(v.reason||'').slice(0,130),used:false}
 if(!['相符','待核'].includes(v.state)||!it.actionCheck.reason||signal.aborted)return
 it.actionCheck.used=true
 Object.assign(it,{...checked,previous:it.file,file,copy,unknown:v.state==='待核',review:v.state+' · '+it.actionCheck.reason})
 if(mode==='still'){it.layout=true;it.frame='原片结构说明，未展示动作';Object.assign(cfg.board.rows[i],{head:row.head,sub:row.sub})}
}
export async function fuseScene({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,i=shots(cfg).findIndex(s=>!s.white)+3,it=items[i]
 if(!it.scene||it.live?.use)return
 const v=cfg.board.campaign?.visual
 if(v&&(v.view==='separate'||v.support==='none')){
  it.placement={use:false,reason:'无法从原片确定承托关系，实物与环境分开展示'}
  return
 }
 const src=path.join(base,job.refs[0])
 const anchor=path.join(base,'placed.png')
 const backdrop=path.join(base,it.scene)
 const plate=await renderLayer(src,backdrop,cfg.board,i,'anchor')
 if(signal.aborted)return
 fs.writeFileSync(anchor,plate,{flag:'wx'})
 const placed=check(anchor,cfg,false)
 if(!placed.unknown&&placed.size&&!placed.problems.length){
  const response=await run({cwd:base,signal,copy:true,files:[src,path.join(base,it.file),anchor],prompt:placementJudge(cfg)})
  const result=readChoice(response.answer)
  it.placement=result
  if(signal.aborted)return
  if(result.use){
   Object.assign(it,{...placed,previous:it.file,file:'placed.png',frame:'原片抠图入景',unknown:false,review:'相符 · '+result.reason})
   return
  }
 }
 if(denseArtwork(cfg.board)){
  it.choice={use:false,reason:'密集图案保留原片，不重绘主体'}
  return
 }
 const {image}=await run({cwd:base,signal,files:[src,path.join(base,it.scene)],prompt:contextPrompt(cfg,i)})
 if(signal.aborted)return
 const candidate=path.join(base,'in-context.png')
 fs.copyFileSync(image,candidate,fs.constants.COPYFILE_EXCL)
 const report=check(candidate,cfg,false)
 if(report.problems.length||report.unknown||!report.size){it.choice={use:false,reason:'场景图文件检查未通过'};return}
 const {answer}=await run({cwd:base,signal,copy:true,files:[src,path.join(base,it.file),candidate],prompt:contextJudge(cfg)})
 const result=readChoice(answer),copy=result.head+'／'+result.sub
 it.choice=result
 if(copyConflicts(cfg,items.map((v,k)=>({copy:k===i?copy:v.copy||''}))).length){result.use=false;result.reason='文案存在冲突'}
 if(signal.aborted||!result.use)return
 Object.assign(it,{...report,previous:it.file,file:'in-context.png',layout:false,frame:'场景生成 · 已核对商品结构与接触点',copy,unknown:false,review:'相符 · '+result.reason})
 Object.assign(cfg.board.rows[i],{head:result.head,sub:result.sub})
}