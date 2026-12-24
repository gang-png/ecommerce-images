import path from 'node:path'
import fs from 'node:fs'
import {shots,copyConflicts} from './public/model.mjs'
import {guard,checkFile} from './codex.mjs'
import {denseArtwork,readChoice} from './in-context.mjs'

export function needsUse(it,b){
 if(denseArtwork(b)||it.actionCheck?.mode==='still')return false
 return /靠近|轻触|悬在|留缝|间隙|轻搭|尚未|未接触|未放入|触碰|未插入|没有接触/.test([it.frame,it.copy,it.review].join(' '))
}
export async function demonstrate({job,base,run,signal,check=checkFile}){
 const {cfg,items}=job,b=cfg.board,idx=shots(cfg).findIndex(s=>!s.white)+1,it=items[idx]
 if(!needsUse(it,b)&&!needsRepair(it,b))return
 const ref=path.join(base,job.refs[0]),before=path.join(base,it.file),out=path.join(base,'demonstration.png')
 if(!fs.existsSync(out)){
  const prompt=guard+'使用一次内置image_gen，制作一张1:1商业操作近景图。图1是商品唯一外观依据，图2为旧构图。首要修复是道具未接触或仅靠近，画面必须让人看见已完成的动作和用途。务必按本商品选择一个：纸巾从原有出纸口自然连贯抽出，卡套下半截确实插入可见网袋，夹尖两侧同时接触一小片水果将其夹离果盘，笔确实斜放在长格内，手柄实际放在斜托上受力，菜板平放架下。其他产品按实拍可见结构完成真实动作。不能打开未知盖子或虚构内部，无法验证开合的改为展示实际手握与取放本体。不能新增开孔、盖、提手、连接件。实物结构、数量、原标、纸口朝向、隔板全部与图1相同。不能把场景道具说成随附或承诺通用适配。保持自然光影，主体占画面约65%，真实杂志摄影。用'+cfg.language+'重写一组明确表达画面实际动作及切身收益的简洁文案，标题8字内，副句14字内，不夸大，无数字，无额外文字。左上干净处排版，距离画面四边至少13%，不要复制图2旧文案。生成后只简短描述接触点。'+JSON.stringify({上轮需解决的问题:it.review,商品:cfg.name,可见:b.campaign.facts,外观:b.item?.anchors,未知:b.campaign.unknown,不可复用的其他标题:b.rows.map(x=>x.head)})
  const result=await run({cwd:base,files:[ref,before],signal,prompt})
  if(signal.aborted)return
  fs.copyFileSync(result.image,out,fs.constants.COPYFILE_EXCL)
 }
 const report=check(out,cfg,false)
 if(!report.size||report.problems.length||report.unknown){it.demo={use:false,reason:'文件检查未通过'};return}
 const prompt=guard+'只核验实图。附件1是唯一原片，2、3依次是操作图原版和新版。检查新版在商品原标、细节、结构、关键五金和方向上是否与原片相符。手和产品必须真实接触或受力，文字与动作一致，动作用途有明确可见的结果，不能仅靠近。场景展示可以有道具，不能误导为随附或保证未经验证的性能、规格和适配。只在新版清晰可信且确实比原版更有说服力时通过，局部看不清时谨慎。只返回JSON {"identity":true,"contact":true,"benefit":true,"copy":true,"better":true,"head":"照抄新版标题","sub":"照抄新版副句","reason":"新旧对照依据，限55字"}，前五项分别为保真、接触、利益、文案真实可读、新版更有帮助。数据 '+JSON.stringify({商品:cfg.name,已知:b.campaign.facts,未知:b.campaign.unknown})
 const reply=await run({cwd:base,signal,copy:true,files:[ref,before,out],prompt})
 const result=readChoice(reply.answer),copy=result.head+'／'+result.sub
 if(copyConflicts(cfg,items.map((x,i)=>({copy:i===idx?copy:x.copy||''}))).length){result.use=false;result.reason='文字与其他图位冲突'}
 it.demo=result
 if(signal.aborted||!result.use)return
 Object.assign(it,report,{previous:it.file,file:'demonstration.png',layout:false,frame:'操作复拍 · 对照接触点',copy,unknown:false,review:'相符 · '+result.reason})
 Object.assign(b.rows[idx],{head:result.head,sub:result.sub})
}
export function needsRepair(it,b){
 return !!(b.campaign?.visual&&!it.demo&&!it.layout&&!denseArtwork(b)&&/^(待核|需重做|需要重做)/.test(it.review||''))
}
