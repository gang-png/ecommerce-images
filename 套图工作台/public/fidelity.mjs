import {decode} from './layers.mjs'
import {photoBounds,parts} from './covers.mjs'
import {validRect} from './evidence.mjs'
import {theme} from './selling.mjs'

// All photo panels use the original's aspect ratio. Backgrounds are never used to infer geometry.
function art(sales){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1254
 const g=cv.getContext('2d'),colors=theme(sales)
 g.imageSmoothingQuality='high'
 function block(c,x,y,w,h,r=0){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function type(s,x,y,h,width,color,bold=false){
  const family=bold&&colors.type==='宋体'?'"SimSun",serif':'"Microsoft YaHei",sans-serif'
  g.fillStyle=color;g.textBaseline='middle'
  const draw=size=>{g.font=(bold?'bold ':'')+size+'px '+family}
  draw(h);draw(Math.floor(Math.min(h,h*width/Math.max(g.measureText(s).width,1))))
  g.fillText(s,x,y,width)
 }
 function fit(im,b,x,y,w,h){
  const scale=Math.min(w/b.w,h/b.h)
  g.drawImage(im,b.x,b.y,b.w,b.h,x+(w-scale*b.w)/2,y+(h-scale*b.h)/2,b.w*scale,b.h*scale)
 }
 function scene(bg,x,y,w,h){
  const scale=Math.max(w/bg.width,h/bg.height)
  const sw=w/scale,sh=h/scale
  g.drawImage(bg,(bg.width-sw)/2,(bg.height-sh)*.41,sw,sh,x,y,w,h)
 }
 return {...colors,block,type,fit,scene,g,cv}
}
export function intersection(box,rect,w,h){
 if(!validRect(box))return null
 const [l,t,r,b]=box.map((v,i)=>v*(i%2?h:w)/1000)
 const x=Math.max(0,Math.floor(l-(r-l)*.045)),y=Math.max(0,Math.floor(t-(b-t)*.045))
 const width=Math.min(w,Math.ceil(r+(r-l)*.045))-x,height=Math.min(h,Math.ceil(b+(b-t)*.045))-y
 if(Math.min(width,height)<42||Math.max(width,height)<104)return null
 const dx=Math.max(0,Math.min(x+width,rect.x+rect.w)-Math.max(x,rect.x))
 const dy=Math.max(0,Math.min(y+height,rect.y+rect.h)-Math.max(y,rect.y))
 if(dx*dy<width*height*.18||dx*dy>rect.w*rect.h*.66)return null
 return {x,y,width,height}
}
function caption(type,row,x,y,width,ink){
 const lines=parts(row.head,Math.max(4,Math.ceil(row.head.length/2)))
 const small=parts(row.sub,Math.max(7,Math.ceil(row.sub.length/2)))
 lines.forEach((s,k)=>type(s,x,y+90*k,85,width,ink,true))
 small.forEach((s,k)=>type(s,x,y+lines.length*90+18+60*k,48,width,ink))
}
export function purchaseCard(im,rect,board,row){
 const {block,type,fit,ink,paper,accent,cv,g}=art(board.sales)
 const crop=intersection(board.campaign.checkFocus,rect,im.width,im.height)
 block('#fff',0,0,1254,1254)
 const side=rect.h>rect.w*1.18
 if(side){
  block(ink,0,0,528,1254)
  block(paper,104,120,76,9)
  caption(type,row,102,220,382,paper)
 }else{
  block(ink,0,827,1254,427)
  block(paper,104,890,68,9)
  type(row.head,102,977,98,crop?593:1036,paper,true)
  type(row.sub,104,1090,53,crop?607:1030,paper)
 }
 const x=side?547:40,y=side?48:47,w=side?682:1168,h=side?1158:730
 fit(im,rect,x,y,w,h)
 if(crop){
  const u=side?103:772,v=side?654:857,bw=side?364:379,bh=side?449:297
  block('#fff',u,v,bw,bh,20)
  fit(im,{x:crop.x,y:crop.y,w:crop.width,h:crop.height},u+8,v+8,bw-16,bh-16)
  const scale=Math.min(w/rect.w,h/rect.h)
  const l=x+(w-rect.w*scale)/2+(crop.x-rect.x)*scale
  const t=y+(h-rect.h*scale)/2+(crop.y-rect.y)*scale
  const x0=Math.max(32,l),y0=Math.max(30,t),x1=Math.min(1222,l+scale*crop.width),y1=Math.min(side?1220:795,t+scale*crop.height)
  if(x1-x0>50&&y1-y0>50){
   for(const [c,n] of [['white',11],[accent,6]]){
    g.strokeStyle=c;g.lineWidth=n
    for(const [i,j] of [[0,0],[1,1]]){
     const px=i?x1:x0,py=j?y1:y0
     g.beginPath();g.moveTo(px+(i?-32:32),py);g.lineTo(px,py);g.lineTo(px,py+(j?-32:32));g.stroke()
    }
   }
  }
 }
 return cv.toDataURL()
}
export async function renderPhoto(src,plate,board,i,mode){
 const im=await decode(src),row=board.rows[i]
 const {block,type,scene,fit,ink,paper,accent,g,cv}=art(board.sales)
 if(im.width*im.height>24000000||!row.head||row.tag)throw Error('无法按原片排版')
 const probe=document.createElement('canvas');probe.width=im.width;probe.height=im.height
 const ctx=probe.getContext('2d');ctx.drawImage(im,0,0)
 if(mode==='margin'){
  // Keep the entire generated frame. Padding alone cannot certify the product.
  block(paper,0,0,1254,1254)
  block(ink,80,80,1094,1094)
  block('#fff',83,83,1088,1088)
  fit(im,{x:0,y:0,w:im.width,h:im.height},108,108,1038,1038)
  return cv.toDataURL()
 }
 const box=photoBounds(ctx.getImageData(0,0,probe.width,probe.height).data,probe.width,probe.height)
 if(mode==='anchor')return integrated(art(board.sales),ctx,im,await decode(plate),row)
 if(mode==='purchase')return purchaseCard(im,box,board,row)
 block(paper,0,0,1254,1254)
 if(plate&&mode==='scene'){
  const bg=await decode(plate)
  scene(bg,0,0,1254,758)
  // Native product photograph crosses the editorial fold, separate from the illustrative setting.
  g.save();g.shadowColor='#191c241d';g.shadowBlur=40;g.shadowOffsetY=12
  block('#fff',611,581,584,611,48);g.restore()
  fit(im,box,627,601,552,571)
  block(accent,104,817,87,9)
  caption(type,row,103,row.head.length<=4?941:899,473,ink)
 }else{
  block('#fff',0,0,1254,1254)
  block(paper,0,0,1254,357)
  block(accent,104,104,12,174)
  type(row.head,153,151,106,983,ink,true)
  type(row.sub,153,264,58,977,ink)
  fit(im,box,69,409,1116,784)
 }
 return cv.toDataURL()
}
// Conservative white-background extraction. The interior is copied from the source, never painted.
// Only a new candidate is built. A separate visual check decides whether to use it.
export function placePhoto(ctx,w,h){
 const layer=ctx.getImageData(0,0,w,h),p=layer.data
 let left=w,right=-1,top=h,bottom=-1
 for(let i=0;i<w*h;i++){
  const k=i*4,d=255-Math.min(p[k],p[k+1],p[k+2])
  if(d>=18){
   const x=i%w,y=Math.floor(i/w)
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
 }
 if(right-left<65||bottom-top<50)throw Error('无法识别实物边界')
 const count=w*h,seen=new Uint8Array(count),q=new Uint32Array(count)
 let a=0,n=0
 function visit(i){
  if(i<0||i>=count||seen[i])return
  seen[i]=1
  const k=i*4,d=255-Math.min(p[k],p[k+1],p[k+2])
  if(d>9)return
  p[k+3]=d<4?0:Math.round(255*(d-3)/7)
  q[n++]=i
 }
 visit(0)
 while(a<n){
  const i=q[a++]
  if(i%w)visit(i-1)
  if(i%w!==w-1)visit(i+1)
  visit(i+w);visit(i-w)
 }
 // Preserve enclosed white components. Mask only large white holes bounded by dark hardware.
 for(let i=0;i<count;i++){
  if(seen[i]||p[4*i]<253||p[4*i+1]<253||p[4*i+2]<253)continue
  n=0;a=0;let edge=0,dark=0
  q[n++]=i;seen[i]=1
  while(a<n){
   const k=q[a++]
   for(const j of [k+1,k-1,k+w,k-w]){
    const d=Math.min(p[j*4],p[j*4+1],p[j*4+2])
    if(d<249){edge++;if(d<215)dark++;continue}
    if(!seen[j]){seen[j]=1;q[n++]=j}
   }
  }
  if(n>count*.004&&edge>0&&dark>edge*.12)for(let j=0;j<n;j++)p[4*q[j]+3]=0
 }
 ctx.putImageData(layer,0,0)
 const x=Math.max(0,left-5),y=Math.max(0,top-5)
 return {x,y,w:Math.min(w,right+6)-x,h:Math.min(h,bottom+6)-y}
}
function integrated(artwork,ctx,im,bg,row){
 const {scene,block,type,cv,paper,ink,g}=artwork
 const r=placePhoto(ctx,im.width,im.height)
 scene(bg,0,0,1254,882)
 const scale=Math.min(593/r.w,584/r.h,2)
 const w=r.w*scale,h=r.h*scale,x=883-w/2,y=818-h
 const shade=(dx,dy,alpha)=>{
  g.save();g.translate(883+dx,814+dy);g.scale(w*.58,Math.max(23,h*.075))
  const fade=g.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,'rgba(38,18,8,'+alpha+')');fade.addColorStop(1,'rgba(38,18,8,0)')
  g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
 }
 shade(14,5,.32);shade(0,-1,.35)
 g.save();g.shadowColor='#36180325';g.shadowBlur=18;g.shadowOffsetX=7;g.shadowOffsetY=12
 g.drawImage(ctx.canvas,r.x,r.y,r.w,r.h,x,y,w,h);g.restore()
 block(ink,0,882,1254,372)
 type(row.head,108,995,99,1030,paper,true)
 block(paper,109,1105,72,7)
 type(row.sub,206,1105,55,943,paper)
 return cv.toDataURL()
}
