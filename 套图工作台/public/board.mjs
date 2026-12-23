import {renderCovers} from './covers.mjs'
import {autoDetails} from './auto.mjs'
import {openStudio} from './studio.mjs'
import {cleanBoard,copyNotes} from './commercial.mjs'
import {shots,copyConflicts} from './model.mjs'

import {buyerPanel} from './buyer.mjs'
import {theme} from './selling.mjs'
const drafts=new WeakMap()
export function clearBoard(cfg){
 drafts.delete(cfg)
 delete cfg.board
}
export function openBoard({cfg,pics,modal,btn,api,safe,finish,white}){
 const $=id=>document.getElementById(id)
 const plan=shots({...cfg,board:null}),signature=JSON.stringify({...cfg,board:null})
 let draft=drafts.get(cfg)
 if(!draft||draft.signature!==signature||draft.refs.length!==pics.length||pics.some((p,i)=>draft.refs[i]!==p)){
  draft={signature,refs:[...pics],board:structuredClone(cfg.board)||{style:cfg.style==='智能匹配'?'':cfg.style,rows:plan.map(s=>({scene:s.purpose}))}}
  drafts.set(cfg,draft)
 }
 const field=(key,label,value='',len=80)=>len>80?'<label>'+label+'<textarea rows="'+(key==='style'?2:3)+'" data-key="'+key+'" maxlength="'+len+'">'+safe(value)+'</textarea></label>':'<label>'+label+'<input data-key="'+key+'" maxlength="'+len+'" value="'+safe(value)+'"></label>'
 draft.locks??={}
 draft.edits??={}
 const draw=()=>{
  const plan=shots({...cfg,board:{wear:draft.board.wear,neutral:draft.board.neutral}})
  const b=draft.board
  modal('商业六图 · 确认策划',
   '<div class="artTop"><img alt="商品主参考" src="'+pics[0]+'"><div><b>'+safe(cfg.name||'当前商品')+' · '+safe(cfg.platform)+' · '+safe(cfg.language)+' · '+safe(cfg.ratio)+'</b><p>先核对买家需求和实物依据，再确认上图文字。改稿会清除旧小样。AI 策划会替换六格草稿。</p></div><button id="pitch" class="copy">AI 策划六图</button></div>'+
   '<div class="layout57"><label><input id="wear57" type="checkbox" '+(b.wear?'checked':'')+'> 服饰上身分镜</label>'+(white?'白底位已选原图':'<label><input type="checkbox" id="keepWhite57" '+(draft.keep?'checked':'')+'> 检查并原样沿用白底原图 1</label>')+'</div><p id="notes57"></p>'+
   '<div class="layout57"><button id="auto58" class="copy">全自动策划并出六图</button><small>替换草稿并直接制作，合格白底和可定位的服饰细节优先用原片，其余调用生图。</small></div>'+
   '<label>消费场景或买家顾虑（选填，可贴匿名评价摘要，下次策划生效）<input id="voice11" maxlength="340" placeholder="例如，给办公室选外搭，担心口袋装小物不方便" value="'+safe(draft.voice)+'"></label>'+
   '<div id="buyer11">'+buyerPanel(b,safe,true)+'</div><div id="covers12"></div>'+
   (b.identity?'<p><b>原片核对要点（不上图）</b>　'+safe(b.identity)+'</p>':'')+
   field('style','整套视觉 · 配色 / 字体 / 背景 / 光向',b.style,260)+
   '<div class="artGrid">'+plan.map((s,i)=>{
    const row=b.rows[i]
    return '<section><b>0'+(i+1)+'　'+s.title+'</b>'+(s.white?'<p>纯白 · 保留原标 · 不加字</p><img src="'+pics[0]+'" alt="白底位参考">'+(white?'<small>成图使用原图 1</small>':'<small>成图默认 AI 制作，可回面板选择沿用原图</small>'):
    (row.question||row.proof?'<p class="why11">'+safe(row.question)+'<br>'+safe(row.proof)+'</p>':'')+field('scene','构图、动作与证据',row.scene,200)+(s.silent?'<p>只用画面表达，不新增文字</p>':field('head','主标题',row.head)+field('sub','解释句（选填）',row.sub)+field('tag','短标（选填）',row.tag)))+(cfg.ratio==='1:1'?'<button class="link" data-layout="'+i+'">用原图合成此格 ↗</button>'+(draft.locks[i]?'<button class="link" data-unlock="'+i+'">已锁定 · 解除</button><img alt="锁定成图" src="'+draft.locks[i]+'">':''):'' )+'</section>'
   }).join('')+'</div><div id="proofView"></div><p id="artStatus" role="status"></p>',
   '<button id="proof" class="copy">生成六宫格小样 · 1 次</button><button id="skipProof" class="copy">放弃小样</button><button id="produce" class="primary"></button>')
  const d=$('modal')
  d.classList.add('artBoard')
  $('voice11').oninput=e=>{draft.voice=e.target.value}
  function stylePanel(){
   if(!b.sales)return
   const box=$('buyer11')
   box.innerHTML=buyerPanel(b,safe,true)
   const noChange=!!Object.keys(draft.locks).length
   const view=$('covers12')
   view.replaceChildren()
   if(!noChange&&cfg.ratio==='1:1'&&['简体中文','繁體中文'].includes(cfg.language)&&b.sales.alternate){
    view.innerHTML='<button type="button" class="copy" id="make12">白底原片 · 首图 A/B</button> <small>本机排版，比较两条标题，不调用生图</small><div id="pair12"></div>'
    $('make12').onclick=async()=>{
     const pair=$('pair12')
     pair.textContent='正在检查白底与商品范围…'
     try{
      const {images,meta}=await renderCovers(pics[0],b,cfg)
      if(!pair.isConnected)return
      pair.innerHTML='<p>只改标题，点击图片下载。'+(meta.needsReview?'请核对品类、分辨率和销售单位。':'')+'锁定后将沿用该图并清除旧小样。</p><div class="compare12">'+images.map((png,i)=>'<div><a download="首图-'+(i?'B':'A')+'.png" href="'+png+'"><img alt="首图 '+(i?'B':'A')+'" src="'+png+'"></a><button type="button" data-cover="'+i+'">锁定 '+(i?'B':'A')+'</button></div>').join('')+'</div>'
      for(const el of pair.querySelectorAll('button'))el.onclick=()=>{
       const k=Number(el.dataset.cover)
       b.rows[meta.index].head=meta.heads[k]
       b.sales.alternate=meta.heads[1-k]
       draft.locks[meta.index]=images[k];delete draft.edits[meta.index]
       draft.image=null;draw()
      }
     }catch(e){pair.textContent=e.message}
    }
   }
   const update=()=>{draft.image=null;refresh();stylePanel()}
   for(const el of box.querySelectorAll('button,input')){
    el.disabled=noChange
    if(el.dataset.tone)el.onchange=()=>{
     Object.assign(b.sales,theme({...b.sales,[el.dataset.tone]:el.value}))
     update()
    }
   }
   $('font11').onclick=()=>{b.sales.type=b.sales.type==='宋体'?'黑体':'宋体';update()}
   if($('swap11'))$('swap11').onclick=()=>{
    const hero=b.rows.find(r=>r.head),old=hero.head
    hero.head=b.sales.alternate;b.sales.alternate=old
    draft.image=null;draft.edits={};draw()
   }
  }
  stylePanel()
  $('wear57').onchange=()=>{
   b.wear=$('wear57').checked;delete b.neutral
   const next=shots({...cfg,board:{wear:b.wear}})
   b.rows.forEach((r,i)=>{if(r.scene===plan[i].purpose)r.scene=next[i].purpose})
   draft.image=null;draw()
  }
  $('wear57').disabled=!!Object.keys(draft.locks).length
  if(!white)$('keepWhite57').onchange=()=>{draft.keep=$('keepWhite57').checked;refresh()}
  for(const button of d.querySelectorAll('[data-unlock]'))button.onclick=()=>{delete draft.locks[button.dataset.unlock];delete draft.edits[button.dataset.unlock];draw()}
  for(const button of d.querySelectorAll('[data-layout]')){
   button.onclick=()=>{
    const i=Number(button.dataset.layout)
    openStudio({sources:pics,modal,btn,white:plan[i].white,silent:plan[i].silent,copy:b.rows[i],wear:b.wear,back:draw,resume:draft.edits[i],lock:plan[i].white?null:(png,copy,edit)=>{
     draft.edits[i]=edit
     Object.assign(b.rows[i],copy)
     draft.locks[i]=png;draft.image=null;draw()
    }})
   }
  }
  const status=$('artStatus'),proof=$('proof'),produce=$('produce')
  function refresh(){
   $('proofView').innerHTML=draft.image?'<a download="商业六图-小样.png" href="'+draft.image+'"><img alt="点击下载六宫格小样" src="'+draft.image+'"></a>':''
   $('auto58').disabled=!!Object.keys(draft.locks).length||!!draft.image
   $('skipProof').hidden=!draft.image
   $('skipProof').onclick=()=>{draft.image=null;refresh()}
   proof.hidden=cfg.ratio!=='1:1'
   proof.textContent=draft.image?'重做小样 · 1 次':'生成六宫格小样 · 1 次'
   const count=6-Number(white||!!draft.keep)-Object.keys(draft.locks).length
   $('notes57').textContent=copyNotes(b.rows).join(' · ')+(b.neutral?'  人群依据不足，使用实物和手部动作。':b.wear?'  同一模特贯穿首图和动作图。切换分镜后请核对现有文案。':'')
   status.textContent=(draft.image?'小样仅供审阅，点击可下载。成图参考对应小样格，以实拍为准。':proof.hidden?'仅方形支持六宫格小样。':'可先看小样，也可直接制作。')+' 已锁定 '+Object.keys(draft.locks).length+' 格，预计生成 '+count+' 张，自动返工另计。'
   produce.textContent=!count?'保存整套 · 不调用生图':draft.image?'确认方案，制作成图':'跳过小样，直接制作'
  }
  refresh()
  d.querySelectorAll('[data-key]').forEach(input=>input.oninput=()=>{
   const section=input.closest('section')
   const target=section?b.rows[[...d.querySelectorAll('.artGrid section')].indexOf(section)]:b
   target[input.dataset.key]=input.value
   if(section){
    const i=[...d.querySelectorAll('.artGrid section')].indexOf(section)
    delete draft.locks[i]
    $('wear57').disabled=!!Object.keys(draft.locks).length
    section.querySelector('[data-unlock]')?.remove()
    section.querySelector('img[alt="锁定成图"]')?.remove()
   }
   draft.image=null;refresh();stylePanel()
  })
  async function action(kind){
   try{
    const automatic=kind==='auto58'
    if(automatic&&draft.image)throw Error('请先放弃小样再重新策划。')
    if(automatic)kind='pitch'
    if(kind==='pitch'&&Object.keys(draft.locks).length)throw Error('重新策划前请先解除已锁定图位。')
    const data={cfg:{...cfg,board:null},images:pics,wear:!!b.wear,automatic,voice:draft.voice||''}
    if(kind!=='pitch')data.cfg.board=cleanBoard(cfg,b,plan)
    if(data.cfg.board){
     const conflicts=copyConflicts(cfg,data.cfg.board.rows.map(r=>({copy:[r.head,r.sub,r.tag].join('，')})))
     if(conflicts.length)throw Error(conflicts.join('，')+'，请核对后再制作。')
    }
    if(kind==='produce'){d.close();return finish(data.cfg,draft.image?draft.proofId:null,draft.locks,!white&&draft.keep)}
    status.scrollIntoView({block:'nearest'})
    const controls=d.querySelectorAll('button:not(#close):not(:disabled),input:not(:disabled),textarea:not(:disabled)')
    controls.forEach(x=>x.disabled=true)
    status.textContent=kind==='pitch'?'正在分析购买情境、筛选卖点并编排六张图…':'正在制作六宫格小样…'
    const cancel=new AbortController()
    const stop=()=>cancel.abort()
    d.addEventListener('close',stop,{once:true})
    let result
    try{
     result=await api(kind,data,cancel.signal)
     if(automatic){
      if(!d.open||cancel.signal.aborted)return
      const next={...cfg,board:result.board}
      const conflicts=copyConflicts(next,result.board.rows.map(r=>({copy:[r.head,r.sub,r.tag].join('，')})))
      if(conflicts.length)throw Error(conflicts.join('，')+'，请核对后再制作。')
      status.textContent='正在检查原片与局部取景…'
      const {locked,regions}=await autoDetails(pics[0],shots(next),result.board,result.boxes,cfg,result.face,result.cleanWhite||result.padPhoto)
      if(!d.open||cancel.signal.aborted)return
      draft.board=result.board;draft.edits={};draft.image=null
      d.close()
      return finish(next,null,locked,!white&&(draft.keep||result.cleanWhite),{automatic:true,regions,padPhoto:result.padPhoto&&!white&&!draft.keep})
     }
    }
    finally{d.removeEventListener('close',stop);controls.forEach(x=>x.disabled=false);if(status.isConnected){$('wear57').disabled=!!Object.keys(draft.locks).length;$('auto58').disabled=!!Object.keys(draft.locks).length||!!draft.image}}
    if(!d.open||!status.isConnected)return
    if(kind==='pitch'){draft.board=result.board;draft.edits={};draft.image=null;draw();d.scrollTop=0}
    else{draft.proofId=result.proofId;draft.image=result.image;refresh();$('proofView').scrollIntoView({block:'start'})}
   }catch(err){status.textContent=err.message;status.scrollIntoView({block:'nearest'})}
  }
  for(const id of ['pitch','proof','produce','auto58'])$(id).onclick=()=>action(id)
 }
 draw()
}
