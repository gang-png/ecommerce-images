export const commercial=c=>c.mode==='main'&&c.smart&&c.sequence==='commercial'
const standard=[
 ['引流主图',0,'完整展示商品，弱化道具，保持原片透光程度与轮廓，背景铺满四边，缩略图能辨认品类'],
 ['操作展示',1,'近景表现真实接触点或穿戴方式'],
 ['结构细节',2,'微距放大可见结构，引线只指向准确部位'],
 ['利益验证',1,'用另一个局部或状态解释买家能看到的好处'],
 ['场景收尾',1,'换景别和动作，回答下单前的一个疑问'],
 ['白底全貌',5,'原貌居中、纯白无字、只保留实物原标']
]
const apparel=[
 ['上身主图',0,'模特穿本款，正面或微侧，完整头顶和衣摆，露出最重要的一处结构。中景看清品类。'],
 ['穿着细节',2,'第二购买理由。只拍原片可见的内里、领口或袖口，不补纤维、成分或性能。'],
 ['分区结构',2,'以原图局部解释口袋分区或剪裁，排除人物手部，不补另一侧结构。'],
 ['日常动作',3,'沿用首图同一人、内搭、光向和环境，展示一个与用途相符的动作，避免遮住关键部位。'],
 ['开合细节',1,'使用与前面不同的局部，区分袋口和门襟。只表现确实可见的开合件或包边。'],
 standard[5]
]
export const wearGuide='服饰上身六图。首张有模特的主图与动作图是同一人同一套衣服，头顶留白或明确取颈下。其他图去掉人物干扰。核对左右袋位、扣数与领标。衣襟敞开时不可把口袋拉链当门襟拉链。动作图体现日常穿用价值，与分区图不同，避免无意义的手部摆拍。短标题直接说品类或利益，副句只补可见依据，默认不加短标。标题下用一小段暖色短线统一，深底换浅字。'
export function copyNotes(rows){
 const warnings=[]
 let tags=0
 rows.forEach(({head='',sub='',tag=''},i)=>{
  const parts=[head,sub,tag].join('')
  if(!/[一-龥]/.test(parts))return
  if(tag.trim())tags++
  if(/实拍感|展示|看清|画面|覆盖衣身|拉开前襟查看|镜头|开合直观|沿横向/.test(parts))warnings.push('第'+(i+1)+'格有拍摄说明，建议改成买家用语')
  if(head.length>8||sub.length>12)warnings.push('第'+(i+1)+'格文字偏长，缩小后检查')
 })
 if(tags>2)warnings.push('短标过多，优先删去重复标签')
 return warnings
}
export function six(c,first){
 const roles=c.board?.wear?apparel:standard
 const ordered=first?[roles[5],...roles.slice(0,5)]:roles
 return ordered.map(([title,group,purpose],i)=>{
  const white=group===5,silent=white||c.language==='无新增文字'
  const row=c.board?.rows?.[i]
  if(row&&!white)purpose+='。镜头与依据：'+row.scene+(silent?'':'。仅可上图的文字（主标题／解释／短标）：'+JSON.stringify([row.head,row.sub,row.tag].filter(Boolean)))
  return {title,group,purpose,white,silent,variant:1,count:1}
 })
}
export function cleanBoard(c,board,plan){
 const str=(s,n)=>{if(typeof s!=='string'||s.length>n)throw Error('六图策划字段格式或长度有误，请重新填写。');return s.trim()}
 if(!Array.isArray(board?.rows)||board.rows.length!==6)throw Error('请提供六个图位。')
 const style=str(board.style,260)
 if(!style)throw Error('请填写整套视觉方案。')
 const rows=plan.map((s,i)=>{
  if(s.white)return {scene:'仅展示商品原貌',head:'',sub:'',tag:''}
  const row=board.rows[i],scene=str(row?.scene,200)
  const [head,sub,tag]=['head','sub','tag'].map(k=>s.silent?'':str(row[k]??'',80))
  if(!scene||(!s.silent&&!head))throw Error('请补全第 '+(i+1)+' 张的镜头和必要标题。')
  return {scene,head,sub,tag}
 })
 return {style,rows,...(board.wear===true?{wear:true}:{})}
}
export const art='先从使用者需求提炼一个可见好处，用原图结构或真实动作支撑。统一底色、强调色、光向、字体和留白，文字离边至少 8%，背景延伸至边缘。中文主标题优先 4 到 7 字，首图优先说清品类，动作放副句，长句拆层。镜头之间至少改变动作、景别、焦点、构图中的两项。禁止补画未知结构，核对原标、孔位、接触点和比例。'
export const automaticBrief='全自动制作。遵守平台、语言和用户限制，用户要求静物时不使用人物，要求无字时不要给文案。另加顶层字段 cleanWhite 和 boxes。仅原图1为纯白背景、完整居中、单件无道具无营销字的商品实拍时 cleanWhite=true，否则为 false。boxes 是按实际图序的六元素数组，人物、白底、非成衣和无法确认的格填 null。服饰三个静物细节格请精确定位原图1各自的不同可见证据，填紧贴证据边界的 [左,上,右,下]，原图左上[0,0]，右下[1000,1000]。用实拍截图即可证明文案，不描述新视角、虚构动作。细节尽量避开领标，不臆测被遮挡处。指定中文时全套标题4到6字，副句不超过10字，不用短标、逗号或拍摄术语。避免把摆拍动作写成文案，细节裁切图不写全件总数。以下仅用于服饰。上身主图要有明确使用环境、自然亲和的表情和手势，头顶留出呼吸空间，文字距离边缘至少8%，构图时预留约10%余量。动作图须有人物与环境的真实互动，展示穿着便利，不再演示上张讲过的收纳。副句使用口语化买家表达，不写部件排列说明，例如用“随身小物分开放”，不写“翻盖袋间设拉链袋”。'
export function pitch(c,plan,wear=false){
 const wearable=six({...c,board:{wear:true}},plan[0].white)
 const rules='请依据图片识别商品，即使商品名留空也要判断。可上身的成衣返回 wear 为 true，其余返回 false。成衣采用服饰图序，其他商品采用通用图序。用户明确要求静物或不出现人物时用通用图序。'+wearGuide+' 所有品类都将摄影说明留在 scene，不把实拍感、镜头、覆盖范围写成广告。不要推断保暖等级和未实测的功效。'
 return '只策划，不调用工具。仅输出一个合法 JSON 对象，格式 {"wear":false,"style":"整套配色、字形、背景、光向和留白","rows":[{"scene":"买家疑问、实物依据、构图和动作","head":"利益标题","sub":"依据","tag":"短标"}]}。rows 严格六项，按下列图序。style 最多 260 字，scene 最多 200 字，其余各 80 字。白底或无字位的 head/sub/tag 全为空串，其他位标题必填，副句和短标可空。上图文字用指定语言，内部说明用中文。不得编造功能、价格、参数或认证。'+(wear?'用户已明确选择服饰分镜，必须使用服饰图序并返回 wear=true。':'')+rules+art+JSON.stringify({商品:c.name,资料:c.brief,平台:c.platform,语言:c.language,风格:c.style,服饰图序:wearable.map(s=>[s.title,s.purpose,s.silent?'无字':'图文']),通用图序:plan.map(s=>[s.title,s.purpose,s.silent?'无字':'图文'])})
}
