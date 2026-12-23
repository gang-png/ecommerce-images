// Review prompts compare a plan to observed facts. They never score actual conversions.
export const marketBrief=`白底商品及所有商业六图增加顶层 item 对象，格式 {"category":"主商品短名","unit":"画面能确认的件数及易混道具","anchors":"排列方向、标识、关键结构与数量","uncertain":false,"check":"最容易画错或需核实的一点"}。各文本项用中文，限70字。明确的用户商品名和销售资料优先。没有品名时先判断两种可能用途，不能从白色圆筒猜饮水用途、从夹具猜医疗用途、从支架猜适配物。多解时用中性可见名，uncertain 为 true，check 说明缺什么依据，不演示猜测的功能。区分外壳与设备、支架与容器、单件与套组、背面与正面。商标、配件、开孔、件数、拉头数和相对位置要一致，不补画看不清的刻字。
五格从缩略图、理解、信任到选购逐步推进。主标题和备选都要能认出具体售卖品类，主标题突出一项可见差异，备选换购买动机，副句用于两者，写具体用处或选款依据。二者不得只是近义换词。功能品备选优先写用途或选款条件，不要只把结构词换成色名。套装标题写明套组属性。禁止把商品名写成无法辨认的型号。中文主标题和备选各不超过8字，副句不超过14字。首张营销图不加短标。白色物体用明暗对比，深色物体保留细部。面向第一眼阅读，突出主体轮廓。
每个卖点都要有画面证据。使用演示必须有独立的接触点或状态变化，不连拍两张相似手势。最后一张营销图务必解决尚未回答的下单顾虑，例如实际件数、摆放位置、覆盖范围、适用边界或易混配件。不能只夸配色、标志或复述首图。核对最后一格，若仅仅重新数了一遍部件、描述形状或颜色，换成有依据的使用限制或选款方法。无依据的容量、效果、适配型号与材质一律不写。仅凭外形不能保证开合方式、承重、耐热和内部结构。以本段商业约束为准。`
const trim=v=>typeof v==='string'?v.trim().replace(/\s+/g,' ').slice(0,140):''
export function cleanItem(v){
 if(!v||typeof v!=='object'||!trim(v.category))return
 return {category:trim(v.category),unit:trim(v.unit),anchors:trim(v.anchors),check:trim(v.check),uncertain:v.uncertain!==false}
}
export function reviewPoints(b){
 const a=b.rows.filter(r=>r.head||r.question),first=a[0],last=a.at(-1)
 const result=[]
 if(b.item){
  const v=b.item
  result.push(['保真',v.uncertain?'品类待核 · '+v.category:v.category,[v.unit,v.anchors,v.check].filter(Boolean).join(' · ')])
 }
 else result.push(['保真','尚无商品核对资料','对照原图与销售资料核对品类、件数和关键结构'])
 if(!first)return result
 const h=first.head||'',s=first.sub||''
 const same=h===b.sales?.alternate
 result.push(['点击',h||'无字图，检查主体轮廓',same?'备选与原标题相同，建议换购买角度':h.length>8&&/[一-龥]/.test(h)?'缩小后检查标题长度':b.sales?.need||'缩小看品类和主要差异'])
 result.push(['理解',s||first.question||'画面能说明用途吗',first.proof||first.scene])
 const detail=a.find((r,i)=>i>0&&r.proof&&r.tag)||a[2]||first
 result.push(['信任',detail.question||'核对原片与展示细节',detail.proof||detail.scene])
 const repetition=last!==first&&(last.question&&last.question===first.question||last.head&&last.head===first.head)
 const filler=/点缀|配色|色调|好搭|亮色|层次感|一抹|更好看/.test((last.head||'')+(last.sub||''))
 result.push(['决策',last.question||'最后还缺什么选购依据',repetition?'末格与首格重复，改成选款依据':filler?'末格偏重外观，请确认已解答实际顾虑':last.proof||last.scene])
 return result
}
export function itemPrompt(b){
 return b?.item?'商品核对信息（不上图）。'+JSON.stringify(b.item)+'。只以原片与已提供资料为准。商品数量、拉头总数、扣件和图案位置不可增减。道具不得暗示随附，不把展示设备当主件。'+(b.item.uncertain?'品类或功能待核，只展示可见外观。':''):''
}
