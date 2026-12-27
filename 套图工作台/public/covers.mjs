import {decode} from './layers.mjs'
import {theme} from './selling.mjs'

// A and B share an identical image layer. Only discard outer all-white margin.
export function photoBounds(data,w,h){
 let l=w,r=-1,t=h,b=-1,visible=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),low=Math.min(data[i],data[i+1],data[i+2])
  if(data[i+3]!==255)throw Error('有透明区域，请用完整不透明的白底照片。')
  if(low===255)continue
  if(x<2||x>=w-2||y<2||y>=h-2)throw Error('外圈不是纯白，请换白底实拍或使用原合成工具。')
  if(low<245)visible++
  if(l>x)l=x
  if(r<x)r=x
  if(t>y)t=y
  if(b<y)b=y
 }
 if(visible<w*h*.003||r-l<32||b-t<32)throw Error('未能确认主体范围，请检查原片。')
 return {x:l,y:t,w:r-l+1,h:b-t+1}
}
export function coverRows(b,c){
 if(c.ratio!=='1:1'||!['简体中文','繁體中文'].includes(c.language))throw Error('标题对照仅用于中文商业方图，不改白底或禁字位。')
 const index=c.platform==='亚马逊'||c.whiteFirst||/首图.*白底|白底.*首图/.test((c.name||'')+' '+(c.brief||''))?1:0
 const r=b.rows[index],alt=b.sales?.alternate?.trim()
 if(!r?.head?.trim()||!alt||r.head.trim()===alt)throw Error('需要两个不同的营销标题。请先策划或修改标题。')
 if(Math.max(alt.length,r.head.length)>12||(r.sub||'').length>18||(r.tag||'').length>6)throw Error('请先精简标题（12字内）、副句（18字内）或短标（6字内）。')
 return {heads:[r.head.trim(),alt],sub:r.sub||'',tag:r.tag||'',index}
}
// Prefer a punctuation or a whole word boundary within the shared text area.
export function parts(text,max){
 if(text.length<=max)return [text]
 const mid=text.length/2
 const words=Array.from(new Intl.Segmenter('zh',{granularity:'word'}).segment(text),v=>v.index)
 // Keep compound names together when the platform dictionary splits them.
 const protectedCuts=new Set()
 for(const m of text.matchAll(/卷口|车载|桶口|杯口|提手|纸口|盘边|锅柄|夹臂|夹头|垃圾桶|双肩包|手提包|收纳包|收纳盒|平底锅|洗衣篮|洗衣|推车架|手机壳|岩纹|旅行包|拉杆|煎锅|浮雕|手柄|支架|置物架|钥匙|纸巾|漱口杯|纸屑|前袋|网袋|车里|夹头|两侧|提手|夹口|车架|立式|迷你|圆筒|厨房|茶壶|倒挂|双柄|游戏|套组|随身|挂带/g)){
  for(let j=1;j<m[0].length;j++)protectedCuts.add(m.index+j)
 }
 const candidates=[]
 for(let i=text.length-max;i<=max;i++){
  const left=text.slice(0,i),right=text.slice(i)
  if(/^[，。、！]/.test(right))continue
  const score=Math.abs(i-mid)+(protectedCuts.has(i)?12:0)+(words.includes(i)?0:2)+(/^的/.test(right)?5:0)-(/[，。、！]$/.test(left)?5:0)
  candidates.push({i,score})
 }
 const cut=candidates.sort((a,b)=>a.score-b.score)[0]?.i||Math.ceil(mid)
 return [text.slice(0,cut),text.slice(cut)]
}
export async function renderCovers(src,b,cfg){
 const {heads,sub,tag,index}=coverRows(b,cfg)
 const im=await decode(src),w=im.naturalWidth,h=im.naturalHeight
 if(w*h>24000000||Math.min(w,h)<300)throw Error('请选短边至少300像素、总像素不超过2400万的商品图。')
 const layer=document.createElement('canvas')
 layer.width=w;layer.height=h
 const ctx=layer.getContext('2d')
 ctx.drawImage(im,0,0)
 const bounds=photoBounds(ctx.getImageData(0,0,w,h).data,w,h)
 layer.width=layer.height=1254
 const {ink,paper,accent,type}=theme(b.sales)
 const sans='"Microsoft YaHei",sans-serif'
 const title=type==='宋体'?'"SimSun","Songti SC",serif':sans
 const longest=Math.max(...heads.map(h=>h.length))
 const tall=bounds.w/bounds.h<.84&&longest<=8&&sub.length<=14
 const right=tall?512:0,areaW=1254-right,areaH=tall?1254:875
 const z=Math.min((areaW-88)/bounds.w,(areaH-88)/bounds.h,2.5)
 const width=Math.round(z*bounds.w),height=Math.round(z*bounds.h)
 const placement={x:right+Math.round((areaW-width)/2),y:Math.round((areaH-height)/2),width,height}
 ctx.fillStyle='white';ctx.fillRect(0,0,1254,1254)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(im,bounds.x,bounds.y,bounds.w,bounds.h,placement.x,placement.y,width,height)
 ctx.fillStyle=paper
 if(tall)ctx.fillRect(0,0,right,1254)
 else ctx.fillRect(0,areaH,1254,1254-areaH)
 function line(s,x,y,px,max,font=sans,weight='normal'){
  if(!s)return
  ctx.textBaseline='middle';ctx.fillStyle=ink
  ctx.font=weight+' '+px+'px '+font
  ctx.fillText(s,x,y,max)
 }
 const lines=heads.map(h=>parts(h,tall?(h.length>=7?5:4):12))
 const px=Math.min(tall?110:111,Math.floor((tall?375:1042)/Math.max(...lines.flat().map(s=>s.length))))
 ctx.fillStyle=accent
 if(tall){
  ctx.fillRect(105,286,92,12)
  parts(sub,7).forEach((s,j)=>line(s,104,666+j*68,53,374))
  line(tag,104,1010,42,374,sans,'bold')
 }else{
  ctx.fillRect(105,1085,85,10)
  line(sub,217,1090,56,tag?625:929)
  line(tag,879,1090,42,271,sans,'bold')
 }
 const images=lines.map(words=>{
  ctx.save()
  if(tall)ctx.clearRect(90,324,400,286)
  else ctx.clearRect(90,892,1080,179)
  ctx.fillStyle=paper
  if(tall)ctx.fillRect(90,324,400,286)
  else ctx.fillRect(90,892,1080,179)
  words.forEach((s,j)=>line(s,103,tall?(words.length===1?470:403+j*128):983,px,tall?376:1044,title,'bold'))
  ctx.restore()
  return layer.toDataURL()
 })
 return {images,meta:{heads,sub,tag,index,px,bounds,placement,tall,needsReview:b.item?.uncertain!==false||z>1.6}}
}
