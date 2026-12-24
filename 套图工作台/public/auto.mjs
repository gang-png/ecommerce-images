import {creativeSet} from './creative.mjs'
import {poster} from './poster.mjs'
import {paintEvidence,sourceWindow,flatCover} from './evidence.mjs'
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
// Reserve space below a visible chin. If the collar cannot fit, do not cut through a face.
export function avoidFace(crop,box,face,w,h){
 if(!crop||!Array.isArray(face)||face.length!==4||!face.every(n=>Number.isFinite(n)&&n>=0&&n<=1000))return crop
 const [l,t,r,b]=face.map((n,i)=>n*(i%2?h:w)/1000)
 const {x,y,span,rail}=crop
 if(l>=r||t>=b||l>=x+span||r<=x||t>=y+span||b<=y)return crop
 const top=Math.ceil(b+span*.018)
 if(top+span>h||top>box[1]*h/1000)return
 if(rail||top+.32*span<=box[1]*h/1000)return {...crop,y:top}
 if(top+.66*span>=box[3]*h/1000)return {...crop,y:top,bottom:true}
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
  const bottom=crop.bottom===true
  const pixels=c.getImageData(right?side-430:100,bottom?side-340:100,330,240).data
  let light=0
  for(let n=0;n<pixels.length;n+=32)light+=pixels[n]+2*pixels[n+1]+pixels[n+2]
  const dark=light/(pixels.length/32*4)<108
  const rgb=dark?'28,26,25':'250,246,240'
  const grad=c.createLinearGradient(right?side:0,bottom?side:0,right?side-545:rail?545:0,rail?0:bottom?side-439:439)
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
  const head=rail&&row.head.length>6?[row.head.slice(0,Math.ceil(row.head.length/2)),row.head.slice(Math.ceil(row.head.length/2))]:[row.head]
  let top=bottom?side-302:101
  const size=rail?Math.min(86,Math.floor(346/Math.max(...head.map(s=>s.length)))):96
  for(const s of head){line(s,top,size,true);top+=size+17}
  c.fillStyle=dark?'#ffb977':'#b4642c';c.fillRect(right?tx-100:tx,top,100,9)
  top+=35
  const parts=rail?sideLines(row.sub):[row.sub]
  for(const s of parts){line(s,top,rail?Math.min(45,Math.floor(332/s.length)):50,false);top+=62}
  if(row.tag)line(row.tag,top+22,39,true)
 }
 return cv.toDataURL()
}
export async function autoDetails(src,plan,board,boxes,cfg,face,flat=false){
 const locked={},regions={},used=[],targets=new Set()
 if(!board.wear&&board.campaign&&(flat||board.item?.uncertain||board.campaign.visual?.story===17))return creativeSet(src,board,plan,cfg)
 if(!board.wear||cfg.ratio!=='1:1'||!['简体中文','繁體中文','无新增文字'].includes(cfg.language)||!Array.isArray(boxes))return {locked,regions}
 const im=await decode(src)
 for(const [i,slot] of plan.entries()){
  if(flat&&board.neutral&&slot.title==='实物主图'&&!slot.silent){
   const row=board.rows[i]
   const png=board.sales&&row.head.length<=8&&row.sub.length<=14&&(!row.tag||row.tag.length<=5)?poster(im,{cover:true},row,board.sales,slot.title):flatCover(im,row)
   if(png&&png.length<=9*1024*1024){
    locked[i]=png
    regions[i]={x:0,y:0,width:im.width,height:im.height,cover:true}
   }
   continue
  }
  if(!['穿着细节','分区结构','开合细节'].includes(slot.title))continue
  const row=board.rows[i]
  if(row.head.length>8||row.sub.length>14||row.tag?.length>7||/[a-zA-Z]/.test([row.head,row.sub,row.tag].join(' ').replace(/[Vv](?=[领領型形])|[Tt](?=[恤衫])|(?<=[白黑灰])T/g,'')))continue
  const box=boxes[i]
  if(targets.has(String(box)))continue
  const lockedDetail=/标识|标记|织标|领标|袖标|商标|字样|标牌|格纹|格子|条纹|印花|背印|图案|刺绣|绗缝|拉链|拉头|拉片|扣|五金|铆钉|走线|缝线|明线|门襟|拼接|口袋|袋口|织带|logo/i.test([row.head,row.sub,row.tag,row.scene].join(' '))
  // Leave room for the whole neck label when a flat garment is framed at the collar.
  const neck=board.neutral&&Array.isArray(box)&&/领|領/.test(row.head)&&box[1]<350
  const focus=neck?[box[0],Math.min(box[1],60),box[2],box[3]]:box
  const source=sourceWindow(focus,im.width,im.height,face,used)
  const plain=used.map(r=>r.span?r:{...r,span:Math.max(r.width,r.height)})
  const auto=avoidFace(distinctWindow(box,im.width,im.height,plain),box,face,im.width,im.height)
  const full=auto&&!plain.some(p=>nearDuplicate(p,auto))&&(!row.tag||auto.rail)
  const crop=source&&(board.sales||neck||lockedDetail||!full||row.tag)&&!slot.silent?source:full?auto:null
  if(!crop)continue
  const png=crop.width?(board.sales?poster(im,crop,row,board.sales,slot.title):paintEvidence(im,crop,row,slot.silent)):paint(im,crop,row,slot.silent)
  if(png.length>9*1024*1024)continue
  locked[i]=png;regions[i]=crop;used.push(crop);targets.add(String(box))
 }
 return {locked,regions}
}