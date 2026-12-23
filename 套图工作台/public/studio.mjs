import {decode,inspect,preset,render,side} from './layers.mjs'
import {examples,material} from './recipes.mjs'

const fields=[
 ['x','位置 X',-1800,3054],['y','位置 Y',-1800,3054],['z','放大',.1,5,.01],
 ['shadow','投影',0,100],['fade','柔化底图',0,100],
 ['tx','文字 X',56,1198],['ty','基线 Y',60,1200],['size','主字号',36,150],['small','副字号',32,80],
 ['ex','遮罩 X',0,1000],['ey','遮罩 Y',0,1000],['ew','遮罩宽',5,1200],['eh','遮罩高',5,1200],['alpha','不透明度',1,100]
]
const sliders=(from,to)=>fields.slice(from,to).map(([key,label,min,max,step=1])=>
 '<label>'+label+'<input data-key="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"><output></output></label>').join('')
const input=(id,label)=>'<label>'+label+'<input type="file" id="'+id+'" accept="image/png,image/webp,image/jpeg"></label>'
const styleKeys=['accent','tx','ty','size','small','align','ink','paper','fade','shadow']
const key='studio.layout.style.v56'
function saveAs(url,name){
 const a=document.createElement('a');a.href=url;a.download=name;a.click()
}

export function openStudio({sources,silent=false,white=false,modal,btn,standalone=false,copy={},back,wear=false,lock,resume}){
 const $=id=>document.getElementById(id)
 const samples=standalone?examples.map(([id,title],i)=>'<option value="e'+i+'">'+id+' · '+title+'</option>').join(''):''
 const options=sources.map((_,i)=>'<option value="'+i+'">商品原图 '+(i+1)+'</option>').join('')
 modal('保真合成 · V5.7',`<div id="edit56">
 <section><canvas id="lc" width="1254" height="1254" aria-label="合成预览"></canvas>
 <p id="ltip" role="status"></p><small>拖动商品调位置 · 开启标注后点选部件 · 1254 × 1254 PNG</small></section>
 <div id="settings56">
 <label>商品 / 示例<select id="lsrc">${options+samples}</select></label>
 ${lock?input('base57','无字成片') : ''}
 <label>构图<select id="mode56"><option value="hero">全貌排版</option><option value="scene">场景与投影</option><option value="detail">局部放大</option><option value="white">白底居中</option></select></label>
 <div id="plates"><label>内置空景<select id="stock56"><option value="">默认</option><option value="plain">纯色</option><option value="bg13">床头柜</option><option value="bg36">午餐桌</option><option value="bg72">早餐桌</option><option value="bg86">洗手台</option></select></label>${input('lbg','场景底图')}<label>纯色底<input type="color" data-key="paper"></label></div>
 ${sliders(0,3)}
 <div id="effects56">${sliders(3,5)}
 <details><summary>局部示意层</summary>${input('lfront','示意素材')}
 <label>遮罩<select data-key="effect"><option value="none">关闭</option><option value="ellipse">椭圆</option><option value="rect">矩形</option><option value="bowl">碗形</option></select></label>${sliders(9)}</details></div>
 <div id="type56"><textarea id="lh" data-key="title" rows="2" maxlength="80" placeholder="主标题 · 最多两行"></textarea>
 <input data-key="sub" maxlength="80" placeholder="补充说明"><input data-key="tag" maxlength="80" placeholder="短标（选填）">
 <label>文字<select data-key="align"><option value="center">居中</option><option value="left">左对齐</option><option value="right">右对齐</option></select><input type="color" data-key="ink"></label>
 <label>暖色短线<input data-key="accent" type="checkbox"></label><label>点选标注<input data-key="pin" type="checkbox"></label>
 <details><summary>文字位置与字号</summary>${sliders(5,9)}</details>
 <button id="store56" class="quiet">保存样式</button><button id="apply56" class="quiet">套用样式</button></div>
 <p><small>样式仅保存颜色、投影和文字布局。换原图会清空文案与素材。使用透明原图，导出前核对原标与遮罩。</small></p>
 </div></div>`, (back?'<button class="ghost" id="back56">返回六图策划</button>':'')+'<button id="reset56" class="ghost">恢复构图</button>'+(lock?'<button class="copy" id="lock57" disabled>锁定此格并返回</button>':'')+btn('layersSave','Download','导出 PNG','primary'),true)
 const root=$('edit56'),canvas=$('lc'),tip=$('ltip'),save=$('modal').querySelector('[data-act=layersSave]')
 const src=$('lsrc'),mode=$('mode56'),keys=[...root.querySelectorAll('[data-key]')]
 let state,product,layers={},ticket=0,drag
 const keep=$('lock57')
 if(keep)keep.onclick=()=>{
  const files=['lbg','lfront','base57'].map(k=>[k,$(k).files[0]]).filter(([,f])=>f)
  lock(canvas.toDataURL(),silent?{}:{head:state.title,sub:state.sub,tag:state.tag},
   {state:{...state},source:src.value,stock:$('stock56').value,files})
 }
 if(back)$('back56').onclick=back
 mode.disabled=white
 save.onclick=e=>{e.stopPropagation();saveAs(canvas.toDataURL(),'保真合成-'+(src.value.startsWith('e')?examples[+src.value.slice(1)][0]:'原图'+(+src.value+1))+'-'+state.mode+'.png')}
 function sync(){
  for(const el of keys){
   const val=state[el.dataset.key]
   if(el.type==='checkbox')el.checked=val
   else el.value=val
   if(el.type==='range')el.nextElementSibling.value=(+val.toFixed(2)).toString()
  }
  const plain=state.mode==='white'
  mode.value=state.mode
  $('type56').hidden=silent||plain
  $('plates').hidden=$('effects56').hidden=plain
  canvas.style.cursor=state.pin&&!silent&&!plain?'crosshair':'grab'
 }
 function paint(){
  if(!product)return
  save.disabled=true;if(keep)keep.disabled=true
  try{
   const warnings=render(canvas,product,state,{...layers,silent})
   tip.textContent=[lock&&$('base57').files.length?'自选无字成片':src.selectedOptions[0].textContent,...warnings].join(' · ')
   save.disabled=false;if(keep)keep.disabled=state.mode==='white'||(!silent&&!state.title.trim())
  }catch(e){tip.textContent=e.message}
 }
 async function load(){
  const n=++ticket;product=null;drag=null;canvas.width=side
  save.disabled=true;if(keep)keep.disabled=true;tip.textContent='正在读取原图…'
  const sample=src.value.startsWith('e')?examples[+src.value.slice(1)]:null
  const productURL=sample?'/v54/refs/'+sample[0]+'.webp':sources[+src.value]
  const urls=[]
  function asset(id,fallback){
   const f=$(id).files[0]
   if(!f)return fallback&&material(fallback)
   const url=URL.createObjectURL(f);urls.push(url);return url
  }
  const stock=$('stock56').value
  const bg=asset('lbg',stock==='plain'?'':stock||sample?.[2]),fg=asset('lfront',sample?.[3].juice?'juice':'')
  try{
   const custom=lock&&$('base57').files.length
   const [im,background,foreground]=await Promise.all([custom?asset('base57'):productURL,bg,fg].map(s=>s?decode(s):null))
   if(n!==ticket||!root.isConnected)return
   if(custom&&im.width!==im.height)throw Error('无字成片请用方图')
   product=inspect(im);layers={background,foreground}
   if(!state){
    const item=sample?.[3]
    const modeName=white?'white':item?.mode||(sample?.[2]&&!item?.stone?'scene':item?.z>1.8?'detail':'hero')
    state={...preset(product,modeName),tag:'',...(wear?{accent:true,ink:'#251a14',align:'left',tx:100,ty:180,size:104,small:50}:{}),...(sample?{shadow:0,...item}:{title:copy.head||'',sub:copy.sub||'',tag:copy.tag||''})}
   }
   if(custom&&state.mode==='photo'){
    Object.assign(state,{mode:'hero',x:627,y:627,z:1.254,ax:500,ay:500})
   }
   state.stone=!!sample?.[3].stone&&!stock&&!$('lbg').files.length
   if($('lfront').files.length){
    state.juice=false
    if(state.effect==='none')state.effect='ellipse'
   }
   sync();paint()
  }catch(e){if(n===ticket){product=null;tip.textContent='图片读取失败，请重选素材。'+e.message}}
  finally{urls.forEach(u=>URL.revokeObjectURL(u))}
 }
 function reset(){
  product=state=null;drag=null
  if(lock)$('base57').value=''
  $('stock56').value=$('lbg').value=$('lfront').value=''
  return load()
 }
 src.onchange=$('reset56').onclick=reset
 if(lock)$('base57').onchange=()=>{
  if(!state)state={...preset({l:0,r:1000,t:0,b:1000}),title:copy.head||'',sub:copy.sub||'',tag:copy.tag||''}
  if(!$('base57').files.length)return reset()
  state={...state,mode:'photo',effect:'none',pin:false}
  load()
 }
 $('stock56').onchange=()=>{$('lbg').value='';load()}
 $('lbg').onchange=$('lfront').onchange=load
 mode.onchange=()=>{
  if(!product)return
  const fit=preset(product,mode.value)
  state={...fit,...Object.fromEntries([...styleKeys,'title','sub','tag'].map(k=>[k,state[k]])),shadow:fit.shadow}
  sync();paint()
 }
 for(const el of keys)el.oninput=()=>{
  if(!state)return
  state[el.dataset.key]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value
  if(el.type==='range')el.nextElementSibling.value=el.value
  paint()
 }
 $('store56').onclick=()=>{
  if(!state)return
  localStorage.setItem(key,JSON.stringify(Object.fromEntries(styleKeys.map(k=>[k,state[k]]))))
  tip.textContent='样式已存到此浏览器，未保存商品信息。'
 }
 $('apply56').onclick=()=>{
  if(!state)return
  const style=JSON.parse(localStorage.getItem(key)||'null')
  if(!style){tip.textContent='请先保存样式';return}
  for(const k of styleKeys)if(typeof state[k]===typeof style[k])state[k]=style[k]
  sync();paint()
 }
 function point(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)*side/r.width,(e.clientY-r.top)*side/r.height]
 }
 canvas.onpointerdown=e=>{
  if(!state)return
  const [x,y]=point(e)
  if(state.pin&&!silent&&state.mode!=='white'){
   state.px=state.ax+(x-state.x)/state.z;state.py=state.ay+(y-state.y)/state.z
   paint();return
  }
  canvas.setPointerCapture(e.pointerId);drag=[x-state.x,y-state.y]
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  const [x,y]=point(e)
  state.x=Math.round(x-drag[0]);state.y=Math.round(y-drag[1]);sync();paint()
 }
 canvas.onlostpointercapture=()=>{drag=null}
 if(lock&&resume){
  state={...resume.state,title:copy.head||'',sub:copy.sub||'',tag:copy.tag||''}
  src.value=resume.source;$('stock56').value=resume.stock
  for(const [id,f] of resume.files){
   const dt=new DataTransfer();dt.items.add(f);$(id).files=dt.files
  }
  return load()
 }
 return reset()
}