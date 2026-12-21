export const platforms = '淘宝天猫 拼多多 抖音电商 京东 1688 亚马逊 Temu TikTok_Shop 独立站 Shopee 阿里国际站 速卖通 SHEIN OZON 美客多 Coupang Wayfair Lazada eBay 其他平台'.split(' ').map(x=>x.replace('_',' '))
export const languages = ['简体中文','繁體中文','英文','日文','韩文','西班牙文','俄语','泰语','马来语','无新增文字']
export const ratios = ['1:1','3:4','4:3','2:3','9:16','16:9']
export const styles = ['智能匹配','清新自然','极简棚拍','温暖家居','轻奢质感','科技未来','活力撞色','复古胶片','中式雅致']
export const groups = {
 main: [
 ['营销主图','完整轮廓与一项最重要的可证实好处。商品优先，少字，缩略图易读。','PictureInPicture2'],
 ['核心卖点','用一个真实结构或操作解释一项买家好处。不要编造实测。','Zap'],
 ['细节特写','放大有依据的局部，写清哪些部位应在画外，不能又画成全景。','ScanSearch'],
 ['使用场景','在适合人群的真实使用环境中表现动作与用途。不能把道具当标配。','Sun'],
 ['规格选购','只标明确认过的规格与单位。缺尺寸时改为本款可见的选购要点。','Ruler'],
 ['纯白底图','原商品正面或有照片的另一角度，外圈留白。','Square'],
 ['对比图','有同条件证据才能对比。不足则展示同款已有资料可证明的差异。','Columns2'],
 ['售后保障','只用用户明确提供的有效售后条款，没有时改为使用须知并标明。','ShieldCheck']
 ],
 detail:[
 ['首屏主视觉','主商品、一个核心用途，建立全套气质。','Image'],
 ['核心卖点','一项可证明的关键好处配近景。','Zap'],
 ['使用场景','具体地点和使用者动作，不夸大效果。','Sun'],
 ['结构细节','写清特写边界，主体区域外留标题区。','ScanSearch'],
 ['规格参数','只采用已有数据和正确单位，缺少依据则用选购要点替代。','Ruler'],
 ['使用建议','说明书明确的步骤和注意事项。','ListChecks'],
 ['多角度','只采用原图已展示的视角。','Box'],
 ['材质工艺','用证实过的材质、实拍可见纹理或连接处。','Layers'],
 ['效果对比','仅可用有依据的同条件对比。','Columns2'],
 ['配件清单','分清标配、选配与道具。','Package'],
 ['系列展示','仅展示用户确认的款式。','LayoutGrid'],
 ['商品成分','只用明确成分表，保留原始印刷内容。','List'],
 ['品牌故事','只用所给品牌信息。','BookOpen'],
 ['售后保障','只用当次有效政策。','ShieldCheck']
 ]}
export const checks=['外观一致性检查','文案与数据核对','发现问题自动返工一次']
export const naturalOrder=mode=>groups[mode].map((_,i)=>i)
const sceneFive=[
 ['点击图','完整轮廓占主画面，主体与背景形成对比。只讲一个可核对的好处，缩小仍看得懂。',0],
 ['场景图','用一个具体人物、地点与操作交代用途。展示正在使用的动作，人物不遮挡关键部位，不冒充真实评价。',3],
 ['细节图','放大解释动作的一处结构，完整商品和人物全身留在画外。只表现原图可辨的构件与位置，不能虚构工艺或参数。',2],
 ['信任图','核对首图主张。只用同条件、同口径的真实对照或本款可验证资料。缺依据时展示原图可核对的部件分布或操作过程，禁造实测、认证、竞品劣势与前后效果。',1],
 ['促单图','只答一个下单前的问题。仅采纳本款明确有效的优惠或服务，交代条件和时限。无充分资料就用已知规格、款式识别或标配说明。用原图支持的另一视角，四边留白，避开场景图和前面用过的全景。',4]
]
export const usesSceneFive=c=>c.mode==='main'&&c.smart&&c.sequence==='xiaoxiao'
export const usesSeven=c=>c.mode==='main'&&c.smart&&c.sequence==='pixpix'
export const noCopy=(c,s)=>!!(s.white||s.silent||c.language==='无新增文字')
// 仅提示同一部件的明确相反陈述。不会凭关键字修改原资料或发起返工。
export function copyConflicts(c,items=[]){
 if(c.mode!=='main')return []
 const seen=new Map(),conflicts=new Set()
 for(const text of [c.name,c.brief,...items.map(x=>x.copy)]){
  const source=(text||'').replace(/[ \t]/g,'')
  for(const hit of source.matchAll(/(内胆|里衬|内里|外层|外壳|衣身|挂绳|帽子|袖口|腰带|肩带|整件)(?:为|是|支持)?(不可|不能|禁止|可|可以|能)(拆卸|拆洗|水洗|机洗|手洗)/g)){
   const [,part,word,act]=hit,key=part+'的'+act+'说明'
   const positive=!/^(不|禁)/.test(word)
   if(seen.has(key)&&seen.get(key)!==positive)conflicts.add(key+'前后冲突')
   seen.set(key,positive)
  }
 }
 return [...conflicts]
}
// 图序用于生成和保存，分组编号只用于切换到自定义时继承数量。
const seven=[
 ['白底全貌',5,'按实拍的销售单位完整陈列。选最能辨认款式的角度，居中，四边留白。'],
 ['日常场景',3,'自然光中景。让目标人群在典型环境中使用商品，完整看清主体，背景降低对比。'],
 ['操作场景',3,'换一个合适的使用情境和机位。近拍手与商品的接触点，动作说明另一种需求。'],
 ['材质细节',2,'侧光近拍可见肌理和边界，轮廓留有层次。看不清成分就只讲外观，不推断产地。'],
 ['功能演示',1,'把一个可见结构和它的用途放在同一画面。道具让出关键部位，不暗示标配和容量。'],
 ['使用方法',1,'从本款资料选一个操作。确有连续依据可在本张内分两步，否则聚焦单个动作，避开第 3 张。'],
 ['选购说明',4,'从选款、适配、结构分布或有洗标的洗护中选一项。缺资料就用另一实拍角度确认款式。']
]
const direction=[
 '完整轮廓配干净背景。先给购买理由，商品名退到次级。',
 '让实物直接解释好处。展示内里就讲内里，讲开合就拍手与开合处。',
 '让关键局部占主要画面。以侧光表现材质，排除无关结构，不凭空增添纹理。',
 '优先让动作独立说明用途，未指定文案时不加字。前景清晰、背景低对比，避免手遮住关键部位。',
 '换实拍支持的新角度或选款局部，四边留白。不能重复前面同一张全景只换标题。',
 '只保留实物原标，不添加文字、贴纸、投影或道具。',
 '同尺度、同光线、同角度，只变一项。没有对照依据就讲同款两个可见部位。',
 '保留条件和范围。若资料缺失，选可验证的使用要点。'
]
// 这些仅是有条件的取景建议，不能作为商品事实。
function categoryCue(c,s){
 const item=c.name||c.brief.slice(0,60)
 if(/手套/.test(item)){
   if(s.group===3)return s.variant===1?'可拍冬季外出握持物件。':'可换到门口的取放动作，保留拇指朝向与腕部连接。'
   if(s.group===2)return '若有袖口实拍，按可见开口方向展示内外层交界。'
   if(s.group===1)return s.title==='使用方法'?'若有挂绳照片可演示挂起，保持长短与接法。':'可展示手指活动，核对左右手和拇指位置。'
   if(s.group===4)return '核对成双关系与腕口，不增画搭扣。'
 }
 if(/马甲|背心|夹克|外套|棉服|羽绒服/.test(item)){
   if(s.group===0&&/口袋|收纳/.test(c.name+c.brief))return '若袋位清楚，优先讲分开放，正面保留左右袋位。'
   if(s.group===3)return s.variant===1?'行走中景给头顶、下摆留空，视线自然。核对左右袋位。门襟扣合时两襟重叠，打开时才露出两侧扣件。':'若有口袋，取物时让手握住露出的一端、另一端仍在袋内。核对袋口、手指和道具的遮挡关系。'
   if(s.group===2)return usesSeven(c)?'有内里参考时聚焦衣襟内外材质交界，避免暗示可拆。':'可聚焦单侧袋口或门襟，领口与下摆留在画外。'
   if(s.group===1&&s.title==='使用方法')return '有清晰开合依据时演示对齐与扣合，保持同一部位、同一侧和机位。两格的胸袋、腰线和下袋须等高，只改变手和门襟。取近景时可让无关部位留在画外。开合前后能看出门襟重叠变化，别扣错到袋口。'
   if(s.group===1&&usesSeven(c))return '若存在不同类型口袋，优先展示袋位分工，核对左右两侧，引线落在对应的袋口。只讲口袋时可近拍胸至下摆，让领标自然留在画外。'
   if(s.group===1&&!usesSceneFive(c))return '有敞襟参考时只翻开一侧露内里。不得由绒面推断材质或可拆性。'
   if(s.group===4)return '有背面实拍时优先以背面确认版型，无背面就改用可见领口或袖口。'+(usesSeven(c)?'若不同参考的领标字形冲突，以清晰原片核对，可用同人同尺度正背上身对照，避免重绘原标。':'')
 }
 return ''
}
export function shotDesign(c,s){
 if(c.mode!=='main')return {label:'',body:s.purpose}
 const silent=noCopy(c,s)
 const cue=categoryCue(c,s)
 const guide=s.white?direction[5]:usesSeven(c)?'':s.group===0&&silent?'完整轮廓配干净背景，构图突出主要用途。':direction[s.group]
 const label=s.white?'纯白无字':silent?'无新增文字':s.group===3?'场景优先无字':s.group===2?'局部短标':s.group===4?'选款要点':s.title==='使用方法'?'动作短句':s.group===0?'利益标题':'单一主题'
 return {label,body:s.purpose+guide+cue}
}
export function shotNotes(c,s){
 const {label,body}=shotDesign(c,s)
 return (label?'【'+label+'】':'')+body
}
export function sceneOverview(c){
 if(usesSeven(c))return 'PixPix 七图。白底全貌和两张场景不加字，后四张分别说明材质、功能、用法和选购。'+(c.language==='无新增文字'?'整套只靠实物和动作表达。':'')
 if(!usesSceneFive(c))return ''
 return '小晓五图。全套围绕同一个有依据的好处。首图完整展示，第二张借使用动作说明用途，第三张只看局部，第四张回到实物核验主张，第五张解决选款或交易疑问。每张改变景别、动作或展示部位，避开同一全景只换标题。'
}
export function defaultState(mode='main'){
 return {mode,platform:platforms[0],language:languages[0],ratio:mode==='main'?'1:1':'2:3',style:styles[0],name:'',brief:'',smart:true,sequence:'standard',order:naturalOrder(mode),counts:groups[mode].map((_,i)=>i<(mode==='main'?5:6)?1:0),checks:[true,true,true]}
}
export function shots(cfg){
 const whiteFirst=cfg.platform==='亚马逊'||/首图.*白底|白底.*首图/.test(cfg.name+' '+cfg.brief)
 if(usesSeven(cfg))return seven.map(([title,group,purpose],i)=>({
   title,purpose,group,white:i===0,silent:i<3,
   variant:seven.slice(0,i+1).filter(s=>s[1]===group).length,count:seven.filter(s=>s[1]===group).length
 }))
 if(usesSceneFive(cfg)){
  return sceneFive.map(([title,purpose,group],i)=>{
   if(i===0&&whiteFirst)return {title:'纯白底图',purpose:groups.main[5][1],group:5,white:true,variant:1,count:1}
   if(cfg.language==='无新增文字'&&i===4)purpose='只用实物可见的款式、选项或随货内容帮助判断。用原图支持的另一视角，四边留白，不画优惠、保障、徽章或说明文字。'
   if(whiteFirst&&i===1)purpose='先用动作表达本款的一项核心好处。'+purpose
   if(whiteFirst&&i===3)purpose=purpose.replace('首图主张','场景图表达的好处')
   return {title,purpose,group,white:false,variant:1,count:1}
  })
 }
 let flow=groups[cfg.mode].map(([title,purpose],i)=>({title,purpose,i}))
 let nums=cfg.counts
 if(cfg.smart){
   const n=cfg.mode==='main'?5:6
   nums=flow.map(({i})=>+(i<n))
   if(cfg.mode==='main'){
     let order=[0,1,2,3,4]
     const item=cfg.name+' '+cfg.brief
     if(/服装|连衣裙|衬衫|家居|沙发|灯具|衣裤|沙发垫|提包|背包|外套|家具/.test(item)) order=[0,3,2,1,4]
     if(/五金|扳手|螺丝|配件|工具|支架/.test(item)) order=[0,2,1,3,4]
     if(whiteFirst){order[0]=5;nums[5]=1;nums[0]=0}
     flow=order.map(i=>flow[i])
   }
 }else flow=(cfg.order||naturalOrder(cfg.mode)).map(i=>flow[i])
 return flow.flatMap(({title,purpose,i})=>Array.from({length:nums[i]},(_,j)=>({
    title:title+(nums[i]>1?' '+(j+1):''),purpose,white:title==='纯白底图',variant:j+1,count:nums[i],group:i
 })))
}
export function validate(c){
 if(!c||!['main','detail'].includes(c.mode)||![['platform',platforms],['language',languages],['ratio',ratios],['style',styles]].every(([k,list])=>list.includes(c[k]))) throw Error('请检查平台、语言、风格与画幅。')
 if(typeof c.name!=='string'||c.name.length>80||typeof c.brief!=='string'||c.brief.length>2500||typeof c.smart!=='boolean')throw Error('商品名或卖点格式不正确。')
 if(!c.order)c={...c,order:naturalOrder(c.mode)}
 if(c.sequence===undefined)c={...c,sequence:'standard'}
 if(c.sequence!=='standard'&&!usesSceneFive(c)&&!usesSeven(c))throw Error('请检查套图结构。')
 if(!Array.isArray(c.order)||c.order.length!==groups[c.mode].length||!naturalOrder(c.mode).every(i=>c.order.includes(i)))throw Error('图位排序无效。')
 if(!Array.isArray(c.counts)||c.counts.length!==groups[c.mode].length||c.counts.some(v=>!Number.isInteger(v)||v<0||v>20)||!Array.isArray(c.checks)||c.checks.length!==3||c.checks.some(v=>typeof v!=='boolean'))throw Error('请检查图片数量和质检项。')
 const plan=shots(c)
 if(plan.length<1||plan.length>20)throw Error('单次任务请选择 1 至 20 张。')
 return Object.fromEntries(Object.keys(defaultState(c.mode)).map(k=>[k,c[k]]))
}
// 单图检查与整套的图位顺序分开。白底和无字模式先于文字排版。
export function mainLayout(c,plan){
 if(c.mode!=='main'||!plan.length)return ''
 if(plan.every(s=>s.white))return '纯白图仅通过商品本身、轮廓和留白形成重点。保留实物原标，不添加文字、价格、图标或道具。'
 if(plan.every(s=>noCopy(c,s)))return '每张用一个视觉焦点表达一个好处，只依靠实物、光线和有依据的动作。场景服从商品，白底图只留商品。保留实物原标，不加任何文字、价签、引线、认证或徽章。'
 const scope=plan.some(s=>noCopy(c,s))?'白底图只留原商品和原标，指定无字场景不叠字。其余图':''
 return scope+'按松野猫主图优化原则，每张只留一个记忆点。主标题讲具体好处，副句只补依据，删去同义标签。主粗辅常规，字号约 2:1。场景用动作解释用途。浅底看形、深底衬浅色局部，点缀色取自商品或品牌，不要每张套同色胶囊。未确认的价格和背书不写，需标价时将金额和条件放在次要位置，不遮商品。'
}
export function summary(c) {
 const plan=shots(c)
 return ['$ecom-five 根据我提供的同款图片，制作'+c.platform+'的'+plan.length+'张独立'+(c.mode==='main'?'商品图':'详情页分屏')+'。','商品 '+(c.name||'依据实拍识别')+'。画幅 '+c.ratio+'，语言 '+c.language+'，风格 '+c.style+'。',sceneOverview(c),mainLayout(c,plan),c.brief, ...plan.map((x,i)=>(i+1)+'. '+x.title+'　'+shotNotes(c,x)), '统一视觉风格，每张提供不同信息。禁止编造数字、功效、认证、配件和折扣。',c.mode==='main'?'逐图对读部件位置、数量、材质、可拆性与洗护条件，遇到冲突只保留实拍能确认的部分。':'',checks.filter((_,i)=>c.checks[i]).join('，')].filter(Boolean).join('\n')
}
