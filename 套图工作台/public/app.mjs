import {validate,defaultState,groups,ratios,styles,languages,platforms,shots,summary,checks,usesSceneFive,usesSeven,noCopy,shotDesign,shotNotes,copyConflicts} from './model.mjs'
import {openBoard,clearBoard} from './board.mjs'
import {buyerPanel} from './buyer.mjs'
import {commercial} from './commercial.mjs'
import {packagingRisk} from './model.mjs'
const $=id=>document.getElementById(id)
const safe=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(key,cls='')=>'<svg aria-hidden="true" class="ic '+cls+'"><use href="./icons.svg#'+key+'"/></svg>'
document.querySelectorAll('i[data-icon]').forEach(node=>node.outerHTML=icon(node.dataset.icon))
const examples=[
 ['02','柑橘榨汁器','厨房用品','清新自然','突出黄色棱锥与透明接汁碗。暖白色厨房台面，晨光与柑橘呼应。','手动榨柑橘'],
 ['01','棕榈树台灯','家居照明','温暖家居','暖色卧室，保留琥珀色灯罩、树形支柱和底座装饰。','棕榈树台灯'],
 ['06','银灰耳机','数码影音','科技未来','突出银灰色耳罩和头梁网面，保留右侧旋钮。雾蓝色渐变背景。','头戴式耳机'],
 ['09','深蓝手提包','时尚配饰','轻奢质感','突出拱形提把和纵向包带。米灰石台与斜射光影，蓝色宋体标题。','深蓝手提包'],
 ['10','红色会议椅','办公家具','极简棚拍','用明亮的会议空间衬托红色座椅，保留弧形开口、五爪椅脚与脚轮。','红色会议椅'],
 ['03','提梁饭盒','厨房用品','极简棚拍','银色叠层饭盒，重点展示方形提梁和侧边压条。浅灰蓝摄影棚，黑色粗体标题。','提梁饭盒'],
 ['04','格纹衬衫','服饰','极简棚拍','蓝黑白格纹，保留原始领口与袖口，正面展示，不增加胸袋。','蓝黑格纹衬衫'],
 ['07','瓶装咖啡','食品饮料','复古胶片','深棕咖啡台，保留瓶身原标及金色瓶盖。不可推断净含量。','瓶装咖啡'],
 ['08','泵装洗手液','个护日用','清新自然','柠檬叶包装与浅绿背景，保留原图泵嘴方向。标签小字需核实。','泵装洗手液'],
 ['05','拼色运动鞋','运动鞋履','极简棚拍','首图白底无字，保留成双鞋款、鞋舌标识、鞋头与鞋带配色。','拼色运动鞋']
]
const customized=new WeakSet()
const cfgByMode={main:defaultState(),detail:defaultState('detail')}
let cfg=cfgByMode.main, info={}, pics=[],sample=0,page=0,showing=null,focus=0,timer,working='',active='',currentTab='main',seq=0
const goMobile=()=>{if(window.innerWidth<=800)$('right').scrollIntoView({behavior:'smooth',block:'start'})}
const file=(j,f)=>'/api/file?id='+encodeURIComponent(j.id)+'&name='+encodeURIComponent(f)
const toast=(m,delay=3800)=>{clearTimeout(timer);$('toast').textContent=m;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,delay)}
async function api(p,body,signal){
 const r=await fetch('/api/'+p,body===undefined?{}:{method:'POST',signal,headers:{'Content-Type':'application/json','X-Studio':info.csrf},body:JSON.stringify(body)})
 const obj=await r.json()
 if(!r.ok)throw Error(obj.error)
 return obj
}
function alertError(err){toast(err.message==='Failed to fetch'?'本机服务未响应，请重新启动工作台。':err.message,6200)}
function modal(title,body,buttons='',large=false){
 const d=$('modal')
 d.className=large?'large':''
 d.innerHTML='<div class="bar"><h2>'+safe(title)+'</h2><button id="close" class="icon" aria-label="关闭">'+icon('X')+'</button></div>'+body+(buttons?'<div class="buttons">'+buttons+'</div>':'')
 $('close').onclick=()=>d.close()
 if(!d.open)d.showModal()
}
$('modal').onclick=e=>{if(e.target===$('modal')&&e.clientX<$('modal').getBoundingClientRect().left)$('modal').close()}
function full(src,title){modal(title,'<img src="'+src+'" alt="'+safe(title)+'">','',true)}
function health(){
 $('health').classList.toggle('ok',info.ready)
 $('health').innerHTML='<span></span>'+(info.ready?'Codex 已登录':'检查 Codex')
 $('health').title=info.note||'检查连接'
}
$('health').onclick=async()=>{try{info={...info,...await api('status',{})};health();toast(info.note+(info.skill?' · 已检测到 ecom-five':''))}catch(e){alertError(e)}}
$('help').onclick=()=>modal('使用说明','<p>选择同一款的 1–3 张图片，支持拖放、点选或直接粘贴。第一张作为主要参考。也可以先在右侧选一个历史测试示例。</p><h3>按需制作</h3><p>智能匹配根据品类关键词安排默认图位。商业六图可编辑文案与镜头，方形支持先生成六宫格小样，再按格制作。「PixPix 七图」做白底全貌、两张无字场景和四张说明图。点「逐图方案」先看各张安排。切换自定义后按类别调整数量，专用分镜只在原模式保留。「小晓五图」按点击、场景、细节、信任、促单组织，白底要求优先。缺少优惠、对照或保障依据时改用实物信息。自定义配置可调各类张数，0 张表示跳过，左侧箭头可调整出图顺序。「我的模板」可跨商品复用设置。换商品请点「换款」，会清空上款照片、名称与卖点。详情页按独立竖版分屏制作。选择无新增文字时保留商品原标。</p><h3>你的素材与额度</h3><p>选图只在浏览器中预览。点击 AI 帮写或生成会通过本机 Codex 账号处理图片和文字，可能占用额度。每个图位按顺序处理，自动返工每张最多增加一次生成。可在质检设置中关闭。右侧示例来自之前的测试，不能作为商品事实。</p><h3>查看和修改</h3><p>生成后可从生成记录查看原图、下载文件、单张重做或继续未完成任务。文件保存在项目的「电商出图 / 工作台作品」。启动后关闭页面不会取消进行中的任务。请在使用前核对小字、外观、数量和参数。</p>')
function setTab(t){
 currentTab=t
 for(const btn of $('nav').querySelectorAll('button'))btn.classList.toggle('on',btn.dataset.tab===t)
 $('tool').hidden=t==='history';$('archive').hidden=t!=='history'
 if(t==='history'){historyView().catch(alertError);return}
 const prev=cfg
 cfg=cfgByMode[t]
 if(prev!==cfg&&!showing)delete cfg.board
 if(prev!==cfg&&!showing)for(const k of ['platform','language','style','brief','name','checks'])cfg[k]=prev[k]
 initFields();render()
}
$('nav').onclick=e=>{const t=e.target.closest('[data-tab]')?.dataset.tab;if(!t||t===currentTab)return
 if(working)return toast('请先等当前操作结束。')
 showing=null;focus=0;seq++;setTab(t)}
function initFields(){
 $('name').value=cfg.name;$('brief').value=cfg.brief
 document.querySelector('.settings').innerHTML=[['platform','上架平台',platforms],['language','文案语言',languages],['ratio','图片比例',ratios],['style','设计风格',styles]].map(([k,l,opts])=>'<label>'+l+'<div class="select"><select id="'+k+'">'+opts.map(o=>'<option '+(cfg[k]===o?'selected':'')+'>'+o+'</option>').join('')+'</select>'+icon('ChevronDown')+'</div></label>').join('')
 for(const k of ['platform','language','ratio','style'])$(k).onchange=()=>{cfg[k]=$(k).value;change()}
 $('configTitle').textContent=cfg.mode==='main'?'套图结构':'详情页模块'
 $('checks').innerHTML=checks.map((label,i)=>'<label><input type="checkbox" data-check="'+i+'" '+(cfg.checks[i]?'checked':'')+'>'+label+'</label>').join('')
}
function change(){
 delete cfg.board
 if(showing&&showing.state!=='running'){showing=null;focus=0}
 structure()
 if(!showing)preview()
}
$('checks').onchange=e=>{cfg.checks[+e.target.dataset.check]=e.target.checked;change()}
$('more').onclick=()=>{$('checks').hidden=!$('checks').hidden;$('more').setAttribute('aria-expanded',String(!$('checks').hidden))}
for(const k of ['name','brief'])$(k).oninput=()=>{cfg[k]=$(k).value;change()}
$('smart').onclick=()=>{cfg.smart=true;cfg.sequence='standard';change()}
$('xiaoxiao').onclick=()=>{if(cfg.mode==='main'){cfg.smart=true;cfg.sequence='xiaoxiao';change()}}
$('pixpix').onclick=()=>{if(cfg.mode==='main'){cfg.smart=true;cfg.sequence='pixpix';change()}}
$('commercial').onclick=()=>{if(cfg.mode==='main'){cfg.smart=true;cfg.sequence='commercial';change()}}
let whiteSelection=null
let layoutMode=false
for(const key of ['preserveWhite','whiteLayout'])$(key).onchange=()=>{
 whiteSelection=$(key).checked?pics[0]:null
 layoutMode=!!whiteSelection&&key==='whiteLayout'
 change()
}
function planSummary(){
 return summary(cfg)+(layoutMode?'\n透明原图铺白底，保留原标，另存 PNG。':whiteSelection?'\n白底位直接沿用原图 1，保留原文件及原标，不重绘。':'')
}
$('story').onclick=()=>{
 const plan=shots(cfg)
 const list=plan.map((s,i)=>{
  const {label,body}=shotDesign(cfg,s)
  const note=s.white&&whiteSelection?(layoutMode?'透明原图铺白底，保留原标，另存 PNG。':'直接使用原图 1，保留原标和原文件。请先确认商品、背景和数量。'):body
  return '<li><span>'+String(i+1).padStart(2,'0')+'</span><b>'+safe(s.title)+'<small>'+safe(label)+'</small></b><p>'+safe(note)+'</p></li>'
 }).join('')
 const name=cfg.name||'当前商品'
 const suffix=cfg.language==='无新增文字'||plan.every(s=>s.white)?'全套保留原标，不加字或图标。':'标题写好处，副句补依据。每张只讲一件事。'
 modal('逐图方案 · '+plan.length+' 张','<p>'+safe(name)+'　/　'+safe(cfg.style)+'　/　'+safe(cfg.ratio)+'</p><ol>'+list+'</ol><p>'+suffix+' 生成时以本款实拍为准。此处只预览方案，不消耗生成额度。</p>',btn('showPrompt','FileText','查看指令','link')+btn('copySummary','Copy','复制指令','primary'))
 $('modal').classList.add('story')
}
$('custom').onclick=()=>{if(cfg.smart){if(!customized.has(cfg)){const plan=shots(cfg);cfg.counts=groups[cfg.mode].map((_,i)=>plan.filter(r=>r.group===i).length);cfg.order=[...new Set([...plan.map(p=>p.group),...cfg.order])];customized.add(cfg)}cfg.smart=false;cfg.sequence='standard';change()}}
$('plan').onclick=e=>{
 const up=e.target.closest('[data-move]')
 if(up){
   const a=+up.dataset.move,b=a+Number(up.dataset.by)
   if(b<0||b>=cfg.order.length)return
   const item=cfg.order.splice(a,1)[0];cfg.order.splice(b,0,item);change();return
 }
 const b=e.target.closest('[data-delta]');if(!b)return
 const i=Number(b.dataset.i),d=Number(b.dataset.delta)
 if(d===1&&shots(cfg).length>=20)return toast('每批最多 20 张，请分批制作。')
 cfg.counts[i]=Math.max(0,cfg.counts[i]+d);change()
}
function structure(){
 const plan=shots(cfg)
 const scene=usesSceneFive(cfg),seven=usesSeven(cfg)
 const canKeep=info.preserveWhite&&cfg.mode==='main'&&(plan[0]?.white||commercial(cfg))&&pics.length&&!showing
 if(!canKeep||pics[0]!==whiteSelection)whiteSelection=null
 $('sourceOption').hidden=!canKeep
 let alertLabel=$('packagingRisk')
 if(!alertLabel){
  alertLabel=document.createElement('p')
  alertLabel.id='packagingRisk'
  alertLabel.className='warnText'
  alertLabel.textContent='包装图请核对原标、容量、单位和双语小字。生成图可能重绘标签，数字未核实前仅供排版参考。'
  $('sourceOption').after(alertLabel)
 }
 alertLabel.hidden=!packagingRisk(cfg)||!!showing
 if(!whiteSelection)layoutMode=false
 $('preserveWhite').checked=!!whiteSelection&&!layoutMode
 $('whiteLayout').checked=layoutMode
 $('xiaoxiao').hidden=cfg.mode!=='main'
 $('commercial').hidden=cfg.mode!=='main'
 $('pixpix').hidden=cfg.mode!=='main'
 $('sceneHint').hidden=!scene
 $('sevenHint').hidden=!seven
 $('sevenHint').textContent=cfg.language==='无新增文字'?'7 张都不加字。后四张只用实物与动作说明。':'1 张白底、2 张无字场景、4 张图文说明。V5.4 对照动作与文案，出图后可用原图局部排版。'
 $('planTools').hidden=cfg.mode!=='main'||!plan.length
 const plain=plan.filter(s=>noCopy(cfg,s)).length
 $('planCount').textContent=plain?'指定无字 '+plain+' 张 · 保留原标':'按图位安排文字与背景'
 const conflicts=copyConflicts(cfg)
 $('conflict').hidden=!conflicts.length
 $('conflict').textContent=conflicts.length?conflicts.join('，')+'。请核实后再使用相关说法。':''
 for(const [id,selected] of [['commercial',commercial(cfg)],['smart',cfg.smart&&!scene&&!seven&&!commercial(cfg)],['xiaoxiao',scene],['pixpix',seven],['custom',!cfg.smart]]){
   $(id).classList.toggle('on',selected);$(id).setAttribute('aria-pressed',String(selected))
 }
 $('total').textContent='共 '+plan.length+(cfg.mode==='detail'?' 屏':' 张')
 $('plan').innerHTML=cfg.smart?'<div class="flow">'+plan.map(s=>'<span title="'+safe(shotNotes(cfg,s))+'">'+s.title+'</span>').join('')+'</div>':cfg.order.map((i,pos)=>{
  const [title,hint,ic]=groups[cfg.mode][i]
  return '<div class="counter" title="'+safe(hint)+'"><div class="move"><button data-move="'+pos+'" data-by="-1" aria-label="上移'+title+'" title="上移" '+(pos===0?'disabled':'')+'>'+icon('ChevronDown')+'</button><button data-move="'+pos+'" data-by="1" aria-label="下移'+title+'" title="下移" '+(pos===cfg.order.length-1?'disabled':'')+'>'+icon('ChevronDown')+'</button></div>'+icon(ic)+title+'<button aria-label="减少'+title+'" data-i="'+i+'" data-delta="-1" '+(cfg.counts[i]===0?'disabled':'')+'>'+icon('Minus')+'</button><strong>'+cfg.counts[i]+'</strong><button aria-label="增加'+title+'" data-i="'+i+'" data-delta="1">'+icon('Plus')+'</button></div>'}).join('')
 $('numcheck').textContent='已启用 '+cfg.checks.filter(Boolean).length+' 项'
 $('busyDot').hidden=!active
 const lock=!!working||showing?.state==='running'
 for(const el of document.querySelectorAll('.inner input,.inner select,.inner textarea,.inner button:not(#write):not(#more)')){
   if(el.closest('#plan')){if(lock)el.disabled=true}
   else el.disabled=lock
 }
 $('swap').hidden=!pics.length&&!cfg.name&&!cfg.brief
 $('generate').disabled=!!working||(!active&&!plan.length)
 $('write').disabled=!!active||working==='send'
 $('write').innerHTML=working==='copy'?icon('CircleStop')+'停止帮写':icon('WandSparkles')+'AI 帮写'
 $('generate').innerHTML=working?icon('LoaderCircle','spin')+(working==='copy'?'正在帮写':'正在提交'):active?icon('LoaderCircle','spin')+'查看正在生成的任务':icon('Sparkles')+'生成 '+plan.length+(cfg.mode==='detail'?' 屏详情页':' 张主图')
 if(whiteSelection&&!working&&!active)$('generate').innerHTML=icon('Images')+(plan.length===1?'检查并沿用原图 1':'沿用 1 张，生成 '+(plan.length-1)+' 张')
 if(layoutMode&&!working&&!active)$('generate').innerHTML=icon('Images')+'铺白底'+(plan.length>1?'，生成 '+(plan.length-1)+' 张':'')
 if(commercial(cfg)&&!active&&!working)$('generate').innerHTML=icon('LayoutGrid')+'策划与预览 6 张主图'
}
function drawDrop(){
 const box=$('drop');$('picCount').textContent=pics.length+' / 3'
 box.className=pics.length?'filled':'empty'
 box.innerHTML=pics.length?pics.map((s,i)=>'<div class="raw"><img src="'+s+'" alt="原图 '+(i+1)+'"><button aria-label="移除图片 '+(i+1)+'" data-del="'+i+'">'+icon('X')+'</button><span>'+(i===0?'主参考':'参考 '+(i+1))+'</span></div>').join('')+(pics.length<3?'<button class="uploadAdd">'+icon('Plus')+'添加</button>':''):'<button class="uploadMain">'+icon('UploadCloud')+'<span><b>点击上传</b> 或拖拽图片到这里</span><small>JPG、PNG、WebP · 每张不超过 12 MB</small></button>'
}
const readImage=f=>new Promise((resolve,reject)=>{
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>12*1024*1024)return reject(Error('请使用不超过 12 MB 的 JPG、PNG、WebP 图片。'))
 const reader=new FileReader()
 reader.onload=async()=>{const img=new Image();img.src=reader.result
 try{await img.decode();resolve(reader.result)}catch{reject(Error('无法读取该图片，请检查文件。'))}}
 reader.onerror=()=>reject(Error('读取文件失败'));reader.readAsDataURL(f)
})
async function add(files){
 if(!files.length||working||showing?.state==='running')return
 if(files.length+pics.length>3)return toast('同款最多 3 张，请移除多余图片后再选。')
 try{const more=await Promise.all(Array.from(files,readImage));if(more.length+pics.length<=3){clearBoard(cfgByMode.main);pics.push(...more);showing=null;seq++;focus=0;render()}}
 catch(e){alertError(e)}
}
$('drop').onclick=e=>{if(working||showing?.state==='running')return
 const del=e.target.closest('[data-del]')
 if(del){clearBoard(cfgByMode.main);pics.splice(+del.dataset.del,1);focus=0;showing=null;seq++;render();return}
 if(e.target.tagName==='IMG')return full(e.target.src,'商品原图')
 $('files').click()
}
$('files').onchange=e=>{add([...e.target.files]);e.target.value=''}
window.addEventListener('paste',e=>{if(currentTab!=='history'&&e.clipboardData.files.length&&!$('modal').open){e.preventDefault();add(e.clipboardData.files)}})
window.addEventListener('dragover',e=>{e.preventDefault();if(currentTab!=='history')$('drop').classList.add('dragging')})
window.addEventListener('dragleave',()=>$('drop').classList.remove('dragging'))
window.addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('dragging');if(currentTab!=='history'&&!$('modal').open)add(e.dataTransfer.files)})
$('reset').onclick=()=>{
 if(working)return
 pics=[];cfgByMode.main=defaultState();cfgByMode.detail=defaultState('detail');cfg=cfgByMode[currentTab]
 seq++;showing=null;focus=0;initFields();render()
}
function render(){drawDrop();structure();preview()}

const stage=(src,cls='')=>'<button class="stage '+cls+'" aria-label="放大图片" data-zoom><img src="'+src+'" alt="当前预览"><span class="expand">'+icon('Maximize2')+'</span></button>'
const bar=(heading,tag='',tools='')=>'<div class="bar"><h2>'+heading+(tag?'<span class="badge">'+tag+'</span>':'')+'</h2><div class="tools">'+tools+'</div></div>'
const btn=(id,ic,label,style='ghost')=>'<button class="'+style+'" data-act="'+id+'">'+icon(ic)+label+'</button>'
const activeSample=()=>examples[sample]
const exampleSrc=id=>'/examples/'+id+(id==='05'?'b':'a')+'.png'
function sampleSet(){
 const frames=[['03a','叠层全貌'],['03_2','提梁近景'],['03_3b','侧条末端'],['03_4','午休带饭'],['03_5','银色圆筒款']]
 modal('提梁饭盒 · 五图示例','<div class="setGrid">'+frames.map(([id,title],i)=>'<button data-zoom><img src="/examples/'+id+'.png" alt="'+title+'"><span>0'+(i+1)+'　'+title+'</span></button>').join('')+'</div><p>这组图片来自之前的实测。第 3 张经过返工，改为盒底局部。第 5 张没有实测容量，只展示款式。</p>',btn('useSet','WandSparkles','套用这套示例','primary'),true)
 $('modal').classList.add('gallery')
}
function samples(){
 const list=examples.slice(page*6,page*6+6)
 return '<div class="panel samples"><div class="bar"><h2>灵感案例</h2><div class="pager">'+btn('set','Layers','查看五图示例','link setLink')+'<small>'+(page+1)+' / 2</small>'+btn('prev','ChevronLeft','','prev')+btn('next','ChevronRight','','next')+'</div></div><div class="strip">'+list.map(([id,n,,,d,label],i)=>{
  const on=page*6+i===sample
  return '<button class="thumb '+(on?'on':'')+'" data-sample="'+(page*6+i)+'"><div><img alt="'+n+'" src="'+exampleSrc(id)+'">'+(on?'<b class="tick">'+icon('Check')+'</b>':'')+'</div><span>'+label+'</span></button>'
 }).join('')+'</div></div>'
}
function preview(){
 if(showing)return jobView()
 const [id,n,cat,style,desc]=activeSample()
 const panel=$('right')
 if(!pics.length){
  panel.innerHTML='<div class="panel viewer">'+bar('作品预览','示例',btn('look','Images','查看原图','quiet'))+'<div class="hero">'+stage(exampleSrc(id),'sample')+'<div class="heroInfo"><button data-act="look" class="mini"><img src="/examples/'+id+'.webp" alt="商品原图"><span>原图</span></button><div class="kicker">'+cat+'</div><h3>'+n+'</h3><div class="tags">'+style+'<i></i>1:1<i></i>'+(id==='05'?'无字':'中文')+'</div><p class="descr">'+desc+(id==='05'?' 复测后仍有部分边缘不纯白。':'')+'</p>'+btn('example','WandSparkles','套用示例','use')+'</div></div></div>'+samples()
 }else{
  const plan=shots(cfg)
  panel.innerHTML='<div class="panel viewer">'+bar('原图预览','未生成',btn('showPrompt','FileText','查看指令','quiet'))+'<div class="hero">'+stage(pics[focus]||pics[0])+'<div class="heroInfo pending"><div class="previewTitle">'+(cfg.mode==='main'?'主图':'分屏')+'计划 · '+plan.length+' 张</div><div class="reviewList">'+plan.map((s,i)=>'<div class="planrow" title="'+safe(shotNotes(cfg,s))+'">'+String(i+1).padStart(2,'0')+'　'+s.title+'</div>').join('')+'</div></div></div><div class="buttons">'+pics.map((p,i)=>'<button class="'+(i===focus?'use':'ghost')+'" style="padding:8px 14px" data-raw="'+i+'">原图 '+(i+1)+'</button>').join('')+'</div></div><div class="panel samples">'+bar('制作要求','',btn('showPrompt','Copy','指令预览','quiet'))+'<p>'+safe([cfg.platform,cfg.language,cfg.ratio,cfg.style].join('　/　'))+'</p><p class="descr">生成时以左侧原图为准。保持商品颜色一致，按用途调整景别和背景。请复核小字、规格和部件。</p></div>'
 }
}
function seriesPanel(j){
 const pick=j.selection25
 if(!pick||!Array.isArray(pick.rows))return ''
 const {rows,current,winner}=pick
 const validId=id=>typeof id==='string'&&/^[\w-]+$/.test(id)
 const complete=r=>validId(r?.id)&&Array.isArray(r.files)&&r.files.length===6&&new Set(r.files).size===6&&
  r.files.every(f=>typeof f==='string'&&/^[\w-]+\.(?:png|jpg|webp)$/i.test(f))
 const chosen=Number.isInteger(winner)?rows[winner]:null
 const same=winner===current
 const ready=Number.isInteger(current)&&rows[current]?.id===j.id&&chosen?.eligible===true&&complete(chosen)&&
  (same?chosen.files.every((f,i)=>j.items[i]?.file===f):chosen.id!==j.id)
 const name=(r,i)=>(i===current?'本次':'历史')+' '+safe(r?.version||'版本未知')
 const status=ready?name(chosen,winner)+' 入选':'待核，尚未选定整套'
 const gallery=ready?'<div class="seriesShots">'+chosen.files.map((f,i)=>{
  const label='入选整套 · '+name(chosen,winner)+' · 图 '+(i+1)
  return '<button data-zoom="'+label+'" aria-label="放大'+label+'"><img src="'+file(chosen,f)+'" alt="'+label+'"><span>0'+(i+1)+'</span></button>'
 }).join('')+'</div>':''
 const source=ready&&!same?'<div class="seriesSource"><span>六图均来自历史任务 '+safe(chosen.id)+'</span>'+
  '<button class="link" data-series-job="'+safe(chosen.id)+'">打开入选任务</button></div>':''
 const records=rows.map((r,i)=>{
  const label=ready&&i===winner?'入选':r?.eligible===true&&complete(r)?'入围':'未入围'
  const score=Number.isFinite(r?.score)?safe(r.score)+' 分':'未评分'
  return '<section><b>'+name(r,i)+' · '+label+' · '+score+'</b><small>'+(validId(r?.id)?safe(r.id):'')+'</small><p>'+safe(r?.reason)+'</p></section>'
 }).join('')
 const prev=$('right').querySelector('.series25')
 const expanded=!prev||prev.dataset.job!==j.id||prev.open
 return '<details class="panel strategy11 series25" data-job="'+safe(j.id)+'"'+(expanded?' open':'')+'>'+
  '<summary>跨版本整套选优 · <strong class="'+(ready?'chosen':'pending')+'">'+status+'</strong></summary>'+
  (rows.length<=1?'<p>暂无同原片的历史套图。</p>':'')+
  '<p>'+safe(!ready&&winner!=null?'入选记录与任务文件不符，请先复核。':pick.reason)+'</p>'+gallery+source+
  (records?'<details><summary>查看选优依据 · '+rows.length+' 套</summary>'+records+'</details>':'')+'</details>'
}
function jobView(){
 const j=showing,done=j.items.filter(t=>t.file).length
 const it=j.items[focus]||j.items[0],state=j.state,running=state==='running'
 const series=running?'':seriesPanel(j)
 const needsAudit=!running&&(j.studio28||j.rebuild27)
 const currentAudit=needsAudit?deliveryEvidence(j):null
 const unverified=needsAudit&&!currentAudit
 const tools=btn('open','FolderOpen',series?'本次目录':'作品目录')+(it.file?'<a class="ghost row" download="'+safe(it.title)+'.'+safe(it.file.split('.').pop())+'" href="'+file(j,it.file)+'">'+icon('Download')+(series?'下载本图':'下载')+'</a>':'')
 let body=series+'<div class="panel viewer">'+bar(running?'正在生成':series?'本次出图':'结果预览',done+' / '+j.items.length,tools)
 body+='<div class="hero">'+(it.file?stage(file(j,it.file)):'<div class="stage"><div class="wait">'+(running?icon('LoaderCircle','spin'):icon('Image'))+'<b>'+it.title+'</b>'+(running?focus===j.step?'生成中，请稍候':'等待制作':'本图尚未完成')+'</div></div>')+'<div class="heroInfo result"><div class="previewTitle">图位与进度</div><div class="reviewList">'
 body+=j.items.map((r,i)=>{
  const risk=currentAudit?.rows[i]?.risk
  const check=risk===2||/需重做|需要重做/.test(r.review)?'需重做':
   risk||unverified||r.unknown||r.problems?.length||/待核/.test(r.review)?'待核':'已出图'
  const thumb=r.file?'<img alt="" src="'+file(j,r.file)+'">':icon(running&&j.step===i?'LoaderCircle':'Image',running&&j.step===i?'spin':'')
  return '<button data-item="'+i+'" class="'+(i===focus?'on':'')+'">'+thumb+safe(r.title)+'<span'+
   (risk||unverified?' class="pending27"':'')+'>'+(r.file?check:running&&j.step===i?'制作中':'')+'</span></button>'
 }).join('')
 body+='</div></div></div>'
 const finding=currentAudit?.rows[focus]
 if(unverified||finding?.risk)body+='<div class="alert27"><b>图 '+(focus+1)+' · '+(finding?.risk===2?'疑似偏差':'待核对')+'</b>　'+
  safe(finding?.reason||'缺少与当前文件匹配的大图复核记录。')+'</div>'
 body+='<div class="jobtext">'+safe(j.note)+(j.cfg.board?.item?.uncertain?'<br><b>品类待核，暂勿上架。</b> '+safe(j.cfg.board.item.check):'')+(j.items.some(x=>x.fieldSource)?'<br>已校正生成白底的近白背景，原稿保存在任务目录。请核对袖标、衣缘和实际商品。':'')+(j.automatic?'<br>全自动 · 原片排版 '+j.items.filter(r=>r.crop).length+' 张 · 实拍配场景 '+j.items.filter(r=>r.scene&&r.layout).length+' 张 · 原件或补白 '+j.items.filter(r=>r.original||r.padded).length+' 张 · 已生成 '+j.items.filter(r=>r.file&&!r.original&&!r.layout).length+' 张 · 自动返工 '+j.items.filter(r=>r.previous).length+' 张':'')+'</div><div class="buttons">'
 if(j.cfg.board?.sales)body+='</div>'+rebuildPanel(j,'studio28')+rebuildPanel(j,'rebuild27')+editorialPanel(j)+'<details class="strategy11"><summary>查看购买理由、整套卖点与备选标题 · 三案对照</summary>'+buyerPanel(j.cfg.board,safe,false,j.variants?.map(f=>file(j,f)))+'</details>'+wholePanel(j)+'<div class="buttons">'
 if(done&&j.cfg.mode==='main')body+=btn('inspect','LayoutGrid','缩略图自检')
 if(running)body+=btn('stop','CircleStop','停止任务')
 else{
  if(done<j.items.length)body+=btn('resume','Play','继续未完成','primary')
  if(it.file&&j.cfg.mode==='main'&&j.cfg.ratio==='1:1')body+=btn('layers','Image','保真合成')
  if(it.file)body+=btn('reviewPair','Images','原图对照复核')
  if(it.file&&j.cfg.mode==='main'&&j.cfg.ratio==='1:1'&&!noCopy(j.cfg,shots(j.cfg)[focus]))body+=btn('labelCard','Image','原图选款排版')
  if(it.file)body+=btn('redo','RefreshCw','重做此图')
  if(info.preserveWhite&&(focus===0||commercial(j.cfg))&&it.file&&!it.original&&shots(j.cfg)[focus]?.white)body+=btn('originalWhite','Image','白底位换回原片')
  if(info.preserveWhite&&(focus===0||commercial(j.cfg))&&it.file&&!it.layout&&shots(j.cfg)[focus]?.white)body+=btn('layoutWhite','Image','透明原图铺白底')
  body+=btn('reuse','Copy','换款沿用配置')+btn('fresh','Plus','新建')
 }
 body+='</div></div>'
 if(it.file){
 const placement=[...placementDrafts(j),...currentFrames(j).filter(d=>d.mode==='room27'||d.mode==='light28')].find(d=>d.adopted&&j.items[d.i]===it)
 body+='<div class="panel samples">'+bar('本图检查',safe(it.size||'未测尺寸'),(it.previous||it.priorId)?btn('before','History','查看上版','quiet'):'')+'<p class="warnText">'+safe(it.problems.join('，')||(it.unknown&&!it.size?'未完成尺寸检查':'未发现尺寸偏差。请核实商品外观和文字。'))+'</p><p class="descr">'+safe(it.review||'未返回文字意见。')+'</p>'+inspectionPanel(it,safe,placement)+'</div>'
 }
 const scroll=$('right').querySelector('.result .reviewList')?.scrollTop||0
 $('right').innerHTML=body
 for(const b of $('right').querySelectorAll('[data-item]')){
  const r=j.decisions?.[b.dataset.item]
  if(r&&r.file===j.items[b.dataset.item].file)b.querySelector('span').textContent=r.result
 }
 $('right').querySelector('.reviewList').scrollTop=scroll
}
function inspectThumbnails(){
 const j=showing
 if(!j||j.cfg.mode!=='main')return
 const items=j.items.map((it,i)=>({it,i})).filter(({it})=>it.file)
 if(!items.length)return
 const grid=items.map(({it,i})=>'<button data-inspect="'+i+'"><img alt="'+safe(it.title)+'" src="'+file(j,it.file)+'"><span>'+String(i+1).padStart(2,'0')+'　'+safe(it.title)+'</span></button>').join('')
 const plain=j.cfg.language==='无新增文字'||shots(j.cfg).every(s=>s.white)
 const checks=plain?[
  ['焦点','每张是否一眼能看出商品或指定部位？'],
  ['原标','包装、商标和原有印刷是否与实物相符？'],
  ['禁字','有没有多出的标签、价格或徽章？'],
  ['背景','白底图是否只保留商品，其他图的环境有无干扰？'],
  ['差异','这些画面能否分别说明不同的商品信息？']
 ]:usesSeven(j.cfg)?[
   ['原标','对照原片放大看商标、包装和细字。首图的件数、轮廓和空隙背景对吗？'],
   ['场景','两张实景能否分别看清整体和操作？手、道具和接触点是否自然？'],
   ['文案','标题是否对应画面重点？材质、规格和洗护能否从原资料核实？'],
   ['标注','左右标签有无裁切风险？每条引线都落在所指部件上吗？'],
   ['步骤','固定机位下，用两处静止部件核对位置。需要演示的动作是否真的变了？']
 ]:[
  ['卖点','每张最先记住的是哪一件事？'],
  ['层级','主标题、商品、辅助信息是否容易分清？'],
  ['价格','遮住价格和角标，还能看出购买理由吗？'],
  ['场景','遮掉文案，还能从动作看出怎么用吗？'],
  ['依据','材质、规格或适用条件能否回到原图或资料核对？']
 ]
 checks.push(['整套','遮住字后，非相邻图是否只换标题？同一部件的左右、数量、材质、可拆性和洗护说法一致吗？'])
 const notes=items.filter(({it})=>it.frame).map(({it,i})=>'<div><b>'+String(i+1).padStart(2,'0')+'</b>　'+safe(it.copy)+'　/　'+safe(it.frame)+'</div>').join('')
 const warning=copyConflicts(j.cfg,j.items).join('，')
 const records=notes?'<div class="readback"><small>模型读图记录 · 请与原图核对</small>'+notes+'</div>':''
 modal('缩略图自检','<p>先扫一眼整组，再逐张核对。点图返回相应大图。</p><div class="inspectGrid">'+grid+'</div><div class="inspectChecks">'+checks.map(([title,q])=>'<div><b>'+title+'</b><span>'+q+'</span></div>').join('')+'</div>'+(warning?'<p class="warnText">'+safe(warning)+'</p>':'')+records+'<small>仅显示已出图的 '+items.length+' 张。无价格或场景时跳过对应项，白底图只检查商品与背景。此处供人工复核。</small>')
 $('modal').classList.add('inspect')
}
function openOrder(){
 modal('本次出图指令','<div class="jobtext">'+safe(planSummary())+'</div>',btn('copySummary','Copy','复制','primary'))
}
function askRedo(){
 modal('重做 · '+showing.items[focus].title,'<p>其他图位保留在新版本，旧版仍可查看。本次会重新调用 Codex。</p><textarea class="redo" id="rev" maxlength="500" placeholder="例如：镜头更近，保留包装原文"></textarea>',btn('startRedo','RefreshCw','生成新版本','primary'))
}
async function copyText(){
 if(!shots(cfg).length)return toast('请选择至少一张图。')
 try{await navigator.clipboard.writeText(planSummary());$('modal').close();toast('已复制出图指令')}catch{openOrder()}
}
$('copy').onclick=copyText
import {openStudio} from './studio.mjs'
$('compose56').onclick=()=>openStudio({modal,btn,sources:pics.slice(),standalone:true,silent:cfg.language==='无新增文字'}).catch(alertError)
async function jobAction(act){
 if(act==='layers'){
  const j=showing,shot=shots(j.cfg)[focus]
  return openStudio({modal,btn,sources:j.refs.map(f=>file(j,f)),silent:noCopy(j.cfg,shot),white:shot.white,copy:j.cfg.board?.rows[focus],wear:j.cfg.board?.wear})
 }
 if(act==='labelCard'){
  const j=showing
  modal('原图选款排版','<p>将原图 1 排入方图。适用于透明底商品，先核对留白和原标再下载。独立导出，不改动历史成图。</p><select id="cardTheme"><option value="sage">浅绿 · 左侧标题</option><option value="ink">雾蓝 · 顶部标题</option><option value="coffee">暖米 · 左侧标题</option></select><input id="cardTitle" maxlength="14" placeholder="款式短标题"><input id="cardSub" maxlength="24" placeholder="可见细节"><p id="cardTip"></p><canvas id="labelCanvas" style="display:block;width:min(100%,46vh);margin:auto"></canvas>',btn('cardExport','Download','另存 PNG','primary'))
  const {labelCard}=await import('./label-card.mjs')
  const exportBtn=$('modal').querySelector('[data-act=cardExport]')
  let current=0
  async function update(){
   const id=++current,target=document.createElement('canvas')
   exportBtn.disabled=true
   try{
    const title=$('cardTitle').value.trim()
    await labelCard(target,file(j,j.refs[0]),title,$('cardSub').value.trim(),$('cardTheme').value)
    if(id!==current||!$('labelCanvas'))return
    target.id='labelCanvas';target.style.cssText=$('labelCanvas').style.cssText
    $('labelCanvas').replaceWith(target)
    $('cardTip').textContent=title?'':'请输入标题'
    exportBtn.disabled=!title
   }catch(e){if(id===current&&$('cardTip'))$('cardTip').textContent=e.message}
  }
  for(const k of ['cardTitle','cardSub','cardTheme'])$(k).oninput=update
  return update()
 }
 if(act==='cardExport'){
  const a=document.createElement('a');a.download='原图选款.png';a.href=$('labelCanvas').toDataURL();a.click();return
 }
 if(act==='reviewPair'){
  const j=showing,i=focus,it=j.items[i],r=j.decisions?.[i]
  const ref=j.refs.map((_,k)=>'<option value="'+k+'">原图 '+(k+1)+'</option>').join('')
  const choices=['保留','仅示意','待补证','重做','清除'].map(s=>'<option>'+s+'</option>').join('')
  modal('原图对照 · '+(i+1)+' '+it.title,
   (j.cfg.board?.identity?'<p><b>原片核对要点（自动提取）</b>　'+safe(j.cfg.board.identity)+'</p>':'')+'<div class="pairView"><div><select id="pairRef">'+ref+'</select><a id="pairLink" target="_blank" rel="noopener"><img alt="商品参考"></a></div><div><strong>当前成图</strong><a target="_blank" rel="noopener" href="'+file(j,it.file)+'"><img alt="成图" src="'+file(j,it.file)+'"></a></div></div><p>点击图片放大。先核对原标、数量与连接，再核对动作、文字和引线。看不清的细节保留疑问。</p><p class="descr">'+safe([it.review,...it.problems].filter(Boolean).join('　'))+'</p><label>本版结论　<select id="pairResult">'+choices+'</select></label><textarea maxlength="500" id="pairNote" class="redo" placeholder="写下差异或重做要求"></textarea>',
   btn('savePair','Copy','保存结论','primary')+btn('nextPair','Images','保存并看下一张')+btn('redoPair','RefreshCw','带入重做'))
  $('modal').classList.add('inspect')
  const strip=document.createElement('div')
  strip.style.cssText='display:flex;gap:6px;overflow:auto;padding:6px 0'
  strip.innerHTML=j.items.map((row,k)=>row.file?'<a target="_blank" rel="noopener" href="'+file(j,row.file)+'"><img style="width:66px;height:66px;object-fit:contain;border:2px solid '+(k===i?'#267564':'transparent')+'" alt="'+(k+1)+'" src="'+file(j,row.file)+'"></a>':'').join('')
  $('pairNote').before(strip)
  $('pairRef').value=String(r?.refIndex||0)
  $('pairRef').onchange=()=>{const a=$('pairLink');a.href=a.firstChild.src=file(j,j.refs[Number($('pairRef').value)])}
  $('pairRef').onchange()
  $('pairResult').value=r?.result||'待补证'
  $('pairNote').value=r?.note||''
  return
 }
 if(['savePair','nextPair','redoPair'].includes(act)){
  const j=showing,i=focus,note=$('pairNote').value
  const result=act==='redoPair'?'重做':$('pairResult').value
  const refIndex=Number($('pairRef').value)
  j.decisions=await api('review',{id:j.id,index:i,file:j.items[i].file,result,refIndex,note})
  if(j.selection25)j.selection25=(await api('job?id='+encodeURIComponent(j.id))).selection25
  if(act==='redoPair'){askRedo();$('rev').value=note;return}
  $('modal').close()
  if(act==='nextPair'){
   const n=j.items.findIndex((x,k)=>k>i&&x.file)
   if(n>=0){focus=n;jobView();return jobAction('reviewPair')}
  }
  jobView();toast('已保存本版复核结论');return
 }
 if(act==='inspect')return inspectThumbnails()
 if(act==='layoutWhite')return submit({parent:showing.id,index:focus,whiteLayout:true,revision:'透明原图铺白底，保留其他图。'})
 if(act==='originalWhite'){
  modal('白底位换回原片','<img style="width:100%;max-height:50vh;object-fit:contain" alt="原图 1" src="'+file(showing,showing.refs[0])+'"><p>请确认这是本款单品白底图。检查通过后在新版本中直接使用原文件，其他图和历史版本保留，不发起生图。</p>',btn('useWhite','Image','检查并沿用原片','primary'))
  return
 }
 if(act==='useWhite'){
  $('modal').close()
  return submit({parent:showing.id,index:focus,preserveWhite:true,revision:'白底位沿用原图 1，保留原始标识与文件。'})
 }
 if(act==='copySummary')return copyText()
 if(act==='startRedo'){
   const revision=$('rev').value;$('modal').close()
   return submit({parent:showing.id,index:focus,revision})
 }
 if(act==='set')return sampleSet()
 if(act==='useSet'){
  $('modal').close();sample=5;page=0;setTab('main');cfg.smart=true;cfg.sequence='standard'
  return jobAction('example')
 }
 if(act==='example'){
   const request=++seq
   if(working)return
   const [id,n,,style,desc]=activeSample()
   const r=await fetch('/examples/'+id+'.webp')
   if(!r.ok)throw Error('找不到测试素材。')
   const chosen=await readImage(await r.blob())
   if(request!==seq||working||pics.length)return
   clearBoard(cfg);pics=[chosen];cfg.name=n;cfg.brief=id==='03'?desc+' 可用素材包括叠层全貌、提梁近景、侧条末端局部与午休带饭场景。按所选图位安排，不写未经确认的容量。':desc;cfg.style=style;cfg.language='简体中文'
   if(cfg.mode==='main')cfg.ratio='1:1'
   focus=0;initFields();render();toast('已套用测试原图与风格，点「换款」可清空示例商品信息。')
 }
 if(act==='look')full('/examples/'+activeSample()[0]+'.webp','商品原图')
 if(act==='prev'||act==='next'){page=1-page;sample=page*6;preview()}
 if(act==='showPrompt')openOrder()
 if(act==='open')await api('open',{id:showing?.id})
 if(act==='redo')askRedo()
 if(act==='resume')await submit({parent:showing.id,index:-1})
 if(act==='before'){
   const it=showing.items[focus]
   full(it.previous?file(showing,it.previous):file({id:it.priorId},it.priorFile),'返工前的版本')
 }
 if(act==='stop'){await api('stop',{id:showing.id});toast('正在停止任务')}
 if(act==='reuse')switchProduct()
 if(act==='fresh')$('reset').click()
}
function panelClick(e){
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.inspect!==undefined&&showing){focus=Number(d.inspect);$('modal').close();preview();return}
 if('zoom' in d)return full(b.querySelector('img').src,d.zoom||'图片预览')
 if(d.seriesJob)return working?toast('请先等当前操作结束。'):openJob(d.seriesJob,showing.id).catch(alertError)
 if(d.tpl)return applyTemplate(d.tpl)
 if(d.remove||d.act==='saveTpl'){
   if(d.remove&&b.textContent==='删除'){b.textContent='确认删除';return}
   b.disabled=true
   return templateView(d.remove?{remove:d.remove}:{title:$('tplName').value,cfg}).catch(e=>{$('tplError').textContent=e.message;b.disabled=false})
 }
 if(d.act)return jobAction(d.act).catch(alertError)
 if(d.sample!==undefined){sample=+d.sample;preview()}
 if(d.raw!==undefined){focus=+d.raw;preview()}
 if(d.item!==undefined){focus=+d.item;preview()}
}
$('right').onclick=panelClick
$('modal').addEventListener('click',panelClick)
async function historyView(){
 const history=await api('history')
 $('archive').innerHTML='<div class="bar archiveHead"><h2>生成记录 <span class="badge">'+history.length+' 个版本</span></h2><div class="tools">'+btn('folder','FolderOpen','查看目录')+btn('new','Plus','新建套图','primary')+'</div></div>'+(history.length?'<div class="hist">'+history.map(r=>'<button class="panel hs" data-id="'+r.id+'"><img src="'+file(r,r.cover)+'" alt=""><div class="histLabel"><b>'+safe(r.name||'未命名商品')+'</b><span class="badge '+(r.state==='done'?'good':r.state==='running'?'blue':'warn')+'">'+({done:'已生成',error:'中断',running:'制作中',stopped:'已停止'}[r.state])+' '+r.done+'/'+r.total+'</span></div><small>'+safe(r.platform)+' · '+r.ratio+' · '+(r.mode==='main'?'主图':'详情页')+'</small><small>'+new Date(r.when).toLocaleString('zh-CN',{hour12:false})+'</small></button>').join('')+'</div>':'<div class="panel emptyState">'+icon('Images')+'<h3>还没有生成记录</h3><p>完成的套图与改版会保存在这里</p>'+btn('new','Plus','开始制作','primary')+'</div>')
}
$('archive').onclick=async e=>{
 const b=e.target.closest('button');if(!b)return
 try{
  if(b.dataset.act==='folder')return await api('open',{})
  if(b.dataset.act==='new'){showing=null;setTab('main');$('reset').click();return}
  if(b.dataset.id)await openJob(b.dataset.id)
 }catch(e){alertError(e)}
}


let templates=[]
function switchProduct(){
 seq++;showing=null;focus=0;pics=[]
 for(const c of Object.values(cfgByMode)){c.name='';c.brief='';clearBoard(c)}
 initFields();render()
 toast('已保留风格和图位，商品图片及卖点已清空。')
}
$('swap').onclick=switchProduct
async function templateView(update){
 templates=await api('templates',update)
 const list=templates.filter(p=>p.cfg.mode===cfg.mode)
 const label=cfg.mode==='main'?'商品套图':'详情页'
 modal('我的模板 · '+label,'<p>模板保存平台、语言、比例、风格、图位和质检选项。商品照片、名称和卖点仅用于当前商品。</p><div class="saveForm"><input id="tplName" maxlength="36" placeholder="模板名称，例如 春季上新"><button data-act="saveTpl" class="primary">'+icon('Save')+'保存当前配置</button></div><div class="tplList">'+(list.map(p=>'<div class="tpl"><div><b>'+safe(p.title)+'</b><small>'+safe([p.cfg.platform,p.cfg.style,p.cfg.ratio,shots(p.cfg).length+(cfg.mode==='main'?' 张':' 屏')].join(' · '))+'</small></div><button class="link" data-tpl="'+p.id+'">套用</button><button class="quiet" data-remove="'+p.id+'">删除</button></div>').join('')||'<p>当前分类还没有模板。</p>')+'</div><p id="tplError" role="status"></p>')
 $('tplName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('modal').querySelector('[data-act="saveTpl"]').click()}
}
$('presets').onclick=()=>templateView().catch(alertError)
function applyTemplate(id){
 const tpl=templates.find(p=>p.id===id)
 const {name,brief}=cfg
 cfg=cfgByMode[cfg.mode]=validate({...structuredClone(tpl.cfg),name,brief})
 if(!cfg.smart)customized.add(cfg)
 showing=null;focus=0;seq++;initFields();render();$('modal').close()
 toast('已套用「'+tpl.title+'」，保留当前商品信息。')
}

async function openJob(id,fromSet){
 const request=++seq
 const job=await api('job?id='+encodeURIComponent(id)+(fromSet?'&fromSet='+encodeURIComponent(fromSet):''))
 const refs=await Promise.all(job.refs.map(async f=>{
   const r=await fetch(file(job,f))
   if(!r.ok)throw Error('找不到该版本的参考图片。')
   return readImage(await r.blob())
 }))
 if(request!==seq)return
 pics=refs;showing=job;cfg=cfgByMode[job.cfg.mode]=structuredClone(job.cfg)
 if(!cfg.smart)customized.add(cfg)
 focus=Math.max(0,job.items.findIndex(r=>r.file))
 if(job.state==='running'){active=id;focus=job.step}
 else if(active===id)active=''
 setTab(cfg.mode);goMobile()
}
async function submit(data){
 if(working||active)return toast('请等当前任务结束后再提交。')
 working='send';structure()
 try{
   const j=await api('generate',data)
   showing=j;focus=data.index>=0?data.index:j.step
   active=j.state==='running'?j.id:''
   preview();goMobile()
 }catch(e){alertError(e)}
 finally{working='';structure()}
}
$('generate').onclick=async()=>{
 try{
  if(active)return await openJob(active)
  if(!pics.length)return $('files').click()
  const finish=(next,proofId,locked,keepWhite,auto)=>submit({...auto,cfg:next,proofId,locked,images:pics,preserveWhite:!!keepWhite||!!whiteSelection&&!layoutMode,whiteLayout:layoutMode})
  if(commercial(cfg))return openBoard({cfg,pics,modal,btn,api,safe,finish,white:!!whiteSelection})
  await finish(cfg)
 }catch(e){alertError(e)}
}
$('write').onclick=async()=>{
 if(working==='copy'){
   try{await api('stop',{id:'write'})}catch(e){alertError(e)}
   return
 }
 if(!pics.length)return toast('先在上方选择商品图，或套用右侧示例。')
 if(working||active)return
 working='copy';structure()
 try{
   const {answer}=await api('write',{cfg,images:pics})
   const lines=answer.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
   if(!lines.length)throw Error('未取得文案，请再试一次。')
   const name=lines.length>1?lines.shift().replace(/^(?:名称|商品名称|商品名)[：: ]+/,''):''
   cfg.name=cfg.name||name.slice(0,80)
   const next=lines.join('\n').replace(/^卖点[：: ]+/,'')
   cfg.brief=(cfg.brief&&!next.includes(cfg.brief)?cfg.brief+'\n'+next:next).slice(0,2500)
   initFields();change();toast('已补充商品信息，请确认卖点与实物一致。')
 }catch(e){alertError(e)}
 finally{working='';structure()}
}
let polling=false,misses=0
async function poll(){
 if(!active||polling)return
 const id=active
 polling=true
 try{
   const j=await api('job?id='+encodeURIComponent(id))
   if(id!==active)return
   misses=0
   if(j.state!=='running'){active='';toast(j.note,6000)}
   if(showing?.id===id&&JSON.stringify(j)!==JSON.stringify(showing)){
     showing=j;preview()
   }
   if(currentTab==='history')await historyView()
   if(!active)structure()
 }catch(e){if(++misses===2)alertError(e)}
 finally{polling=false}
}
async function boot(){
 initFields();render()
 try{
  info=await api('info');health()
  if(info.active){active=info.active;structure();await openJob(active)}
  if(info.copying)toast('另一页面正在帮写，请等待完成后再生成。')
 }catch(e){alertError(e)}
 setInterval(poll,1800)
}
boot()

function inspectionPanel(it,escape,placement){
 if(!it.inspection&&!it.scene&&!it.purchase&&!placement)return ''
 const kind=it.comparison?.used||it.contextFallback?.use||it.contextProof?.use||it.windowProof?.use||it.closing?.use||it.visibility?.use||it.outcome?.use||it.offer?.use||it.handling?.use||it.gesture?.use||it.fitCheck?.use||it.retail?.use||it.live?.use?it.frame:it.edge?.use||it.spread?.use||it.recovery?.use?it.frame:it.native?.use?'首图 · 原片自然明暗':it.paper?.use?'首图 · 保留原片底色':it.feature?.use?'原片首图 · 实景光影':it.purchase?'选购依据 · 实拍对照':it.scene?(it.placement?.use?'实拍商品合入场景':it.retake?.use?'场景动作复拍 · 接触复验':it.choice?.use?'场景生成 · 已比对原片':'生活环境与实拍分层'):it.demo?.use?'操作复拍 · 核对实际接触':it.actionCheck?.used?(it.actionCheck.mode==='still'?'原片结构示意，未演示动作':'原画面增加安全边距'):'原片复核'
 const records=[['初审',it.inspection?.first?.reason],['首图实景比较',it.feature?.reason],['原底首图复验',it.paper?.reason],['商品名与明暗',it.native?.reason],['重排复验',it.inspection?.recheck?.reason],['操作复验',it.actionCheck?.reason],['接触点复拍',it.demo?.reason],['实拍合成',it.placement?.reason],['场景候选',it.choice?.reason],['场景动作复拍',it.retake?.reason],['遗留问题复验',it.recovery?.reason],['分栏复验',it.spread?.reason],['边缘与明暗',it.edge?.reason],['文案与实物证据',it.retail?.reason],['选购准备与原片',it.fitCheck?.reason],['双手动作复验',it.gesture?.reason],['首图与选购判断',it.offer?.reason],['真人选购接触',it.handling?.reason],['可见使用结果',it.outcome?.reason],['小图轮廓',it.visibility?.reason],['原片明暗与选购条件',it.closing?.reason],['原片窗光',it.windowProof?.reason],['其他场景的触点核验',it.contextProof?.reason],['原角度接触',it.labelTouch?.reason],['原片回退',it.contextFallback?.reason],['真实使用结果补验',it.usage20?.reason],['交付终审'+(it.final20?.replaced?' · 原片复排或回退':''),it.final20?.reason],['整套对照'+(it.comparison?.used?' · 采用':' · 保留原稿'),it.comparison?.reason],...(it.lifeProofs||[]).map((p,n)=>['真人中景 '+(n+1)+(p.use?' · 采用':' · 落选'),p.reason])].filter(([,s])=>s)
 return '<details class="check12"><summary>'+escape(placement?.label||kind)+'</summary>'+(placement?'<p>交付图为静态场景。以下记录含此前各轮的检查。</p>':'')+records.map(([k,s])=>'<p><b>'+k+'</b>　'+escape(s)+'</p>').join('')+'<small>视觉复核无法验证尺寸、附件或实际性能。</small></details>'
}

function placementDrafts(j){
 const p=j.place24
 if(!p)return []
 const positions=shots(j.cfg).flatMap((s,i)=>s.white?[]:[i])
 return (p.drafts||[]).flatMap((d,k)=>{
  const slot=d.slot??d.i,i=positions[slot]
  if(![0,1,3].includes(slot)||!j.items[i]||!d.file)return []
  const adopted=p.used===true&&p.slots?.includes(slot)&&j.items[i].file===d.file
  const label=d.mode==='source24'?'原片结构核对':(d.mode||p.mode)==='spread24'?'原片与场景分栏':'原片合入场景'
  const why=p.rows?.[k]?.slot===i+1?p.rows[k].why:''
  return [{...d,slot,i,adopted,label,why}]
 })
}
function placePanel(j,drafts){
 const p=j.place24
 if(!p)return ''
 const last=j.history24
 const history=last?'<p><b>上次同原片任务</b>　'+safe(last.id)+'　七项加权分 '+safe(last.from)+' → '+safe(last.to)+'<br>'+
  safe(last.losses.join('，')||'未发现单项下降')+'。两次评分分开完成，请结合前后实物和动作核对。'+(last.uncertain?'前稿仍需复验细节。':'')+'</p>':''
 const selected=drafts.filter(d=>d.adopted)
 const status=selected.length?'采用图 '+selected.map(d=>d.i+1).join('、'):j.state==='running'?'复核中':'保留前稿'
 const scores=selected.length&&Number.isFinite(p.prior?.total)&&Number.isFinite(j.card21?.total)?
  '<p>整套商业评分　'+safe(p.prior.total)+' → '+safe(j.card21.total)+' / 100</p>':''
 const card=(src,name,caption,copy,adopted=false,why='')=>{
  const text=j.cfg.language==='无新增文字'?'':copy
  return '<section class="'+(adopted?'adopted':'')+'"><button data-zoom aria-label="放大'+name+'"><img src="'+file(j,src)+'" alt="'+name+'"></button><b>'+name+'</b>'+
   '<span>'+caption+'</span>'+(text?'<small>'+safe(text)+'</small>':'')+(why?'<small>单图复核 · '+safe(why)+'</small>':'')+'</section>'
 }
 const cards=[...new Set(drafts.map(d=>d.i))].sort((a,b)=>a-b).map(i=>{
  const set=drafts.filter(d=>d.i===i),changed=set.some(d=>d.adopted)
  const item=j.items[i],base=changed?item.previous:item.file,title='图 '+(i+1)+' · '
  const before=base&&!set.some(d=>d.file===base)?card(base,title+'入景前',changed?'前稿':'当前交付',changed?'':item.copy):''
  return '<div class="buyerShots">'+before+set.map(d=>card(d.file,title+d.label,d.adopted?'采用':'候选',d.copy,d.adopted,d.why)).join('')+'</div>'
 }).join('')
 const list=p.list?'<p>160 像素首图换序比较 · '+(p.list.pass?'通过':'未胜出')+'</p>':''
 const rounds=(p.rounds||[]).filter(r=>r.reason).map(r=>{
  const positions=[...new Set(drafts.filter(d=>r.slots.includes(d.slot)).map(d=>d.i+1))]
  const vote=r.vote,show=x=>safe(x.score.join(' / '))+'　光影 '+safe(x.light)+'　构图 '+safe(x.variety)
  const comparison=Array.isArray(vote?.before?.score)&&Array.isArray(vote?.after?.score)?'<br>吸引 / 理解 / 信任 / 决策　各 5 分，光影和构图各 2 分<br>前稿　'+show(vote.before)+'<br>候选　'+show(vote.after):''
  return '<p>图 '+positions.join('、')+'　'+safe(r.reason)+comparison+'</p>'
 }).join('')
 return '<details class="strategy11 place24"><summary>原片入景与购买理由 · '+status+'</summary>'+
  '<p>'+safe(p.reason)+'</p>'+scores+history+(cards?cards+'<small>静态场景只展示商品外观与摆放环境，不计为真人使用证据。</small>':'')+
  (list||rounds?'<details><summary>查看复核过程</summary>'+list+rounds+'</details>':'')+'</details>'
}
function deliveryEvidence(j){
 // Never fall back to an earlier review after the actual image was replaced.
 if(j.studio28)return stageEvidence(j,'studio28')
 if(j.rebuild27)return stageEvidence(j,'rebuild27')
 for(const step of [j.editorial26,j.claims25,j.confirm25,j.retail25,j.outline24,j.place24,j.habit23,j.positive23,j.choice23]){
  if(!step)continue
  const q=step.used?step.after:step.close
  if(!step.used&&!q)continue
  if(!Array.isArray(q?.rows)||q.rows.length!==j.items.length)return
  const hashes=j.card21?.hashes
  if(hashes&&(q.hashes?.length!==hashes.length||hashes.some((h,i)=>h!==q.hashes[i])))return
  return q
 }
}
// The next stage archives the six files it received. Use those files when
// reviewing the previous round, even if later work replaced some of them.
function stageEvidence(j,key){
 const p=j[key],q=p?.used?p.after:p?.close
 const next=key==='rebuild27'&&j.studio28?.used?j.studio28:null
 const hashes=next?(next.prior?.hashes||next.close?.hashes):j.card21?.hashes
 if(!Array.isArray(q?.rows)||q.rows.length!==j.items.length||hashes?.length!==j.items.length+1||
    hashes.length!==q.hashes?.length||hashes.some((h,i)=>!h||h!==q.hashes[i]))return
 if(!next&&j.items.some((item,i)=>item.final20?.sha!==hashes[i+1]))return
 if(p.used){
  const frames=stageFrames(j,key)
  if(!p.slots?.length||!p.slots.every(k=>frames.some(d=>d.slot===k&&d.adopted)))return
 }
 return q
}
// Draft slots count marketing images. Items, review rows and file hashes
// include the white background image, which can be the first item.
function stageFrames(j,key){
 const p=j[key],next=key==='rebuild27'&&j.studio28?.used?j.studio28:null
 if(!Array.isArray(p?.drafts))return []
 const positions=shots(j.cfg).flatMap((s,i)=>s.white?[]:[i])
 const modes={proof27:'实物全貌与环境分区',margin27:'操作近景安全留边',room27:'原片静物入景',story27:'真人使用示意',detail27:'原片微距',decision26:'选购问答',
  light28:'原片实景摄影',touch28:'真人使用示意',detail28:'实物近景',answer28:'选购实证'}
 const seen=new Set()
 return p.drafts.flatMap(d=>{
  const k=d?.slot,i=positions[k],item=j.items[i]
  if(!Number.isInteger(k)||!item||d.i!==i||d.file!==key+'-'+k+'.png'||seen.has(k))return []
  seen.add(k)
  const selected=p.used===true&&p.slots?.includes(k)
  const atEnd=next?next.beforeFiles?.[i]:item.file
  const adopted=!!(selected&&atEnd===d.file&&d.sha&&d.sha===p.after?.hashes?.[i+1])
  const before=p.beforeFiles?.[i]||(selected?item.previous:atEnd)
  const row=p.rows?.find(t=>t.slot===i+1)
  return [{...d,label:modes[d.mode]||'候选稿',before,adopted,row,why:row?.why}]
 }).sort((a,b)=>a.i-b.i)
}
function currentFrames(j){
 if(!(j.studio28||j.rebuild27)||!deliveryEvidence(j))return []
 return ['studio28','rebuild27'].flatMap(key=>stageFrames(j,key)).filter(d=>
  d.adopted&&d.file===j.items[d.i].file&&d.sha===j.items[d.i].final20?.sha)
}
const staticScene=d=>d.slot===3&&!['story27','touch28'].includes(d.mode)
function studioLayout(j,p,frames,image,verified){
 const roles=['首图','操作','细节','使用','选购']
 const positions=shots(j.cfg).flatMap((s,i)=>s.white?[]:[i])
 const cells=positions.map((i,k)=>{
  const item=j.items[i],d=frames.find(t=>t.slot===k)
  const updated=verified&&d?.adopted
  const state=!verified?'待核':updated?'采用新稿':'保留前稿'
  return '<figure'+(updated?' class="updated"':'')+'>'+image(item.file,'图 '+(i+1)+' · '+roles[k])+
   '<figcaption>图 '+(i+1)+' · '+roles[k]+'<b>'+state+'</b></figcaption></figure>'
 }).join('')
 const targets=(p.issues||[]).filter(t=>Number.isInteger(positions[t.slot])&&t.reason)
  .map(t=>'<li><b>图 '+(positions[t.slot]+1)+'</b>　'+safe(t.reason)+'</li>').join('')
 const count=frames.filter(d=>d.adopted).length
 const summary=verified?'本套采用 '+count+' 张新稿，保留 '+(positions.length-count)+' 张前稿。':'图位复核尚未确认。'
 return '<p><b>本次五张营销图</b>　'+summary+'实景采用率只统计首图与使用图的实景候选。</p>'+
  '<div class="layout28">'+cells+'</div>'+(targets?'<h4>本轮改进目标</h4><ul>'+targets+'</ul>':'')
}
function studioDecision(p,d){
 const checks={identity:'商品一致性存疑',readable:'文案难读或不符',visible:'卖点证据不足',improves:'与前稿相比未见提升'}
 if(d.mode==='touch28')Object.assign(checks,{single:'画面不连贯',contact:'未确认直接接触',loaded:'未看清使用对象或负载',result:'未确认使用结果'})
 const missing=Object.keys(checks).filter(k=>d.row?.[k]===false).map(k=>checks[k])
 const list=d.slot===0&&typeof p.list?.pass==='boolean'?'首图换序'+(p.list.pass?'通过':'未胜出'):''
 const round=(p.rounds||[]).findLast(t=>t.slots?.includes(d.slot))
 const reason=[missing.join('、'),list,d.why,!d.adopted&&round?.reason].filter(Boolean)
 const title=d.adopted?'采用依据':'保留前稿的原因'
 return '<p class="decision28"><b>'+title+'</b>　'+safe([...new Set(reason)].join(' · ')||p.reason||'未记录单图依据')+'</p>'
}
function rebuildPanel(j,key){
 const v=j.cfg.board?.campaign?.visual,p=j[key],studio=key==='studio28'
 if((studio?v?.lifestyle!==28:v?.rebuild!==27)||!j.automatic||j.parent||j.items.length!==6)return ''
 const history=!studio&&j.studio28?.used
 const frames=stageFrames(j,key),q=stageEvidence(j,key)
 const running=j.state==='running',invalid=p&&!q&&!running
 const changes=frames.filter(d=>d.adopted).map(d=>d.i+1)
 const scenes=frames.filter(d=>[0,3].includes(d.slot)&&['light28','touch28'].includes(d.mode))
 const taken=scenes.filter(t=>t.adopted).length
 const ratio=scenes.length?'实景采用 '+taken+' / '+scenes.length+'（'+Math.round(100*taken/scenes.length)+'%）':'无实景候选'
 const status=running?'正在复核':invalid?'文件与复核记录不符':!p?'暂无复核记录':
  (studio?ratio+' · ':history?'前一轮 · ':'')+(changes.length?'采用图 '+changes.join('、'):frames.length?'保留前稿':'未替换图位')
 const prev=$('right').querySelector('.'+key)
 const keep=prev?.dataset.job===j.id
 const image=(src,name)=>{
  if(!/^[\w-]+\.(?:png|jpg|webp)$/i.test(src||''))return '<span>暂无预览</span>'
  return '<button data-zoom="'+name+'" aria-label="放大'+name+'"><img src="'+file(j,src)+'" alt="'+name+'"></button>'
 }
 const brief=(studio?[['生活情境',v.occasion||v.location27],['光线与落点',v.daylight],['保真重点',v.boundary||v.anchor27],['买前顾虑',v.doubt],['取景理由',p?.idea?.why],['列表视图核验',p?.reading?.why],...(p?.places||[]).map(t=>[(t.slot===0?'首图':'使用图')+(t.verdict==='change'?'需改拍环境':t.verdict==='keep'?'朝向与场景':'证据不足'),t.q?.why])]:
  [['生活场景',p?.idea?.scene||v.location27],['保真重点',v.anchor27],['使用计划',v.usage27]]).filter(([,s])=>s)
 if(studio&&p&&q&&!running&&(!j.rebuild27||stageEvidence(j,'rebuild27'))){
  const live=d=>[0,3].includes(d.slot)&&['room27','story27','light28','touch28'].includes(d.mode)
  const submitted=stageFrames(j,'rebuild27').concat(frames).filter(live).length
  const retained=currentFrames(j).filter(live)
  const clear=retained.filter(d=>q.rows[d.i].risk===0&&
   (d.mode!=='story27'&&d.mode!=='touch28'||q.single&&q.touch&&q.result)).length
  if(submitted)brief.push(['两轮实景合计','终稿保留 '+retained.length+' / '+submitted+' 张，工坊复核无疑点 '+clear+' 张。单独评估跨版本整套资格。'])
 }
 const raw=j.refs?.[0]
 const intro='<div class="rebuildBrief">'+(raw?image(raw,'商品原片'):'')+'<dl>'+
  brief.map(([k,s])=>'<dt>'+k+'</dt><dd>'+safe(s)+'</dd>').join('')+'</dl></div>'
 const current=d=>{
  const r=q?.rows[d.i]
  if(invalid||!r)return '等待大图复核'
  if(r.risk)return (r.risk===2?'疑似偏差':'需核细节')+' · '+safe(r.reason)
  if(d.slot!==3)return safe(r.reason)
  if((d.adopted&&staticScene(d))||(!history&&currentFrames(j).some(staticScene)))return '原片静物入景，未演示真人操作'
  const use=!q.single||!q.touch?'未确认直接使用':q.result?'接触及用途结果可见':'仅确认接触'
  return use+' · '+safe(q.evidence||r.reason)
 }
 const pairs=frames.map(d=>{
  const n='图 '+(d.i+1),changed=d.adopted&&!invalid
  const leftTitle=studio?'前稿':'重建前',rightTitle=studio?'候选稿':'重建稿'
  const left=n+' · '+leftTitle,right=n+' · '+d.label
  const candidate=running?'复核中':invalid?'待复核':changed?'已采用':'未采用'
  const before=d.before!==d.file?image(d.before,left):'<span>前稿未留存</span>'
  const caption=j.cfg.language!=='无新增文字'&&d.copy?'<p><b>候选文案</b>　'+safe(d.copy)+'</p>':''
  return '<section class="rebuildPair"><h4>'+n+'　'+d.label+'</h4><div class="rebuildImages">'+
   '<figure'+(studio&&!changed&&!invalid&&!running?' class="retained"':'')+'>'+before+'<figcaption>'+leftTitle+(!changed&&!invalid&&!running?' · 沿用':'')+'</figcaption></figure>'+
   '<figure'+(changed?' class="chosen"':'')+'>'+image(d.file,right)+'<figcaption>'+rightTitle+' · '+candidate+'</figcaption></figure></div>'+
   (studio&&!invalid&&!running?studioDecision(p,d):d.why?'<p><b>候选复核</b>　'+safe(d.why)+'</p>':'')+
   caption+'<p class="delivered'+(q?.rows[d.i]?.risk||invalid?' flag':'')+'"><b>'+(history?'本轮结果':'当前图位')+'</b>　'+current(d)+'</p></section>'
 }).join('')
 const reason=invalid?'当前成图缺少对应的复核依据，请重新核实。':p?.reason
 const total=history?j.studio28.prior?.total:j.card21?.total
 const scores=!invalid&&changes.length&&[p.prior?.total,total].every(Number.isFinite)?
  '<p>整套商业评分　'+p.prior.total+' → '+total+' / 100</p>':''
 const notes=[!studio&&p?.idea?.why,...(p?.skips||[]),...(p?.rounds||[]).map(r=>r.reason)].filter(s=>typeof s==='string'&&s!==reason)
 const details=notes.length?'<details'+(keep&&prev.querySelector('details')?.open?' open':'')+'><summary>'+(studio?'查看跳过原因与整套复核':'查看重建与回退依据')+'</summary>'+
  notes.map(s=>'<p>'+safe(s.split('\n')[0])+'</p>').join('')+'</details>':''
 const layout=studio&&p?studioLayout(j,p,frames,image,!invalid&&!running):''
 return '<details class="strategy11 frameReview '+key+'" data-job="'+safe(j.id)+'"'+(keep&&prev.open?' open':'')+'>'+
  '<summary>'+(studio?'生活实景与取舍':'场景重建与保真回退')+' · '+status+'</summary>'+intro+layout+
  (reason?'<p class="rebuildVerdict">'+safe(reason)+'</p>':'')+scores+pairs+details+'</details>'
}
function editorialPanel(j){
 const v=j.cfg.board?.campaign?.visual,p=j.editorial26
 if(v?.editorial!==26||!j.automatic||j.parent)return ''
 const index=shots(j.cfg).flatMap((s,i)=>s.white?[]:[i])
 if(index.length!==5)return ''
 const q=deliveryEvidence(j)
 const action={load:'承托或装入',dispense:'取用',carry:'携行',operate:'实际操作',display:'静态展示'}[v.contact]
 const risk=q?.rows.filter(r=>r.risk>0).length
 const scene=q?.rows[index[3]]
 const status=j.state==='running'?'复核中':!q||j.confirm25?.pending?'等待大图复核':risk?'需核对 '+risk+' 张':'大图未见疑点'
 const still=currentFrames(j).some(staticScene)
 const use=!scene?'待核实':scene.risk?'动作图有疑点':still?'原片静物入景':!q.single||!q.touch?'未确认直接使用':q.result?'接触及用途结果可见':'仅确认接触'
 const image=(f,label)=>'<button data-zoom="'+label+'" aria-label="放大'+label+'"><img src="'+file(j,f)+'" alt="'+label+'"></button>'
 const outline=[
  ['生活场景',v.beat||v.moment,[0]],
  ['原标与结构',v.lock||v.avoid,[1,2]],
  ['使用动作',[action,v.touch].filter(Boolean).join(' · '),[3]],
  ['购买取舍',v.decision||v.choice,[4]]
 ]
 const rows=outline.map(([title,idea,slots])=>{
  const evidence=slots.map(k=>{
   const i=index[k],it=j.items[i],r=q?.rows[i],name='图 '+(i+1)
   const reason=k===3&&!still&&q?.evidence?[q.evidence,r?.risk?r.reason:''].filter(Boolean).join(' · '):r?.reason
   const word=r?.risk===2?'疑似偏差':r?.risk===1?'需核细节':k===3?use:''
   const copy=j.cfg.language!=='无新增文字'&&[0,4].includes(k)?it?.copy:''
   return '<section class="'+(r?.risk?'flag':'')+'">'+
    (it?.file?image(it.file,name+' · 本次成图'):'<span></span>')+
    '<div><b>'+name+(word?' · '+word:'')+'</b>'+(copy?'<p>'+safe(copy)+'</p>':'')+
    '<span>'+safe(reason||'待大图复核')+'</span></div></section>'
  }).join('')
  return '<div class="editorialRow"><div><b>'+title+'</b><p>'+safe(idea||'未指定')+'</p></div><div>'+evidence+'</div></div>'
 }).join('')
 const candidates=(p?.drafts||[]).map((d,n)=>{
  const i=index[d.slot]
  if(!Number.isInteger(i)||i!==d.i||d.file!=='editorial26-'+d.slot+'.png')return ''
  const selected=p.used&&p.slots?.includes(d.slot)&&j.items[i]?.file===d.file
  const row=p.rows?.[n]?.slot===i+1?p.rows[n]:p.rows?.find(r=>r.slot===i+1)
  const label='图 '+(i+1)+' · '+(selected?'已采用':'候选')
  return '<section class="'+(selected?'adopted':'')+'">'+image(d.file,label)+'<b>'+label+'</b>'+
   '<span>'+safe(j.cfg.language==='无新增文字'?'':d.copy)+'</span><small>'+safe(row?.why)+'</small></section>'
 }).join('')
 const prev=$('right').querySelector('.editorial26')
 const keepOpen=prev?.dataset.job===j.id&&prev.open
 return '<details class="strategy11 editorial26 buyer22" data-job="'+safe(j.id)+'"'+(keepOpen?' open':'')+'>'+
  '<summary>商业摄影与选购 · '+status+'</summary>'+
  '<div class="editorialLabels"><b>策划意图</b><b>本次成图与复核依据</b></div>'+rows+
  (p?.reason?'<p class="editorialReason">'+safe(p.reason)+'</p>':'')+
  (candidates?'<details><summary>查看本轮候选</summary><div class="buyerShots">'+candidates+'</div></details>':'')+'</details>'
}
function evidencePanel(j,placed){
 const t=j.habit23||j.positive23||j.choice23
 const pass=j.retail25
 const note=(j.confirm25?.pending?'<p>独立复验尚未完成。</p>':'')+(j.claims25?.reason?'<p><b>原片说明复验</b>　'+safe(j.claims25.reason)+'</p>':'')+(pass?.reason?'<p><b>本轮复查 · '+(pass.used?'采用新稿':'保留前稿')+'</b>　'+safe(pass.reason)+'</p>':'')
 const q=deliveryEvidence(j)
 if(!q?.rows)return note||j.editorial26?'<details class="strategy11 evidence23"><summary>大图复验 · 待核</summary>'+note+'</details>':''
 const risks=q.rows.map((row,i)=>({...row,pos:i+1})).filter(row=>row.risk)
 const use=placed.some(staticScene)?'使用图为静态场景，未演示真人操作':(q.single&&q.touch&&q.result?'接触和用途结果均可见':'使用结果未完全确认')+' · '+safe(q.evidence)
 const draft=t?.round?.drafts?.[0]
 return '<details class="strategy11 evidence23"><summary>大图复验 · '+(risks.length?'需核对 '+risks.length+' 张':'未发现实物疑点')+'</summary>'+note+'<p>'+use+'</p>'+
  risks.map(r=>'<section><b>图 '+r.pos+' · '+(r.risk===2?'疑似偏差':'证据不足')+'</b><span>'+safe(r.reason)+'</span></section>').join('')+
  (draft?'<div class="buyerShots"><section class="'+(t.used?'adopted':'')+'"><button data-zoom aria-label="放大实物选购候选"><img src="'+file(j,draft.file)+'" alt="实物选购依据"></button><b>选购候选 · '+(t.used?'采用':'保留前稿')+'</b><small>'+safe(draft.copy)+'</small></section></div>':'')+
  (t?'<p>'+(pass?.used?'前轮':'')+'选购图 · '+safe(t.reason)+'</p>':'')+'</details>'
}
function photoPanel(j,placed){
 const a=j.photo23
 if(!a)return ''
 const {info,round,used}=a
 const claimed=used.filter(i=>!placed.some(d=>d.i===i)).map(i=>i+1)
 const evidence=info.single?info.action:'分栏或有对照小窗'
 const buttons=round.drafts.map(d=>{
  const selected=j.items[d.i]?.file===d.file
  const row=round.rows.find(x=>x.slot===d.i+1)
  const why=d.slot===0&&a.list&&!a.list.pass?'列表两轮对比未胜出':round.review?.rows?.[d.i]?.state!=='相符'&&round.review?.rows?.[d.i]?.reason||row?.why||a.reason
  return '<section class="'+(selected?'adopted':'')+'"><button data-zoom aria-label="放大图 '+(d.i+1)+' 的摄影候选"><img src="'+file(j,d.file)+'" alt="摄影候选"></button><b>图 '+(d.i+1)+' · '+(selected?'采用':'未采用')+'</b><span>'+safe(d.copy)+'</span><small>'+safe(why)+'</small></section>'
 }).join('')
 return '<details class="strategy11 buyer22 photo23"><summary>生活摄影与使用结果 · '+(claimed.length?'更新图 '+claimed.join('、'):placed.length?'前一轮记录':'保留前稿')+'</summary>'+
  '<p>复拍前 · '+info.frames.map(safe).join('　/　')+'</p><div class="buyerBrief">'+
  [['首图吸引',info.scores[0]+' / 2'],['场景光影',info.scores[1]+' / 2'],['构图变化',info.scores[2]+' / 2'],['原场景接触',evidence]].map(([k,v])=>'<div><b>'+k+'</b><p>'+safe(v)+'</p></div>').join('')+'</div>'+
  '<p>'+safe(info.why)+'</p><p>复拍前的接触与结果 · '+safe(info.contact)+'</p>'+
  (buttons?'<div class="buyerShots">'+buttons+'</div>':'')+
  (round.vote?'<p>整套对照 · 吸引、理解、信任、选购　'+safe(round.vote.before.score.join(' / '))+' → '+safe(round.vote.after.score.join(' / '))+'</p>':'')+
  '<p>'+safe(a.reason)+'</p></details>'
}
function purchasePanel(j,placed){
 const r=j.buyer22
 if(!r)return ''
 const used=r.used.filter(i=>!placed.some(d=>d.i===i)&&!j.photo23?.used.includes(i)&&!((j.choice23?.used||j.positive23?.used||j.habit23?.used)&&/^photo23-(choice|fit|habit)/.test(j.items[i].file))).map(i=>i+1)
 const tags=['购买理由','局部用途','结构依据','实际使用','买前选择']
 const round=(o,label)=>{
  if(!o?.drafts?.length)return ''
  const vote=o.vote
  return '<h4>'+label+'</h4><div class="buyerShots">'+o.drafts.map(t=>{
   const accepted=t.file&&j.items[t.i].file===t.file
   const check=o.rows?.find(q=>q.slot===t.i+1)
   const verdict=o.review?.rows?.[t.i]
   const reason=t.skip||(!check?.improves||!check.identity||!check.readable||!check.visible?check?.why:verdict?.state!=='相符'?verdict?.reason:!accepted&&vote&&!vote.pass?vote.after.why:check.why)
   return '<section class="'+(accepted?'adopted':'')+'">'+(t.file?'<button data-zoom aria-label="放大'+tags[t.slot]+'"><img src="'+file(j,t.file)+'" alt="'+tags[t.slot]+'"></button>':'')+'<b>'+tags[t.slot]+' · '+(accepted?'采用':'未替换')+'</b><span>'+safe(t.copy)+'</span><small>'+safe(reason||'保留此前交付图')+'</small></section>'
  }).join('')+'</div>'+(vote?'<p>整套比较 · 吸引、理解、信任、决策　'+safe(vote.before.score.join(' / '))+' → '+safe(vote.after.score.join(' / '))+'　'+safe(vote.after.why)+'</p>':'')
 }
 return '<details class="strategy11 buyer22"><summary>购买理由与选购依据 · '+(used.length?'更新图 '+used.join('、'):'沿用前稿')+'</summary><div class="buyerBrief">'+
 [['购买顾虑',r.plan.problem],['购买理由',r.plan.benefit],['使用时刻',r.plan.occasion],['实物保护',r.plan.protect]].map(([k,v])=>'<div><b>'+k+'</b><p>'+safe(v)+'</p></div>').join('')+'</div>'+
 round(r.first,'原片与使用证据')+round(r.second,'场景与选购复试')+round(r.caption?.round,'使用图文字分区')+round(r.guide?.round,'买前实物对照')+(r.guide?'<p>'+safe(r.guide.reason)+'</p>':'')+
 (r.hero?'<p>160 像素反序比较 · '+safe(r.hero.reason)+'</p>':'')+(r.caption?'<p>'+safe(r.caption.reason)+'</p>':'')+'<p>'+safe(r.reverted||r.note||'以逐图终审中的文件为准。分数仅供设计复盘。')+'</p></details>'
}

function artPanel(j,placed){
 const a=j.art21,c=j.card21
 if(!a&&!c)return ''
 const h=j.items.find(t=>t.cover),title={A:'生活场景',B:'品牌配色',C:'原片合成',D:'痛点利益',original:'原片首图'}
 const candidates=a?.options||[]
 const adopted=candidates.find(t=>t.file&&t.file===h?.file)
 const repair=a?.recovery
 const final=placed.find(d=>d.slot===0)?.label||(h?.file==='editorial26-0.png'?'商业摄影新稿':h?.file==="photo23-0.png"?"生活摄影复拍":h?.file?.startsWith("buyer22-")?"购买理由新版":repair?.used&&h?.file===repair.file?'静物场景复试':adopted?title[adopted.key]:h?.file===a?.source?'保留原稿':j.release20?'终审复排':'复核中')
 const blocks=candidates.map(t=>{
  const best=adopted===t
  const rows=a.passes.map(p=>p.rows?.[p.order.indexOf(t.key)]).filter(Boolean)
  const summary=a.summary?.find(s=>s.key===t.key)
  const label=t.skip||summary?.problem||rows.at(-1)?.why||'待对照'
  return '<section class="'+(best?'picked21':'')+'">'+(t.file?'<button data-zoom aria-label="放大'+title[t.key]+'"><img src="'+file(j,t.file)+'" alt="'+title[t.key]+'"></button>':'')+
   '<b>'+safe(t.key)+'　'+safe(title[t.key])+(best?' · 采用':'')+'</b><span>'+safe(t.copy)+'</span><small>'+safe(rows.length?'列表名次　'+rows.map(r=>r.rank).join(' / '):'')+'</small><small>'+safe(label)+'</small></section>'
 }).join('')
 const marks=['首图吸引','需求匹配','卖点理解','生活场景','平面排版','使用证据','购买决策']
 const usage=placed.some(staticScene)?'静态场景，未演示真人操作':c&&!c.hold?['无明确接触','接触或准备','核心用途可见'][c.action]+'　'+safe(c.proof):''
 const scores=c?'<h4>交付六图 · '+(c.hold?'暂缓评分':safe(c.total)+' / 100')+'</h4>'+
  (c.hold?'':'<div class="marks21">'+c.points.map((v,i)=>'<span>'+marks[i]+'<strong>'+safe(v)+' / 5</strong></span>').join('')+'</div><p>营销第四格 · '+usage+'</p>')+'<p>'+safe(c.why)+'</p>':''
 return '<details class="strategy11 art21"><summary>四案首图 · '+safe(final)+'</summary><p>以初选原稿为对照，按 144 与 216 像素两次换序评审。模型评分仅供设计复盘。</p><div class="grid21">'+blocks+'</div><p>阶段优选 · '+safe(title[a?.winner])+'　'+safe(a?.reason)+'</p>'+(repair?'<p>静物利益复试 · '+(repair.used?'采用':'未采用')+'　'+safe(repair.copy)+'　'+safe(repair.reason)+'</p>':'')+scores+'</details>'
}
function wholePanel(j){
 const review=j.commerce
 const seal=j.release20?'<details class="strategy11 whole20"><summary>逐图终审 · '+j.items.filter(v=>v.final20?.state==='相符').length+' / 6 相符</summary><p>以下为交付文件。先前选片记录保留作对照。</p>'+j.items.map((it,i)=>'<section><b>图 '+(i+1)+'　'+safe(it.final20?.state)+'</b><span>'+safe(it.final20?.replaced?'经复排或回退':'')+'</span><small>'+safe(it.final20?.reason)+'</small></section>').join('')+(j.release20.title?'<p>首图品名与购买理由 · '+(j.release20.title.used?'采用':'保留前稿')+'　'+safe(j.release20.title.why)+'</p>':'')+(j.release20.noun?'<p>原利益句补品名 · '+(j.release20.noun.used?'采用':'保留前稿')+'　'+safe(j.release20.noun.why)+'</p>':'')+(j.release20.core?'<p>核心用途复试 · '+(j.release20.core.use?'采用':'保留前稿')+'　'+safe(j.release20.core.reason)+'</p>':'')+j.release20.notes.map(s=>'<p>'+safe(s)+'</p>').join('')+'</details>':''
 const drafts=placementDrafts(j),placed=[...drafts,...currentFrames(j)].filter(d=>d.adopted)
 if(!review)return placePanel(j,drafts)+evidencePanel(j,placed)+photoPanel(j,placed)+purchasePanel(j,placed)+artPanel(j,placed)+seal
 if(!review.incumbent)return (j.editorial26?evidencePanel(j,placed):'')+seal+'<details class="strategy11"><summary>整套商业复核</summary><p>'+safe(review.reason)+'</p></details>'
 const names={room:'生活首图',answer:'选购问答',label:'原标与动作',day:'原底生活首图'}
 const values=[review.incumbent,...review.variants]
 const chosen=review.chosen.join('-')||'base'
 const final=review.chosen.map(m=>names[m])
 if(review.day?.use)final.unshift(names.day)
 if(review.setting?.use)final.unshift('环境分层首图')
 const shelf=review.shelf
 if(shelf?.chosen==='control'||shelf?.chosen==='sweep'||review.shelfSkip){
  for(const title of [names.day,names.room,'环境分层首图']){
   const at=final.indexOf(title)
   if(at>=0)final.splice(at,1)
  }
  if(shelf?.chosen==='sweep')final.unshift('环境柔光首图')
 }
 if(review.photo?.use){
  final.splice(0,final.length,'实景首图',...review.chosen.filter(m=>m!=='room').map(m=>names[m]))
 }
 const scale=review.calibration
 if(scale?.restored?.length||scale?.winner==='counter'){
  final.splice(0,final.length,...scale.accepted.map(i=>['首图','操作','细节','场景','选购','白底'][i-(shots(j.cfg)[0]?.white?1:0)]||('图 '+(i+1))))
 }
 const verdict=scale?'<div class="cross20"><b>双向盲评 · 最终结果</b><p>'+safe(scale.reason)+'</p>'+
  (scale.counter?'<p><a target="_blank" rel="noopener" href="'+file(j,'set-counter.png')+'">生活台面合成</a> · '+(scale.winner==='counter'?'采用':'未采用')+'　'+safe(scale.counter.reason)+'</p>':'')+
  (scale.counterError?'<p>台面候选未完成 · '+safe(scale.counterError)+'</p>':'')+
  (scale.summary||[]).map(r=>'<p><strong>'+(r.key==='other'?'保留原首图的组合':r.key==='counter'?'生活台面合成':'阶段优胜套图')+'</strong>　两轮总分变化 '+safe(r.delta.join(' / '))+'　列表名次提升 '+safe(r.rank.join(' / '))+'　'+safe(r.problem||'符合要求')+'</p>').join('')+
  '<small>最终替换图位　'+safe(scale.accepted?.map(i=>i+1).join('、')||'无')+'　两轮采用不同尺寸并反转顺序。前面的结论为阶段选片。</small></div>':''
 const photo=review.photo?'<p><a href="'+file(j,'set-photo.png')+'" target="_blank" rel="noopener">实景首图复验</a> · '+(review.photo.use?'采用':'保留前稿')+'　'+safe(review.photo.reason)+'</p>':''
 const options={control:'原首图',current:'阶段候选',sweep:'环境柔光'}
 const end=shelf?'<p><b>列表终验</b> · '+safe(shelf.reason)+'</p><img style="display:block;max-width:100%;height:auto" alt="160 像素首图对照" src="'+file(j,'set-thumbs.png')+'">'+shelf.rows.map(v=>'<section'+(shelf.chosen===v.key?' class="kept"':'')+'><b>'+safe(options[v.key])+'</b><strong>'+safe(v.score.join(' / '))+'</strong><span>第 '+safe(v.rank)+' 名</span><small>'+safe(v.why)+'</small></section>').join(''):safe(review.shelfSkip||'')
 const follow=[review.day,review.setting].map(repeat=>repeat?'<p><a href="'+file(j,repeat.file)+'" target="_blank" rel="noopener">'+(repeat===review.day?'原底首图复评':'环境分层首图复评')+'</a> · '+(repeat.use?'进入终验':safe(repeat.block))+'<br>同场原套 '+safe(repeat.prior.join(' / '))+' → 候选 '+safe(repeat.score.join(' / '))+'<br>'+safe(repeat.why)+'</p>':'').join('')
 const view=values.map(r=>{
  const accepted=r.key===chosen,label=r.modes.map(m=>names[m]).join(' + ')||'改版前'
  const tip=r.block||r.why
  return '<section'+(accepted?' class="kept"':'')+'><b>'+safe(label)+'</b><strong>'+safe(r.score.join(' / '))+'</strong><span>'+safe(accepted?'采用':r.block?'未采用':'对照')+'</span><small>'+safe(tip)+'</small></section>'
 }).join('')
 const actions=review.options.map(o=>'<p><a href="'+file(j,o.file)+'" target="_blank" rel="noopener">'+safe(names[o.mode])+'</a>　'+safe(review.inspection?.[o.mode]?.reason||'未验证')+'</p>').join('')
 return seal+'<details class="strategy11 whole19"><summary>整套商业复核 · '+(!final.length?'保留原套':'采用 '+final.join('、'))+'</summary><p>吸引 / 理解 / 信任 / 决策　每项 5 分 · 首轮</p>'+view+follow+end+photo+verdict+'<p>仅在整套净提升、各项不降、商品与互动证据通过时换图。视觉评分不代表实际销量。</p>'+actions+'<small>'+(review.matched?'已匹配基准原图 '+safe(review.matched)+' · ':'')+'V5.12 商业表现 · V5.17 真人互动 · V5.18 商品保真与自动复核</small></details>'
}
