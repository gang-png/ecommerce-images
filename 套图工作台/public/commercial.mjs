export const commercial=c=>c.mode==='main'&&c.smart&&c.sequence==='commercial'
const roles=[
 ['引流主图',0,'完整展示商品，弱化道具，保持原片透光程度与轮廓，背景铺满四边，缩略图能辨认品类'],
 ['操作展示',1,'近景表现真实接触点或穿戴方式'],
 ['结构细节',2,'微距放大可见结构，引线只指向准确部位'],
 ['利益验证',1,'用另一个局部或状态解释买家能看到的好处'],
 ['场景收尾',1,'换景别和动作，回答下单前的一个疑问'],
 ['白底全貌',5,'原貌居中、纯白无字、只保留实物原标']
]
export function six(c,first){
 const ordered=first?[roles[5],...roles.slice(0,5)]:roles
 return ordered.map(([title,group,purpose],i)=>{
  const white=group===5,silent=white||c.language==='无新增文字'
  const row=c.board?.rows[i]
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
 return {style,rows}
}
export const art='先从使用者需求提炼一个可见好处，用原图结构或真实动作支撑。统一底色、强调色、光向、字体和留白，文字离边至少 8%，背景延伸至边缘。中文主标题优先 4 到 7 字，首图优先说清品类，动作放副句，长句拆层。镜头之间至少改变动作、景别、焦点、构图中的两项。禁止补画未知结构，核对原标、孔位、接触点和比例。'
export function pitch(c,plan){
 return '只策划，不调用工具。仅输出一个合法 JSON 对象，格式 {"style":"整套配色、字形、背景、光向和留白","rows":[{"scene":"买家疑问、实物依据、构图和动作","head":"利益标题","sub":"依据","tag":"短标"}]}。rows 严格六项，按下列图序。style 最多 260 字，scene 最多 200 字，其余各 80 字。白底或无字位的 head/sub/tag 全为空串，其他位标题必填，副句和短标可空。上图文字用指定语言，内部说明用中文。不得编造功能、价格、参数或认证。'+art+JSON.stringify({商品:c.name,资料:c.brief,平台:c.platform,语言:c.language,风格:c.style,图序:plan.map(s=>[s.title,s.purpose,s.silent?'无字':'图文'])})
}
