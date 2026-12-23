import {decode,side} from './layers.mjs'

// Normalized coordinates refer only to the first source, never to a generated preview.
export function detailWindow(box,w,h){
 if(!Array.isArray(box)||box.length!==4||box.some(n=>!Number.isFinite(n)||n<0||n>1000))return
 const [l,t,r,b]=box.map((v,i)=>v*(i%2?h:w)/1000)
 const width=r-l,height=b-t
 if(width<50||height<50)return
 const rail=height>width*1.32
 const span=Math.ceil(Math.max(side/3.4,width/(rail ? .55 : .91),height/(rail ? .91 : .65)))
 if(span>Math.min(w,h)||span>Math.max(w,h)*.97)return
 const right=rail&&l<.39*span
 const x=Math.max(0,Math.min(w-span,Math.round((l+r)/2-span*(rail ? (right ? .31 : .69) : .5))))
 const y=Math.max(0,Math.min(h-span,Math.round((t+b)/2-span*(rail ? .5 : .65))))
 if(l<x||t<y||r>x+span||b>y+span|| (rail?(right?x+span-r:l-x)<.33*span:t-y<.24*span))return
 return {x,y,span,rail,right}
}
export function sideLines(text){
 if(!text)return []
 if(text.length<=8)return [text]
 const middle=Math.ceil(text.length/2)
 return [text.slice(0,middle),text.slice(middle)]
}
export function nearDuplicate(a,b){
 const overlap=k=>Math.max(0,Math.min(a[k]+a.span,b[k]+b.span)-Math.max(a[k],b[k]))
 return overlap('x')*overlap('y')>.7*Math.max(a.span,b.span)**2
}
// If a full window repeats an earlier view, pan within the remaining margins.
export function distinctWindow(box,w,h,used){
 const crop=detailWindow(box,w,h)
 if(!crop)return
 const distinct=c=>!used.some(p=>nearDuplicate(p,c))
 if(distinct(crop))return crop
 const {span,rail}=crop
 const axis=rail?'y':'x',len=rail?h:w
 const lo=box[rail?1:0]*len/1000,hi=box[rail?3:2]*len/1000
 const positions=[Math.ceil(hi-.94*span),Math.floor(lo-.06*span)]
 for(const pos of positions){
  const c={...crop,[axis]:Math.max(0,Math.min(len-span,pos))}
  if(c[axis]<=lo&&c[axis]+span>=hi&&distinct(c))return c
 }
}
function paint(image,crop,row,silent){
 const cv=document.createElement('canvas')
 cv.width=cv.height=side
 const c=cv.getContext('2d'),{x,y,span,rail,right}=crop
 c.fillStyle='#fff';c.fillRect(0,0,side,side)
 c.imageSmoothingQuality='high'
 c.drawImage(image,x,y,span,span,0,0,side,side)
 if(!silent){
  // Sample the actual type area, so a light lining is not buried under a black panel.
  const pixels=c.getImageData(right?side-430:100,100,330,240).data
  let light=0
  for(let n=0;n<pixels.length;n+=32)light+=pixels[n]+2*pixels[n+1]+pixels[n+2]
  const dark=light/(pixels.length/32*4)<108
  const rgb=dark?'28,26,25':'250,246,240'
  const grad=c.createLinearGradient(right?side:0,0,right?side-545:rail?545:0,rail?0:439)
  grad.addColorStop(0,'rgba('+rgb+',1)')
  grad.addColorStop(rail ? .7 : .66,'rgba('+rgb+',.96)')
  grad.addColorStop(1,'rgba('+rgb+',0)')
  c.fillStyle=grad;c.fillRect(0,0,side,side)
  c.textBaseline='top'
  const tx=right?side-101:101,ink=dark?'#fffaf0':'#231f1b'
  if(right)c.textAlign='right'
  function line(text,y,size,bold){
   c.fillStyle=ink;c.font=(bold?'bold ':'')+size+'px "Microsoft YaHei",sans-serif'
   c.fillText(text,tx,y)
  }
  const head=rail&&row.head.length>5?[row.head.slice(0,Math.ceil(row.head.length/2)),row.head.slice(Math.ceil(row.head.length/2))]:[row.head]
  let top=101
  const size=rail?Math.min(86,Math.floor(346/Math.max(...head.map(s=>s.length)))):96
  for(const s of head){line(s,top,size,true);top+=size+17}
  c.fillStyle=dark?'#ffb977':'#b4642c';c.fillRect(right?tx-100:tx,top,100,9)
  top+=35
  const parts=rail?sideLines(row.sub):[row.sub]
  for(const s of parts){line(s,top,rail?Math.min(45,Math.floor(332/s.length)):50,false);top+=62}
 }
 return cv.toDataURL()
}
export async function autoDetails(src,plan,board,boxes,cfg){
 const locked={},regions={},used=[]
 if(!board.wear||cfg.ratio!=='1:1'||!['简体中文','繁體中文','无新增文字'].includes(cfg.language)||!Array.isArray(boxes))return {locked,regions}
 const im=await decode(src)
 for(const [i,slot] of plan.entries()){
  if(!['穿着细节','分区结构','开合细节'].includes(slot.title))continue
  const row=board.rows[i]
  if(row.tag||row.head.length>8||row.sub.length>14||/[a-zA-Z]/.test(row.head+row.sub))continue
  const crop=distinctWindow(boxes[i],im.width,im.height,used)
  if(!crop)continue
  const png=paint(im,crop,row,slot.silent)
  if(png.length>9*1024*1024)continue
  locked[i]=png;regions[i]=crop;used.push(crop)
 }
 return {locked,regions}
}