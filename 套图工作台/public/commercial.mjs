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
export const neutralGuide='原片和资料无法确定目标人群。主图使用整件正面或原片同向的实物搭配，动作图仅用手部与可见部件互动，不出现模特或指定性别、年龄，不用衣架推断尺码。'
export const apparelDirection='服饰以原片可证实的主件、正背方向和露出的部位为界。搭配件不当作标配。只有背面就拍背面，白底同向，不补正面图案或未露出的领标。把袖标所在侧、图案方向、扣距、拉链止点与尾端织带作为同款核查项，动作图也不得挪动标识，遮挡过多须说明待核。上装、裤装、连体衣分别考虑领袖与衣长、腰头裤脚与走动、上下连贯与活动。无开合件改讲另一处可见包边。沿用参考人物可见年龄段和穿搭，不凭款式推断适用年龄、性别或辅助功能。婴幼儿场景仅用日常完整着装、安全看护环境和符合发育阶段的自然动作。依据场合为首图与动作图设计有联系的两瞬间，人物、地点、动作用衣服的用途串起来。避免套用推咖啡店玻璃门、在街上散步或棚拍。连体衣看伸手与腰部连接，童装看校内活动，裤装看跨步和鞋面，背印看转身，长款看上下台阶的摆幅，针织看伸手取放，衬衫看挽袖或坐下的状态。动作要能让人从画面判断标题是否成立。每张先想一个买家疑问，主标题点明选择理由，副句给新的穿搭或生活情境，细节图用实物证明。不要在相邻两张重复同一个长度或宽松结论。只写单张能看到的状态，不保证所有姿势都不露腰、不遮手、不过肘。不要将纽扣外观推断为磁吸、后开或便于护理。不要用模特身高推算商品尺寸。标题安全区按画面宽高各预留一成，避开脸与五金。'
export const wearGuide=apparelDirection+'服饰上身六图。首张有模特的主图与动作图是同一人同一套衣服，头顶留白或明确取颈下。其他图去掉人物干扰。核对左右袋位、扣数与领标。衣襟敞开时不可把口袋拉链当门襟拉链。动作图体现日常穿用价值，与分区图不同，避免无意义的手部摆拍。短标题直接说品类或利益，副句只补可见依据，默认不加短标。标题下用一小段暖色短线统一，深底换浅字。'
export function copyNotes(rows){
 const warnings=[]
 let tags=0
 rows.forEach(({head='',sub='',tag=''},i)=>{
  const parts=[head,sub,tag].join('')
  if(!/[一-龥]/.test(parts))return
  if(tag.trim())tags++
  if(/实拍感|展示|看清|画面|覆盖衣身|拉开前襟查看|镜头|开合直观|沿横向/.test(parts))warnings.push('第'+(i+1)+'格有拍摄说明，建议改成买家用语')
  if(/不露腰|不遮手|不过肘|磁吸|后开背|防水|抗菌|绝不/.test(parts))warnings.push('第'+(i+1)+'格请核对适用条件或改为可见状态')
  if(head.length>8||sub.length>12)warnings.push('第'+(i+1)+'格文字偏长，缩小后检查')
 })
 if(tags>2)warnings.push('短标过多，优先删去重复标签')
 return warnings
}
export function six(c,first){
 const roles=c.board?.neutral&&c.board?.wear?apparel.map((row,i)=>i===0?['实物主图',0,'原片同向完整展示衣身，保留领口、衣摆、门襟与原标，搭配件不混入。']:i===3?['手部动作',3,'在真实收纳或出门场景只拍手与衣物的接触。服饰不穿在人身上。']:row):c.board?.wear?apparel:standard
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
 return {style,rows,...(board.wear===true?{wear:true,...(board.neutral===true?{neutral:true}:{})}:{})}
}
export const art='先从使用者需求提炼一个可见好处，用原图结构或真实动作支撑。统一底色、强调色、光向、字体和留白，文字离边至少 8%，背景延伸至边缘。中文主标题优先 4 到 7 字，首图优先说清品类，动作放副句，长句拆层。镜头之间至少改变动作、景别、焦点、构图中的两项。禁止补画未知结构，核对原标、孔位、接触点和比例。'
export const automaticBrief='全自动制作。顶层另返回布尔值 neutral。能看到原图穿着者或用户资料明确指定人群时为 false。只有衣物平铺、衣架或无头人台，且资料未明确人群，返回 wear=true 和 neutral=true，服饰第一格改为实物主图，第四格改为手部动作。此规则优先于所有模特要求，'+neutralGuide+'其余商品为 false。顶层另返回 face，若原图1有可见人脸，按 boxes 同一坐标系给出包住五官至下巴的单个[左,上,右,下]，无则 null。静物框不得含人脸。遵守平台、语言和用户限制，用户要求静物时不使用人物，要求无字时不要给文案。另加顶层字段 cleanWhite 和 boxes。仅原图1为纯白背景、完整居中、单件无道具无营销字的商品实拍时 cleanWhite=true，否则为 false。boxes 是按实际图序的六元素数组，人物、白底、非成衣和无法确认的格填 null。服饰三个静物细节格请精确定位原图1各自的不同可见证据，填紧贴证据边界的 [左,上,右,下]，原图左上[0,0]，右下[1000,1000]。用实拍截图即可证明文案，不描述新视角、虚构动作。细节尽量避开领标，不臆测被遮挡处。指定中文时全套标题4到6字，副句不超过10字，不用短标、逗号或拍摄术语。避免把摆拍动作写成文案，细节裁切图不写全件总数。以下仅用于服饰。上身主图要有明确使用环境、自然亲和的表情和手势，头顶留出呼吸空间，文字距离边缘至少8%，构图时预留约10%余量。动作图须有人物与环境的真实互动，展示穿着便利，不再演示上张讲过的收纳。副句使用口语化买家表达，不重复标题或机械描述部件排列。每套节奏有变化，先认品类，再看实物，行动格可用一句生活口吻的邀请或时间短句，副句点明随动作能看到的衣物变化，最后回到选款依据。例：主句写当天要做的事，副句写衣摆或袖口的状态，按本款独立创作。人物必须和环境有真实接触，手、道具不遮关键部位。不把同色搭配说成成套出售。'
export function pitch(c,plan,wear=false){
 const wearable=six({...c,board:{wear:true}},plan[0].white)
 const rules='请依据图片识别商品，即使商品名留空也要判断。可上身的成衣返回 wear 为 true，其余返回 false。成衣采用服饰图序，其他商品采用通用图序。用户明确要求静物或不出现人物时用通用图序。'+wearGuide+' 所有品类都将摄影说明留在 scene，不把实拍感、镜头、覆盖范围写成广告。不要推断保暖等级和未实测的功效。'
 return '只策划，不调用工具。仅输出一个合法 JSON 对象，格式 {"wear":false,"style":"整套配色、字形、背景、光向和留白","rows":[{"scene":"买家疑问、实物依据、构图和动作","head":"利益标题","sub":"依据","tag":"短标"}]}。rows 严格六项，按下列图序。style 最多 260 字，scene 最多 200 字，其余各 80 字。白底或无字位的 head/sub/tag 全为空串，其他位标题必填，副句和短标可空。上图文字用指定语言，内部说明用中文。不得编造功能、价格、参数或认证。'+(wear?'用户已明确选择服饰分镜，必须使用服饰图序并返回 wear=true。':'')+rules+art+JSON.stringify({商品:c.name,资料:c.brief,平台:c.platform,语言:c.language,风格:c.style,服饰图序:wearable.map(s=>[s.title,s.purpose,s.silent?'无字':'图文']),通用图序:plan.map(s=>[s.title,s.purpose,s.silent?'无字':'图文'])})
}
