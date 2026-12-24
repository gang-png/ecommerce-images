import {windowCover,visibilityCandidate,namePair,retailCover,headlineLines,featureCover,extract,placement,shadow} from './studio-light.mjs'
import {decode} from './layers.mjs'
import {photoBounds,parts} from './covers.mjs'
import {sourceWindow,validRect} from './evidence.mjs'
import {contrast,theme} from './selling.mjs'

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
 if(mode==='gesture'){
  const y=Math.ceil(1254*.64)
  g.drawImage(im,0,0,1254,1254)
  block(ink,0,y,1254,1254-y)
  type(row.head,106,970,110,1042,paper,true)
  type(row.sub,109,1102,61,1042,paper)
  return cv.toDataURL()
 }
 if(mode==='margin'){
  // Keep the entire generated frame. Padding alone cannot certify the product.
  block(paper,0,0,1254,1254)
  block(ink,80,80,1094,1094)
  block('#fff',83,83,1088,1088)
  fit(im,{x:0,y:0,w:im.width,h:im.height},108,108,1038,1038)
  return cv.toDataURL()
 }
 const box=photoBounds(ctx.getImageData(0,0,probe.width,probe.height).data,probe.width,probe.height)
 const v=board.campaign?.visual
 if(mode==='window')return windowCover(im,board,row)
 if(mode==='visibility')return visibilityCandidate(im,board,row)
 if(mode==='tonal'){
  // Darken near-white midtones without making any foreground/background cut.
  const pixels=ctx.getImageData(0,0,probe.width,probe.height),data=pixels.data
  for(let p=0;p<data.length;p+=4){
   const lo=Math.min(data[p],data[p+1],data[p+2]),hi=Math.max(data[p],data[p+1],data[p+2])
   if(lo<174||hi-lo>15)continue
   const shade=Math.min((lo-174)*.32,(255-hi)*.85,15)
   for(let k=0;k<3;k++)data[p+k]-=shade
  }
  ctx.putImageData(pixels,0,0)
  return marketProof(probe,box,row,board)
 }
 if(mode==='market')return marketProof(im,box,row,board)
 if(mode==='buying')return buyingProof(im,box,board,row)
 if(mode==='detail'){
  const crop=sourceWindow(board.campaign.focus,im.naturalWidth,im.naturalHeight,null)
  if(!crop)throw Error('没有可信的局部取景范围')
  return detailMap(im,box,crop,row,board.sales)
 }
 if(mode==='retail')return retailCover(im,box,{plan:[[row.head,row.sub]]},0,board.sales)
 if((mode==='anchor'||mode==='feature')&&v){
  if(v.support==='none'||v.view==='separate')throw Error('此视角仅适合分开展示')
  const subject=extract(im)
  if(!subject)throw Error('商品边缘不清，保留独立实拍')
  if(mode==='feature')return featureCover(subject,await decode(plate),row,v,board.sales)
  return grounded(art(board.sales),subject,await decode(plate),row,v)
 }
 if(mode==='anchor')return integrated(art(board.sales),ctx,im,await decode(plate),row)
 if(mode==='native'){
  // Taper the graphic background to pure white before the image starts.
  // The photograph and its native contact shadow are never masked or recolored.
  const dark=contrast(ink,'#ffffff')>5?ink:'#182635'
  const wide=box.w>box.h*1.45
  const height=wide?414:336
  const wash=g.createLinearGradient(0,0,0,height+8)
  wash.addColorStop(0,paper);wash.addColorStop(1,'#ffffff')
  block('#ffffff',0,0,1254,1254)
  block(wash,0,0,1254,height+9)
  const tint=contrast(paper,'#ffffff')<1.5?dark:'#172833'
  if(contrast(tint,paper)<4)block('#ffffff',0,0,1254,height+10)
  const color=contrast(accent,'#ffffff')>4?accent:tint
  g.textAlign='center'
  type(row.head,627,wide?163:149,wide?158:144,1084,tint,true)
  type(row.sub,627,wide?310:276,wide?79:71,1042,color)
  const scale=Math.min(1130/box.w,(1193-height)/box.h,3.3)
  const x=(1254-box.w*scale)/2,y=height+(1193-height-box.h*scale)/2
  g.drawImage(im,box.x,box.y,box.w,box.h,x,y,box.w*scale,box.h*scale)
  return cv.toDataURL()
 }
 if(mode==='spread'){
  // Dedicated photo wells let both images stand on their own. No foreground is superimposed.
  block('#fff',0,0,1254,1254)
  const bg=await decode(plate)
  const sw=Math.min(bg.width,bg.height*675/840)
  g.drawImage(bg,0,0,sw,sw*840/675,0,0,675,840)
  fit(im,box,696,46,526,752)
  block(ink,0,840,1254,414)
  type(row.head,102,971,107,1047,paper,true)
  block(paper,106,1097,74,8)
  type(row.sub,218,1097,57,927,paper)
  return cv.toDataURL()
 }
 if(mode==='paper'){
  // On uncertain contours retain the source white and all of the photographed highlights.
  block('#fff',0,0,1254,1254)
  const vertical=box.w/box.h<.69&&row.head.length<=8
  const dark=contrast(ink,'#ffffff')>5?ink:'#182635'
  const light=contrast(paper,dark)>5?paper:'#ffffff'
  const mark=contrast(accent,dark)>3?accent:light
  if(vertical){
   block(dark,0,0,524,1254)
   const lines=headlineLines(row.head)
   lines.forEach((s,n)=>type(s,86,379+132*n,128,383,light,true))
   block(mark,89,624,92,10)
   parts(row.sub,6).forEach((s,n)=>type(s,87,731+84*n,62,390,light))
   fit(im,box,552,59,633,1136)
  }else{
   const wide=box.w/box.h>1.56
   const height=wide?398:352
   block(dark,0,0,1254,height)
   block(mark,102,94,11,height-161)
   type(row.head,160,wide?160:145,wide?144:129,1003,light,true)
   type(row.sub,162,wide?293:250,wide?68:61,995,light)
   fit(im,box,58,height+33,1138,1155-height)
  }
  return cv.toDataURL()
 }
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

// Estimate the key light on the actual support, never recolor the SKU.
export function lightOnSet(left,right,hint){
 return Math.abs(left-right)<14?hint:left>right?'left':'right'
}
function grounded(artwork,subject,bg,row,v){
 const {scene,block,type,cv,paper,ink,g}=artwork
 scene(bg,0,0,1254,888)
 const sample=x=>{
  const p=g.getImageData(x,442,380,310).data
  let total=0
  for(let k=0;k<p.length;k+=16)total+=.21*p[k]+.72*p[k+1]+.07*p[k+2]
  return total*16/p.length
 }
 const light=lightOnSet(sample(39),sample(832),v.light)
 const wide=subject.aspect>1.28,flat=v.view==='overhead'||v.support==='flat'
 const width=wide?787:681,height=flat?555:v.support==='floor'?741:650
 const frame=placement(subject,[wide?371:462,0,width,height])
 frame.y=flat?Math.min(808-frame.h,548-frame.h*.5):815-frame.h
 shadow(g,subject,frame,v,light,true)
 block(ink,0,888,1254,366)
 type(row.head,106,1003,102,1042,paper,true)
 block(paper,109,1111,72,8)
 type(row.sub,210,1110,55,942,paper)
 return cv.toDataURL()
}

// Locator and enlargement are calculated from one source rectangle, never from a redrawn detail.
export function detailMap(im,rect,crop,row,sales){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1254
 const g=cv.getContext('2d'),{paper,ink,accent,type}=theme(sales)
 const rail=crop.rail
 g.fillStyle=paper;g.fillRect(0,0,1254,1254)
 g.imageSmoothingQuality='high'
 const {x,y,width,height}=crop
 // Refit without warping when the source aspect differs slightly from the nominal frame.
 const dw=rail?832:1254,dh=rail?1254:884
 const scale=Math.min(dw/width,dh/height)
 g.fillStyle='#fff';g.fillRect(0,rail?0:370,dw,dh)
 g.drawImage(im,x,y,width,height,Math.round((dw-scale*width)/2),(rail?0:370)+Math.round((dh-scale*height)/2),Math.round(scale*width),Math.round(scale*height))
 const x0=rail?866:899,y0=rail?120:65,sw=rail?267:253,sh=rail?290:248
 const z=Math.min((sw-16)/rect.w,(sh-16)/rect.h)
 const ox=x0+(sw-rect.w*z)/2-rect.x*z,oy=y0+(sh-rect.h*z)/2-rect.y*z
 g.fillRect(x0,y0,sw,sh)
 g.drawImage(im,rect.x,rect.y,rect.w,rect.h,ox+rect.x*z,oy+rect.y*z,rect.w*z,rect.h*z)
 // Outline only the intersection with the visible photo, including small separate accessories.
 const l=Math.max(x,rect.x),t=Math.max(y,rect.y)
 const right=Math.min(x+width,rect.x+rect.w),bottom=Math.min(y+height,rect.y+rect.h)
 if(right>l&&bottom>t){
  for(const [color,thick] of [['white',8],[accent,5]]){
   g.lineWidth=thick;g.strokeStyle=color
   g.strokeRect(ox+l*z,oy+t*z,(right-l)*z,(bottom-t)*z)
  }
 }
 const tx=rail?870:103,ty=rail?575:153,space=rail?280:755
 const sans='"Microsoft YaHei",sans-serif',face=type==='宋体'?'"SimSun",serif':sans
 g.fillStyle=accent;g.fillRect(tx,ty-(rail?90:79),64,9)
 function write(s,yy,size,weight,font){
  g.fillStyle=ink;g.textBaseline='middle'
  g.font=weight+' '+size+'px '+font
  const px=Math.min(size,Math.floor(size*space/Math.max(g.measureText(s).width,1)))
  g.font=weight+' '+px+'px '+font
  g.fillText(s,tx,yy,space)
 }
 const heads=rail?parts(row.head,row.head.length>6?5:4):[row.head]
 heads.forEach((s,i)=>write(s,ty+94*i,rail?77:96,'bold',face))
 const sub=rail?parts(row.sub,7):[row.sub]
 sub.forEach((s,i)=>write(s,ty+110+(heads.length-1)*94+i*60,rail?43:52,'normal',sans))
 return cv.toDataURL()
}

// New proofs always return to the original photo, never a previous ad.
export function railLines(s){
 const lines=parts(s,6)
 for(let i=1;i<lines.length;i++){
  const mark=lines[i].match(/^[，、。？！：,.!?]+/)?.[0]
  if(mark){lines[i-1]+=mark;lines[i]=lines[i].slice(mark.length)}
 }
 return lines.filter(Boolean)
}
export function marketProof(im,rect,row,board){
 const {block,type,fit,ink,paper,accent,g,cv}=art(board.sales)
 const kind=rect.w/rect.h,rail=kind<.77
 const [a,b]=namePair(row.head,board.campaign.visual.noun)
 const dark=contrast(ink,'#ffffff')>6?ink:'#102e30'
 const key=contrast(accent,'#ffffff')>4?accent:'#9D401A'
 block('#fff',0,0,1254,1254)
 if(rail){
  const wash=g.createLinearGradient(0,0,500,0)
  wash.addColorStop(0,contrast(paper,dark)>5?paper:'#FAF4EB')
  wash.addColorStop(1,'#ffffff')
  block(wash,0,0,500,1254)
  fit(im,rect,483,43,735,1168)
  type(a,73,265,141,397,key,true)
  type(b,73,406,136,397,dark,true)
  block(key,78,513,84,10)
  railLines(row.sub).forEach((s,i)=>type(s,77,607+i*83,65,391,dark))
 }else{
  const wide=kind>1.65,height=wide?418:338
  const bg=g.createLinearGradient(0,0,0,height)
  bg.addColorStop(0,contrast(paper,dark)>5?paper:'#F5EFE4')
  bg.addColorStop(1,'#ffffff')
  block(bg,0,0,1254,height)
  const y=wide?175:134
  g.font='bold 161px "Microsoft YaHei",sans-serif'
  const px=Math.floor(Math.min(161,1092*161/g.measureText(row.head).width))
  g.font='bold '+px+'px "Microsoft YaHei",sans-serif'
  const left=(1254-g.measureText(row.head).width)/2
  g.fillStyle=key;g.textBaseline='middle';g.fillText(a,left,y)
  g.fillStyle=dark;g.fillText(b,left+g.measureText(a).width,y)
  g.textAlign='center'
  type(row.sub,627,y+135,78,1082,dark)
  fit(im,rect,38,height,1178,1212-height)
 }
 return cv.toDataURL()
}

export function buyingProof(im,rect,board,row){
 const {block,type,fit,ink,paper,accent,g,cv}=art(board.sales)
 const crop=intersection(board.campaign.checkFocus,rect,im.width,im.height)
 const dark=contrast(ink,'#ffffff')>6?ink:'#153234'
 const key=contrast(accent,'#ffffff')>4?accent:'#9D401A'
 block('#fff',0,0,1254,1254)
 const side=rect.h>rect.w*1.24
 const panel=side?[0,0,501,1254]:[0,850,1254,404]
 block(dark,...panel)
 if(side){
  const head=parts(row.head,4)
  head.forEach((s,k)=>type(s,75,156+110*k,96,355,'#ffffff',true))
  const y=140+110*head.length
  block('#fff6df',77,y,75,8)
  railLines(row.sub).forEach((s,k)=>type(s,75,y+78+k*70,60,362,'#ffffff'))
  fit(im,rect,520,55,706,1144)
 }else{
  fit(im,rect,56,46,1142,754)
  type(row.head,78,979,106,crop?757:1090,'#ffffff',true)
  type(row.sub,80,1111,67,crop?765:1092,'#ffffff')
 }
 if(crop){
  const {x,y,width:w,height:h}=crop
  const [l,t,sz]=side?[76,780,350]:[883,894,290]
  block('#fff',l,t,sz,sz,18)
  fit(im,{x,y,w,h},l+10,t+10,sz-20,sz-20)
  const [ax,ay,aw,ah]=side?[520,55,706,1144]:[56,46,1142,754]
  const scale=Math.min(aw/rect.w,ah/rect.h)
  const left=ax+(aw-rect.w*scale)/2+(x-rect.x)*scale
  const top=ay+(ah-rect.h*scale)/2+(y-rect.y)*scale
  if(left>panel[2]*(side?1:0)+12&&top>12&&top+h*scale<(side?1236:832)&&left+w*scale<1242){
   for(const [color,weight] of [['white',10],[key,5]]){
    g.strokeStyle=color;g.lineWidth=weight;g.strokeRect(left,top,w*scale,h*scale)
   }
  }
 }
 return cv.toDataURL()
}
