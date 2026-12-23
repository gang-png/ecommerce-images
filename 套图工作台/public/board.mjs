import {openStudio} from './studio.mjs'
import {cleanBoard} from './commercial.mjs'
import {shots,copyConflicts} from './model.mjs'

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
 const field=(key,label,value='',len=80)=>'<label>'+label+'<input data-key="'+key+'" maxlength="'+len+'" value="'+safe(value)+'"></label>'
 const draw=()=>{
  const b=draft.board
  modal('商业六图 · 确认策划',
   '<div class="artTop"><img alt="商品主参考" src="'+pics[0]+'"><div><b>'+safe(cfg.name||'当前商品')+' · '+safe(cfg.platform)+' · '+safe(cfg.language)+' · '+safe(cfg.ratio)+'</b><p>先核对买家需求和实物依据，再确认上图文字。改稿会清除旧小样。AI 策划会替换六格草稿。</p></div><button id="pitch" class="copy">AI 策划六图</button></div>'+
   field('style','整套视觉 · 配色 / 字体 / 背景 / 光向',b.style,260)+
   '<div class="artGrid">'+plan.map((s,i)=>{
    const row=b.rows[i]
    return '<section><b>0'+(i+1)+'　'+s.title+'</b>'+(s.white?'<p>纯白 · 保留原标 · 不加字</p><img src="'+pics[0]+'" alt="白底位参考">'+(white?'<small>成图使用原图 1</small>':'<small>成图默认 AI 制作，可回面板选择沿用原图</small>'):
    field('scene','买家问题、镜头和依据',row.scene,200)+(s.silent?'<p>只用画面表达，不新增文字</p>':field('head','主标题',row.head)+field('sub','解释句（选填）',row.sub)+field('tag','短标（选填）',row.tag)))+(cfg.ratio==='1:1'?'<button class="link" data-layout="'+i+'">用原图合成此格 ↗</button>':'')+'</section>'
   }).join('')+'</div><div id="proofView"></div><p id="artStatus" role="status"></p>',
   '<button id="proof" class="copy">生成六宫格小样 · 1 次</button><button id="skipProof" class="copy">放弃小样</button><button id="produce" class="primary"></button>')
  const d=$('modal')
  d.classList.add('artBoard')
  for(const button of d.querySelectorAll('[data-layout]')){
   button.onclick=()=>{
    const i=Number(button.dataset.layout)
    openStudio({sources:pics,modal,btn,white:plan[i].white,silent:plan[i].silent,copy:b.rows[i],back:draw})
   }
  }
  const status=$('artStatus'),proof=$('proof'),produce=$('produce')
  function refresh(){
   $('proofView').innerHTML=draft.image?'<a download="商业六图-小样.png" href="'+draft.image+'"><img alt="点击下载六宫格小样" src="'+draft.image+'"></a>':''
   $('skipProof').hidden=!draft.image
   $('skipProof').onclick=()=>{draft.image=null;refresh()}
   proof.hidden=cfg.ratio!=='1:1'
   proof.textContent=draft.image?'重做小样 · 1 次':'生成六宫格小样 · 1 次'
   status.textContent=(draft.image?'小样仅供审阅，点击可下载。成图参考对应小样格，以实拍为准。':proof.hidden?'仅方形支持六宫格小样。':'可先看小样，也可直接制作。')+' 本轮制作 '+(white?'5 张，白底位沿用原图':'6 张')+'，自动返工另计。'
   produce.textContent=draft.image?'确认方案，制作成图':'跳过小样，直接制作'
  }
  refresh()
  d.querySelectorAll('[data-key]').forEach(input=>input.oninput=()=>{
   const section=input.closest('section')
   const target=section?b.rows[[...d.querySelectorAll('.artGrid section')].indexOf(section)]:b
   target[input.dataset.key]=input.value
   draft.image=null;refresh()
  })
  async function action(kind){
   try{
    const data={cfg:{...cfg,board:null},images:pics}
    if(kind!=='pitch')data.cfg.board=cleanBoard(cfg,b,plan)
    if(data.cfg.board){
     const conflicts=copyConflicts(cfg,data.cfg.board.rows.map(r=>({copy:[r.head,r.sub,r.tag].join('，')})))
     if(conflicts.length)throw Error(conflicts.join('，')+'，请核对后再制作。')
    }
    if(kind==='produce'){d.close();return finish(data.cfg,draft.image?draft.proofId:null)}
    status.scrollIntoView({block:'nearest'})
    const controls=d.querySelectorAll('button:not(#close),input')
    controls.forEach(x=>x.disabled=true)
    status.textContent=kind==='pitch'?'正在根据实拍策划六张…':'正在制作六宫格小样…'
    const cancel=new AbortController()
    const stop=()=>cancel.abort()
    d.addEventListener('close',stop,{once:true})
    let result
    try{result=await api(kind,data,cancel.signal)}
    finally{d.removeEventListener('close',stop);controls.forEach(x=>x.disabled=false)}
    if(!d.open||!status.isConnected)return
    if(kind==='pitch'){draft.board=result.board;draft.image=null;draw();d.scrollTop=0}
    else{draft.proofId=result.proofId;draft.image=result.image;refresh();$('proofView').scrollIntoView({block:'start'})}
   }catch(err){status.textContent=err.message;status.scrollIntoView({block:'nearest'})}
  }
  for(const id of ['pitch','proof','produce'])$(id).onclick=()=>action(id)
 }
 draw()
}
