// Different camera distances, one room and one direction of light.
import {lens28} from './brief28.mjs'
import {briefLens27} from './brief27.mjs'
import {lens26} from './editorial.mjs'
export function lens(board,role,route){
 const v=board?.campaign?.visual
 if(v?.photo!==23)return ''
 if(v.editorial===26&&role==='cover'&&route==='A'){
  // Retain the prior lifestyle direction as an independent alternative.
  // The original is still the only product reference for both photographs.
  return lens28(board,role,route)+briefLens27(board,role,route)+seriesLens(board,role)+'远处保留能辨认用途的生活细节，前景只用实物和一个相关道具。强调品名和一项此图能证明的利益。不能靠清洗便利、未展示动作或看不见的部位营销。'+(v.lock||'')
 }
 if(v.editorial===26)return lens28(board,role,route)+briefLens27(board,role,route)+lens26(board,role)
 if(v.series===25)return seriesLens(board,role)
 const setting=JSON.stringify({地点与光线:v.moment,避开:v.avoid})
 const light='按真实照片搭景，保留原片固有色和相机俯仰。近处只留少量自然出框的生活线索，主体与接触面同一焦平面，背景有能辨认用途的使用痕迹。窗框投影只在背景，亮暗方向跟随实物，脚下短暗影紧贴底面再扩散。避免均匀棚光、悬浮、素材拼贴和满屏米色。'
 if(role==='plate'&&v.place===24)return light+'只拍空场景。依照原片最低点与地面关系布置真实承托面。远处留有刚刚使用过的生活痕迹，用一处有关的配景和斜入的窗光交代时间和空间，忌无特征的棚拍渐变。场合资料仅供判断用途，严禁拍出本品和任何人物。'+JSON.stringify({环境:v.backup,方向:v.light})
 if(role==='plate')return light+setting
 if(role==='cover')return light+'第一秒先看清是什么，再看见使用后带来的便利。让承托面延续进纵深，使用相关物件给出真实尺度。留白来自墙面暗部或窗光，不能有广告白条，主体轮廓与背景分明。'+setting
 if(role==='macro')return '只拍一处操作近景，取景明显近于首图和使用中景。以原片实际结构为中心，保护标识和开孔；画出动作方向和接触材质，避免重复整件正面照。'+setting
 if(role==='use'||role==='retry'){
  const shoot=role==='retry'?'换到低遮挡一侧，镜头退半步，重点改正上一轮的接触、遮挡或结果缺失。':'在动作进行到结果刚出现时按下快门。'
  const alternate=role==='retry'&&v.place===24&&v.alternate
  return light+shoot+'同一幅照片内必须看清人、手与实物的接触点、正在起作用的部位和实际结果。承载类要有实际负载且手直接扶住主体；收纳类清楚看见内容物；随身类正在携行并可见承重；取物类有物品沿真实出口出来。不能把手碰道具算在商品上，不能只移动空架。无法在保持结构的前提下拍出结果时，优先保持实物。禁止原片对照小窗与分栏。'+JSON.stringify({场合:v.moment,接触:alternate||v.touch,结果:alternate?'以本次低遮挡动作的实际可见结果为准':v.result,保护:v.avoid})
 }
 return ''
}

export function seriesLens(board,role){
 const v=board.campaign.visual
 const light='单次真实商业摄影的观感。照着原片的视角、透视、色温和轮廓拍。天然侧窗光，明暗有方向，主体下缘有随接触位置变化的近深远浅阴影。保留原标轮廓和完整细小纹样，不补绘商标或合并部件。'
 const context=JSON.stringify({场合:v.moment,机位:v.angle,光向:v.light,保护:v.avoid})
 if(role==='plate')return light+'只做实景空底，保留有生活气息的空间纵深。明暗形成两层以上，远处少量真实物件说明场合。前景连贯的哑光承托面与原片透视一致。严禁本品、人物、手和字。'+JSON.stringify({承托:v.backup,材质:v.surface})
 if(role==='cover')return light+'采用清透饱满的生活杂志主视觉。中近景画面里人一眼认出商品和使用地点，相关物件建立尺寸参照，背景有冷暖纵深且不过度虚化。至少一处真实使用痕迹留在商品后方。靠近商品的表面纹理能看见，明暗对比把主角从背景分离。留出连贯的原生空间用于标题，标题是一句买家关心的好处，副句解释可见依据。禁止卡片、分栏、重复缩略图、大面积纯色棚底。'+context
 if(role==='macro')return light+'真实操作近景，画面里只表现一个关键部位和伸来的手。原标与五金正对视线，手指从边缘接触无字区，不要覆盖标识。局部和微距页构图要有差别。'+context
 if(!['use','retry'].includes(role))return ''
 const second=role==='retry'&&v.alternate
 return light+'一张完整连续的真人中景，抓拍动作已经产生用途结果的那一刻。人脸与手臂自然连贯，手指数量和弯曲正确，目光落在操作处。主体至少占画宽一半，保留原片朝向和结构。先让一只手指腹自然贴住商品本体无标的边缘，不能只碰放在产品内的道具。必须同时看见负载、抽出、挂稳、收纳到位等真实结果。无需第二只手时别多画，确实需要时一手稳住商品、另一手执行动作。不得用空物移动、指认、隔空伸手、握持未加载空架充当完成使用。画面不要插图、对照窗或旁置产品副本。'+(second?'换到不同接触处，镜头退半步，保持功能结果和原有结构。':'')+context+JSON.stringify({动作:second||v.touch,结果:second?'按本次动作呈现实际结果，不与首案叠加':v.result})
}
