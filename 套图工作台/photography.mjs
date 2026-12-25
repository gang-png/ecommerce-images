// Different camera distances, one room and one direction of light.
export function lens(board,role){
 const v=board?.campaign?.visual
 if(v?.photo!==23)return ''
 const setting=JSON.stringify({地点与光线:v.moment,避开:v.avoid})
 const light='按真实照片搭景，保留原片固有色和相机俯仰。近处只留少量自然出框的生活线索，主体与接触面同一焦平面，背景有能辨认用途的使用痕迹。窗框投影只在背景，亮暗方向跟随实物，脚下短暗影紧贴底面再扩散。避免均匀棚光、悬浮、素材拼贴和满屏米色。'
 if(role==='plate')return light+setting
 if(role==='cover')return light+'第一秒先看清是什么，再看见使用后带来的便利。让承托面延续进纵深，使用相关物件给出真实尺度。留白来自墙面暗部或窗光，不能有广告白条，主体轮廓与背景分明。'+setting
 if(role==='macro')return '只拍一处操作近景，取景明显近于首图和使用中景。以原片实际结构为中心，保护标识和开孔；画出动作方向和接触材质，避免重复整件正面照。'+setting
 if(role==='use'||role==='retry'){
  const shoot=role==='retry'?'换到低遮挡一侧，镜头退半步，重点改正上一轮的接触、遮挡或结果缺失。':'在动作进行到结果刚出现时按下快门。'
  return light+shoot+'同一幅照片内必须看清人、手与实物的接触点、正在起作用的部位和实际结果。承载类要有实际负载且手直接扶住主体；收纳类清楚看见内容物；随身类正在携行并可见承重；取物类有物品沿真实出口出来。不能把手碰道具算在商品上，不能只移动空架。无法在保持结构的前提下拍出结果时，优先保持实物。禁止原片对照小窗与分栏。'+JSON.stringify({场合:v.moment,接触:v.touch,结果:v.result,保护:v.avoid})
 }
 return ''
}
