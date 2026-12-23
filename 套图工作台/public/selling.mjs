// Product facts, buyer hypotheses and display copy have distinct destinations.
export const sellingBrief=`商业策划。围绕一个具体购买时刻组织五张营销图。先想两个不同购买动机，根据这款实拍最能证明哪一个做取舍。按用户明确的品牌、平台、语言与资料优先，只有照片时买家需求仅为假设，不冒充调研。存在评价时提取原话背后的顾虑，不编造评价。只返回选中方向和一个首图备选标题，备选不能出现在场景和其他字段中。
顶层增加 sales 对象，格式 {"buyer":"谁在何时选购，按使用任务而非虚构年龄","need":"当时希望解决什么麻烦","doubt":"下单前一个具体犹豫","reason":"本款能给的好处及看得见的理由","alternate":"第一张营销图的另一条标题","paper":"#F7F4EB","ink":"#162F29","accent":"#B3411C","type":"黑体"}。前四项各限40字，内部中文。配色为格式示例。根据原片和商品气质自选三种六位色值，底色与标题强对比，强调色少量点睛；type 选黑体或宋体。style 仅补充色彩用法、材质、光向、场景连续性、字重和留白，不与色板冲突。
每个有内容的营销格增加 question 买家会问的一句话、proof 本款用哪个可见事实回答，各限32字，内部中文。scene 只写可拍的画面。先明确让人记住什么，再安排取景，不将字段名和解释性分析印在图上。原图可见和资料证实才算依据。没有实证不宣称阻隔效果，筛孔只展示相对位置，不保证过滤程度。图中动作、配件、材质、角度也必须有据。禁止虚构体验、价格、认证、时效、量化效果和赠品。
按实际图序，白底不动。第一张营销图让人一眼认品类和最有吸引力的差异，副句写它与当下需要的关系。alternate 用指定语言，仅改变主标题角度，和原副句、构图兼容，能独立认品类，不重复同义词。无字模式不写备选。其后分别用细节化解顾虑、让关键设计可见、在具体动作中看见好处、消除最后一个选款疑问，服从给定图位角色。功能品用接触和状态解释，服饰把剪裁译成穿搭和动作，审美品讲环境搭配。禁止用“看细节、质感升级、轻松拿捏、好物、出门啦”、画面说明或部件清单顶替利益。短句有起伏，句式和主张不重复。标题引起兴趣、副句给具体依据或用法，短标可省，只在指认困难的部件上用，整组最多两处。中文标题及备选优先4至8字，副句不超14字，短标2至5字。缩小后仍能读懂第一层。
每格依次改变景别、视觉重心、动作、焦点中至少两项。沿用同一影调、主光、标题字形和色板，不统一成同一张模板。主体轮廓与文案留白分开，细节位要拍到文案所指的完整关系。输出前检查五个问题有无重复、证据能否支持、标题与副句是否互补，不合适直接改好再返回。`
const text=(v,n=64)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):''
const hex=(v,f)=>typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v)?v.toUpperCase():f
function light(s){
 const c=s.slice(1).match(/../g).map(h=>parseInt(h,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return c[0]*.2126+c[1]*.7152+c[2]*.0722
}
export function contrast(a,b){
 const x=light(a),y=light(b)
 return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
export function theme(v={}){
 const paper=hex(v.paper,'#F6F2EB'),dark=light(paper)<.18
 let ink=hex(v.ink,'#24211E'),accent=hex(v.accent,'#AD5E33')
 if(contrast(ink,paper)<4.5)ink=dark?'#FFFFFF':'#000000'
 if(contrast(accent,paper)<3)accent=contrast(dark?'#FFCA81':'#98411D',paper)>=3?(dark?'#FFCA81':'#98411D'):ink
 return {paper,ink,accent,type:v.type==='宋体'?'宋体':'黑体'}
}
export function cleanSales(v,plan){
 if(!v||typeof v!=='object'||Array.isArray(v))return
 const out=Object.fromEntries(['buyer','need','doubt','reason'].map(k=>[k,text(v[k])]))
 if(!Object.values(out).some(Boolean))return
 return {...out,...theme(v),alternate:plan.some(s=>!s.silent&&!s.white)?text(v.alternate,80):''}
}
export const insights=r=>({...text(r.question)&&{question:text(r.question)},...text(r.proof)&&{proof:text(r.proof)}})
export const framing=[
 '整体主视觉，主体偏右，左侧集中排标题，缩略图先见主件与品类',
 '近景观察，关键接触或穿戴处占主要面积，文字左下内收，整组放在画面的横向15%至85%、纵向60%至84%之间',
 '微距特写，保留相邻参照物，沿结构方向构图，右上留出明亮区域给短标题，短标指向结构',
 '真实使用情境，状态或动作形成对角线，给视线方向留空间，标题置于左上净区，参考左上起点(15%,15%)，距边留足12%',
 '换焦点和取景距离，主体在上，底部留白回应选购问题'
]
export function direction(board,i,plan){
 if(!board?.sales||!plan[i]||plan[i].white)return ''
 const rank=plan.slice(0,i).filter(s=>!s.white).length
 const r=board.rows[i],v=board.sales
 const layout=plan[i].silent?'不设计文字区，画面铺满。':framing[rank]+'。以主体可见和实际留白为先。主标题粗'+v.type+'，解释句常规黑体约标题一半，短标更小，仅标部件。文字不要压在产品或繁杂纹理上。'
 return '本格商业设计说明，以下均不上图，按当前色板和字形执行，优先于旧风格描述。'+JSON.stringify({购买情境:v.buyer,需求:v.need,...(rank===0?{首图购买理由:v.reason}:{}),本格疑问:r.question,证据:r.proof,配色:theme(v)})+'。'+layout
}
const norm=s=>text(s,100).toLowerCase().replace(/[\s\p{P}]/gu,'')
export function salesNotes(rows){
 const warnings=[],seen=new Map()
 rows.forEach((r,i)=>{
  for(const [k,name] of [['head','标题'],['question','买家疑问'],['proof','实物依据']]){
   const t=norm(r[k]);if(!t)continue
   const id=k+t
   if(seen.has(id))warnings.push('第'+seen.get(id)+'、'+(i+1)+'格'+name+'重复，换一个选购问题')
   else seen.set(id,i+1)
  }
  const h=norm(r.head),sub=norm(r.sub)
  if(h&&sub&&(h===sub||sub.startsWith(h)&&sub.length<=h.length+2))warnings.push('第'+(i+1)+'格副句重复标题，可补用法或依据')
  if(/品质之选|质感升级|匠心品质|轻松拿捏|必买好物|高级感拉满|闭眼入/.test(r.head+r.sub))warnings.push('第'+(i+1)+'格卖点空泛，换成具体动作或差异')
  if(/第一名|全网最低|百分百|100%|销量冠军|永久|限时赠|买一送一/.test([r.head,r.sub,r.tag].join('')))warnings.push('第'+(i+1)+'格需核对承诺或活动依据')
 })
 return warnings
}
export function salesRecord(board){
 const v=board?.sales
 if(!v)return ''
 const rows=board.rows.flatMap((r,i)=>r.question||r.proof?['- '+(i+1)+'　'+(r.question||'')+'　'+(r.proof||'')]:[])
 const c=board.campaign
 const choices=c?['## 商品分析与三案初稿','已知　'+c.facts,'待核　'+c.unknown,...c.concepts.map((idea,i)=>{
  const v=c.reviews?.[i]
  return (c.winner===i?'选用 · ':'')+idea.route+'　'+idea.plan[0].slice(0,2).join('　')+'　'+idea.motive+
   (v?'　'+(v.score<0?'风险排除':v.metrics.join(' / '))+'　'+(v.risk||v.reason):'')
 }),'点击、理解、信任、决策来自首图和策划评估，非店铺数据。编辑后的实际内容见逐格记录。']:[]
 return [...choices,'## 选购需求与设计依据','按现有资料推断，未验证转化。',v.buyer,v.need,v.doubt,v.reason,'底色、标题、强调色　'+[v.paper,v.ink,v.accent,v.type].join(' / '),v.alternate?'首图备选（未上图）　'+v.alternate:'',...rows,...salesNotes(board.rows)].filter(Boolean).join('\n\n')
}
