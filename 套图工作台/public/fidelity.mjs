import {windowCover,visibilityCandidate,namePair,retailCover,headlineLines,featureCover,extract,placement,shadow} from './studio-light.mjs'
import {decode} from './layers.mjs'
import {photoBounds,parts} from './covers.mjs'
import {sourceWindow,validRect} from './evidence.mjs'
import {contrast,theme} from './selling.mjs'

// All photo panels use the original's aspect ratio. Backgrounds are never used to infer geometry.
function art(sales,cpu=false){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1254
 const g=cv.getContext('2d',cpu?{willReadFrequently:true}:undefined),colors=theme(sales)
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
// Put the deciding detail on equal footing with the overall silhouette.
// Use only the actual source coordinates. The dotted guide stays off the zoom.
function decisionCard26(im,rect,crop,board,row){
 const {cv,g,block,fit,type,paper,ink,accent}=art(board.sales,true)
 const [dark,deep]=titleTones(ink,accent,paper)
 const pale=contrast(paper,dark)>=5?paper:'#faf8f1'
 const tall=rect.h>rect.w*1.22
 const main=tall?[53,74,538,1095]:[58,357,657,805]
 const detail=tall?[660,605,536,543]:[759,439,434,597]
 block('#fff',0,0,1254,1254)
 const x=tall?653:80,y=tall?144:109,w=tall?527:1087
 if(tall)block(dark,606,0,648,1254)
 else block(dark,0,0,1254,302)
 const rule=contrast(deep,dark)>=3?deep:'#f2ca84'
 block(rule,x,y-57,71,8)
 type(row.head,x,y+34,tall?88:100,w,pale,true)
 const sub=row.sub||''
 const halves=sub.split(/[，,。]/).filter(Boolean)
 if(tall&&halves.length===2){
  type(halves[0],x,y+181,63,w,pale)
  type(halves[1],x,y+261,63,w,pale)
 }else if(tall&&sub.length>9){
  const cut=Math.ceil(sub.length/2)
  type(sub.slice(0,cut),x,y+184,63,w,pale)
  type(sub.slice(cut),x,y+270,63,w,pale)
 }else type(sub,x,y+(tall?190:126),tall?62:56,w,pale)
 fit(im,rect,...main)
 const [l,t,width,height]=main,scale=Math.min(width/rect.w,height/rect.h)
 const left=l+(width-scale*rect.w)/2+(crop.x-rect.x)*scale
 const top=t+(height-scale*rect.h)/2+(crop.y-rect.y)*scale
 const rw=crop.width*scale,rh=crop.height*scale
 const [u,v,a,b]=detail
 if(!tall)block(dark+'20',735,421,2,644)
 block('#fff',u,v,a,b,17)
 fit(im,{x:crop.x,y:crop.y,w:crop.width,h:crop.height},u+17,v+17,a-34,b-34)
 if(Math.min(rw,rh)>21){
  const d=Math.min(43,rw*.28,rh*.28)
  for(const [color,n] of [['#ffffff',11],[deep,5]]){
   g.strokeStyle=color;g.lineWidth=n
   for(const [sx,sy] of [[0,0],[1,1]]){
    const px=left+sx*rw,py=top+sy*rh
    g.beginPath();g.moveTo(px+(sx?-d:d),py);g.lineTo(px,py);g.lineTo(px,py+(sy?-d:d));g.stroke()
   }
  }
 }
 return cv.toDataURL()
}
export function purchaseCard(im,rect,board,row){
 const {block,type,fit,ink,paper,accent,cv,g}=art(board.sales,board.campaign.visual?.rebuild===27)
 const crop=intersection(board.campaign.checkFocus,rect,im.width,im.height)
 if(board.campaign.visual?.editorial===26&&crop)return decisionCard26(im,rect,crop,board,row)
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
 const location=mode==='place24'||mode==='spread24'
 if(im.width*im.height>24000000||!location&&(!row.head||row.tag))throw Error('无法按原片排版')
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
 if(mode==='margin27'){
  if(board.campaign?.visual?.rebuild!==27||board.rebuildSlot!==1||im.width!==im.height)
   throw Error('操作近景缺少可完整保留的方图')
  block(paper,0,0,1254,1254)
  fit(im,{x:0,y:0,w:im.width,h:im.height},106,106,1042,1042)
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
 if(location){
  if(!plate)throw Error('原片入景需要空场景照片')
  const slot=board.placeSlot??(i-(board.rows[0].scene==='纯白商品全貌'?1:0))
  const silent=!row.head||row.silent||board.language==='无新增文字'
  return photographicLayout(im,await decode(plate),board,silent?null:row,box,slot,mode)
 }
 if(mode==='decision26'||mode==='macro26')return evidence26(im,box,board,row,mode==='decision26')
 if(mode==='light28')return scene28(im,await decode(plate),board,row)
 if(mode==='proof27')return proofHero27(im,box,plate?await decode(plate):null,board,row)
 if(mode==='room27')return rebuildRoom27(im,await decode(plate),board,row)
 if(mode==='story27')return rebuildStory27(im,await decode(plate),board,row)
 if(mode==='detail27')return evidence26(im,box,board,row,false)
 if(mode==='setting26')return setting26(im,await decode(plate),board,row)
 if(mode==='buyer22')return buyerLayout(im,plate?await decode(plate):null,board,row,box)
 if(mode==='location21'||mode==='benefit21')return onLocation(im,mode==='location21'?await decode(plate):null,board,row,box)
 if(mode==='sweep')return studioSweep(im,await decode(plate),board,row,box)
 if(mode==='setting')return setting(im,await decode(plate),board,row,box)
 if(mode==='day')return daylight(im,await decode(plate),board,row,box)
 if(mode==='counter')return counterCover(im,await decode(plate),board,row)
 if(mode==='room')return roomCover(im,await decode(plate),board,row)
 if(mode==='answer')return answerCard(im,box,board,row)
 if(mode==='label25')return restoreLabel(im,await decode(plate),board,true)
 if(mode==='label')return restoreLabel(im,await decode(plate),board)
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
  const subject=extract(im,false,v.calibrate===20)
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

// The action, natural-light plate and untouched source are independent layers.
const palettes={
 warm:['#FFF1DC','#322316','#994112'],
 cool:['#E7F2F3','#123039','#075C66'],
 deep:['#132933','#FFFFF7','#FFC372']
}
function season(board){
 const {tone}=board.campaign.proof19
 return Object.hasOwn(palettes,tone)?palettes[tone]:palettes.warm
}
function roomCover(im,bg,board,row){
 const s=extract(im,false,board.campaign.visual.calibrate===20)
 if(!s||!bg)return null
 const {cv,g,block,type}=art(board.sales),v=board.campaign.visual
 const [paper,ink,accent]=season(board),deep=paper==='#132933'
 const side=s.aspect<.78,wide=s.aspect>1.9
 // Keep the photographed activity on the left and most of the space below for the subject.
 const scale=1254/Math.min(bg.width,bg.height)
 g.save()
 g.filter='blur(4px)'
 const real=v.calibrate===20
 g.drawImage(bg,-9-(real?Math.max(0,bg.width*scale-1254)*.76:0),-9,bg.width*scale+18,bg.height*scale+18)
 g.restore()
 const light=g.createLinearGradient(...(side?[0,0,914,0]:[0,15,0,746]))
 light.addColorStop(0,paper+'FA');light.addColorStop(.40,paper+'EE')
 light.addColorStop(.76,paper+(real?'29':'5A'));light.addColorStop(1,paper+(real?'00':'14'))
 block(light,0,0,1254,1254)
 const [a,b]=namePair(row.head,v.noun)
 const frame=placement(s,side?[497,67,703,1096]:[42,354,1170,805])
 const move=wide?56:0
 if(side){
  type(a,68,235,139,424,accent,true);type(b,68,380,143,424,ink,true)
  block(accent,73,486,93,10)
  railLines(row.sub).forEach((line,i)=>type(line,71,601+86*i,66,400,ink,true))
 }else{
  const font=' "Microsoft YaHei",sans-serif'
  g.font='bold 155px'+font
  const px=Math.min(155,Math.floor(1104*155/Math.max(1,g.measureText(row.head).width)))
  g.font='bold '+px+'px'+font;g.textBaseline='middle'
  g.fillStyle=ink;g.fillText(a,70,135+move)
  g.fillStyle=accent;g.fillText(b,70+g.measureText(a).width,135+move)
  type(row.sub,76,269+move,77,1098,ink,true)
 }
 // The guide's original RGB and proportions are retained, including white labels and fittings.
 if(s.brightness>168&&deep||s.brightness<125&&!deep){
  g.save();g.globalAlpha=.08
  block(paper,0,0,1254,1254)
  g.restore()
 }
 if(real&&v.view!=='overhead'&&v.support!=='flat')frame.y=1162-frame.h
 shadow(g,s,frame,v,v.light,true)
 return cv.toDataURL()
}
function answerCard(im,box,board,row){
 const {g,cv,block,type,fit}=art(board.sales)
 const opts=board.campaign.proof19
 const [paper,ink,accent]=season(board)
 const crop=intersection(opts.box,box,im.width,im.height)
 block('#FFFFFF',0,0,1254,1254)
 const wash=g.createLinearGradient(0,0,0,380)
 wash.addColorStop(0,paper);wash.addColorStop(.72,paper);wash.addColorStop(1,'#FFFFFF')
 block(wash,0,0,1254,380)
 type(row.head,74,101,88,1106,accent,true)
 type(row.sub,70,230,111,1110,ink,true)
 const area=[66,380,1122,628]
 fit(im,box,...area)
 const bar=paper==='#132933'?paper:ink
 block(bar,0,1040,1254,214)
 if(crop){
  const [x,y,w,h]=area,z=Math.min(w/box.w,h/box.h)
  const l=x+(w-box.w*z)/2+(crop.x-box.x)*z,t=y+(h-box.h*z)/2+(crop.y-box.y)*z
  g.strokeStyle=paper==='#132933'?'#A24C1B':accent;g.lineWidth=5
  g.strokeRect(l,t,crop.width*z,crop.height*z)
  block('#FFFFFF',922,1063,265,167,9)
  fit(im,{...crop,w:crop.width,h:crop.height},935,1071,239,151)
 }
 type(opts.check,73,1143,79,crop?797:1102,'#FFFFFF',true)
 return cv.toDataURL()
}

// Keep enough neighbouring material for the buyer to locate a narrow
// zipper, opening or rail. Never stretch a thin source into a square.
export function context26(box,w,h,aspect){
 if(!validRect(box)||![w,h,aspect].every(n=>Number.isFinite(n)&&n>0))return null
 const [l,t,r,b]=box.map((v,k)=>v*(k%2?h:w)/1000)
 const xspan=r-l,yspan=b-t
 if(Math.min(xspan,yspan)<16||xspan*yspan>w*h*.39)return null
 const width=Math.min(w,Math.max(xspan*1.18,yspan*aspect*1.12,Math.min(w,h)*.12))
 const height=Math.min(h,Math.max(yspan*1.18,width/aspect))
 const x=Math.max(0,Math.min(w-width,(l+r-width)/2)),y=Math.max(0,Math.min(h-height,(t+b-height)/2))
 return {x,y,w:width,h:height}
}
// Preserve some native resolution in narrow evidence crops. Grow the
// context around the same location without changing the product's shape.
export function detailWindow27(crop,w,h,viewW,viewH){
 if(!crop||![w,h,viewW,viewH,crop.w,crop.h].every(n=>Number.isFinite(n)&&n>0)||
    !(crop.x>=0&&crop.y>=0&&crop.x+crop.w<=w+.01&&crop.y+crop.h<=h+.01))return null
 const factor=Math.max(1,Math.min(viewW/crop.w,viewH/crop.h)/3)
 const width=Math.min(w,crop.w*factor),height=Math.min(h,crop.h*factor)
 if(Math.min(viewW/width,viewH/height)>3.01)return null
 const x=Math.max(0,Math.min(w-width,crop.x+(crop.w-width)/2))
 const y=Math.max(0,Math.min(h-height,crop.y+(crop.h-height)/2))
 return {x,y,w:width,h:height}
}
function evidence26(im,rect,board,row,choice){
 const {cv,g,block,fit,type,paper,ink,accent}=art(board.sales,true)
 const [main,emphasis]=titleTones(ink,accent,paper)
 const tone=contrast('#fff4df',main)>4.5?'#fff4df':'#fff'
 const ratio=(row.box[2]-row.box[0])*im.width/((row.box[3]-row.box[1])*im.height)
 const wide=ratio>1.98
 const rebuild=board.campaign.visual?.rebuild===27&&[1,2,4].includes(board.rebuildSlot)
 let crop=context26(row.box,im.width,im.height,choice?(wide?1.68:1.09):(wide?1.69:1.18))
 if(rebuild)crop=detailWindow27(crop,im.width,im.height,choice?593:1254,choice?540:wide?800:929)
 if(!crop)throw Error('原片局部或上下文不足')
 if(!choice){
  // A full-bleed close-up and its two-line caption are deliberately
  // different from the locating panel on the buying-decision page.
  const y=wide?800:929
  block('#fff',0,0,1254,1254)
  fit(im,crop,0,0,1254,y)
  block(main,0,y,1254,1254-y)
  const mid=(1254+y)/2
  block(tone,77,mid-94,8,188)
  type(row.head,121,mid-47,104,1045,'#fff',true)
  type(row.sub,125,mid+62,58,1042,tone)
  return cv.toDataURL()
 }
 const [l,t,r,b]=row.box.map((a,k)=>a*(k%2?im.height:im.width)/1000)
 const sourceArea=[47,346,498,565],focusArea=[611,363,593,540]
 const [x,y,w,h]=sourceArea,scale=Math.min(w/rect.w,h/rect.h)
 const xx=x+(w-rect.w*scale)/2+(l-rect.x)*scale
 const yy=y+(h-rect.h*scale)/2+(t-rect.y)*scale
 if(Math.min((r-l)*scale,(b-t)*scale)<12||xx<5||yy<315||xx+(r-l)*scale>580||yy+(b-t)*scale>965)
  throw Error('定位范围超出主体或过小')
 block('#fff',0,0,1254,1254)
 block(main,81,69,71,10)
 type(row.head,76,155,111,1101,main,true)
 type(row.sub,81,265,64,1100,emphasis)
 // A second thumbnail at the same scale adds no information.
 const single=rebuild&&Math.min(593/crop.w,540/crop.h)<scale*1.42
 const window=single?[75,334,1104,596]:sourceArea
 const s=single?Math.min(window[2]/rect.w,window[3]/rect.h):scale
 const left=window[0]+(window[2]-rect.w*s)/2+(l-rect.x)*s
 const top=window[1]+(window[3]-rect.h*s)/2+(t-rect.y)*s
 fit(im,rect,...window)
 if(!single){
  fit(im,crop,...focusArea)
  block(main+'2e',576,393,2,473)
 }
 g.save()
 for(const [color,size] of [['#ffffff',10],[emphasis,4]]){
  g.strokeStyle=color;g.lineWidth=size
  if(!rebuild)g.strokeRect(xx,yy,(r-l)*scale,(b-t)*scale)
  else for(const sx of [1,-1])for(const sy of [1,-1]){
   const px=left+(sx===1?0:(r-l)*s),py=top+(sy===1?0:(b-t)*s)
   const len=Math.min(32,(r-l)*s*.29,(b-t)*s*.29)
   g.beginPath();g.moveTo(px+sx*len,py);g.lineTo(px,py);g.lineTo(px,py+sy*len);g.stroke()
  }
 }
 g.restore()
 block(main,0,980,1254,274)
 const lines=row.fit.split(/[，,]/).filter(Boolean)
 if(lines.length===2&&row.fit.length>13){
  type(lines[0],82,1062,56,1080,tone)
  type(lines[1],80,1159,76,1090,'#fff',true)
 }else type(row.fit,79,1114,75,1100,'#fff',true)
 return cv.toDataURL()
}
function setting26(im,bg,board,row){
 const {cv,g,scene,type,ink,paper,accent}=art(board.sales,true)
 const v=board.campaign.visual
 if(!['front','high','overhead'].includes(v.view)||!['desk','floor','flat'].includes(v.support))
  throw Error('无法按原机位建立真实承托')
 const open=/架|框|网篮/.test(board.item?.category||'')
 const subject=extract(im,false,true,{open,whiteEdge:!open})
 if(!subject||subject.coverage<.12)throw Error('原片轮廓不够完整')
 const rail=subject.aspect<.77
 const box=rail?[534,110,638,1034]:[70,334,1114,820]
 const frame=placement(subject,box)
 if(Math.max(frame.w,frame.h)<660)throw Error('原片无法支撑大幅取景')
 scene(bg,0,0,1254,1254)
 const [dark]=titleTones(ink,accent,paper)
 const fill=g.createLinearGradient(0,0,rail?710:0,rail?0:497)
 fill.addColorStop(0,dark+'fe');fill.addColorStop(.44,dark+'be');fill.addColorStop(1,dark+'00')
 g.fillStyle=fill;g.fillRect(0,0,1254,1254)
 shadow(g,subject,frame,v,v.light,true)
 const lines=rail?parts(row.head,Math.max(4,Math.ceil(row.head.length/2))):[row.head]
 const size=rail?103:128,width=rail?429:1090,y=rail?285:146
 lines.forEach((s,i)=>type(s,rail?71:78,y+i*118,size,width,'#fff',true))
 const subs=rail?parts(row.sub,Math.max(6,Math.ceil(row.sub.length/2))):[row.sub]
 subs.forEach((s,i)=>type(s,rail?76:84,y+lines.length*118+10+i*72,rail?55:65,width,'#fff5d8'))
 return cv.toDataURL()
}

// A mark can be restored only in the same view. Preserve the centre exactly,
// preserve the actual proportions of the source label. Never redraw lettering.
export function patchBounds(p,sw,sh,tw,th){
 if(!validRect(p?.source)||!validRect(p.target))return null
 function rect([x,y,r,b],w,h){
  return [x*w/1000,y*h/1000,(r-x)*w/1000,(b-y)*h/1000].map(Math.round)
 }
 const s=rect(p.source,sw,sh),d=rect(p.target,tw,th)
 if(Math.min(...s.slice(2),...d.slice(2))<16||d[2]*d[3]>tw*th*.055||s[2]*s[3]>sw*sh*.1)return null
 const ratio=(s[2]/s[3])/(d[2]/d[3])
 if(ratio<.82||ratio>1.22||d[2]>s[2]*1.45)return null
 const h=Math.round(s[3]*d[2]/s[2])
 d[1]+=Math.round((d[3]-h)/2);d[3]=h
 if(d[1]<0||d[1]+h>th||d[0]+d[2]>tw||s[0]+s[2]>sw||s[1]+s[3]>sh)return null
 return {s,d}
}
function restoreLabel(im,actor,board,withHand=false){
 const locate=withHand?labelLayer22:patchBounds
 const coords=locate(board.campaign.proof19.patch,im.width,im.height,actor.width,actor.height)
 if(withHand&&!coords)throw Error('原标与手部重叠或透视不可靠')
 if(!coords)return null
 const {s,d}=coords,cv=document.createElement('canvas')
 cv.width=actor.width;cv.height=actor.height
 const g=cv.getContext('2d')
 g.drawImage(actor,0,0)
 g.imageSmoothingQuality='high'
 g.drawImage(im,...s,...d)
 return cv.toDataURL()
}

// A white studio sweep fades into the recorded environment. No foreground erasure.
function daylight(im,bg,board,row,box){
 const {g,cv,fit,block,type}=art(board.sales)
 const [paper,ink,accent]=season(board),deep=paper==='#132933'
 const side=box.w/box.h<.76,wide=box.w/box.h>1.92
 const tone=deep?'#132D35':ink,highlight=deep?'#A13C18':accent
 const scale=1254/Math.min(bg.width,bg.height)
 g.filter='blur(2px)';g.drawImage(bg,-8,-8,bg.width*scale+16,bg.height*scale+16);g.filter='none'
 const fade=side?g.createLinearGradient(0,0,570,0):g.createLinearGradient(0,0,0,wide?560:418)
 fade.addColorStop(0,'#FFFFFF25');fade.addColorStop(.42,'#FFFFFF80')
 fade.addColorStop(.84,'#FFFFFF');fade.addColorStop(1,'#FFFFFF')
 block(fade,0,0,1254,1254)
 const wash=side?g.createLinearGradient(0,0,0,1180):g.createLinearGradient(0,0,1175,0)
 const base=deep?'#E2EDF1':paper
 wash.addColorStop(0,base+'F5');wash.addColorStop(.57,base+'D9');wash.addColorStop(1,base+'08')
 g.save()
 const soft=side?g.createLinearGradient(0,0,484,0):g.createLinearGradient(0,0,0,354)
 soft.addColorStop(0,base+'D3');soft.addColorStop(.65,base+'66');soft.addColorStop(1,base+'00')
 block(soft,0,0,1254,1254)
 const strip=document.createElement('canvas')
 strip.width=strip.height=1254
 const ctx=strip.getContext('2d')
 ctx.fillStyle=wash;ctx.fillRect(0,0,1254,1254)
 ctx.globalCompositeOperation='destination-in'
 const alpha=side?ctx.createLinearGradient(0,0,480,0):ctx.createLinearGradient(0,0,0,349)
 alpha.addColorStop(0,'#FFFFFF');alpha.addColorStop(.69,'#FFFFFF');alpha.addColorStop(1,'#FFFFFF00')
 ctx.fillStyle=alpha;ctx.fillRect(0,0,1254,1254)
 g.drawImage(strip,0,0);g.restore()
 const [a,b]=namePair(row.head,board.campaign.visual.noun)
 if(side){
  type(a,59,229,137,402,highlight,true);type(b,59,360,137,402,tone,true)
  block(highlight,64,470,92,10)
  railLines(row.sub).forEach((s,i)=>type(s,65,575+i*86,68,382,tone,true))
  fit(im,box,481,38,732,1178)
 }else{
  const font=' "Microsoft YaHei",sans-serif'
  g.font='bold 147px'+font
  const px=Math.floor(Math.min(147,1085*147/g.measureText(row.head).width))
  g.font='bold '+px+'px'+font;g.textBaseline='middle'
  g.fillStyle=highlight;g.fillText(a,66,119)
  g.fillStyle=tone;g.fillText(b,66+g.measureText(a).width,119)
  type(row.sub,71,247,78,1044,tone,true)
  const y=wide?471:354
  fit(im,box,35,y,1184,1225-y)
 }
 return cv.toDataURL()
}

// When the earlier benefit is better, retain its wording and put the real
// preparation photograph in a separate plane. No hand or product is fabricated.
function setting(im,bg,board,row,box){
 const {g,cv,block,type,fit}=art(board.sales)
 const [paper,ink]=season(board)
 const side=box.w/box.h<.72
 const dark=paper==='#132933'?paper:ink
 const gold=paper==='#E7F2F3'?'#99E9D6':'#FFD4A1'
 block('#ffffff',0,0,1254,1254)
 const w=side?471:1254,h=side?1254:362
 block(dark,0,0,w,h)
 const left=side?0:708,top=side?636:0
 const pw=w-left,ph=h-top
 const z=Math.max(pw/(bg.width*.51),ph/(bg.height*.77))
 g.save();g.beginPath();g.rect(left,top,pw,ph);g.clip()
 g.drawImage(bg,left,top,z*bg.width,z*bg.height)
 const blend=g.createLinearGradient(left,top,side?left:left+407,side?top+257:top)
 blend.addColorStop(0,dark);blend.addColorStop(.27,dark+'ED');blend.addColorStop(1,dark+'0A')
 block(blend,left,top,pw,ph)
 g.restore()
 const [a,b]=namePair(row.head,board.campaign.visual.noun)
 if(side){
  type(a,47,146,123,378,gold,true);type(b,47,274,128,378,'#FFFFFF',true)
  block(gold,51,377,78,9)
  railLines(row.sub).forEach((line,i)=>type(line,51,474+i*78,63,367,'#FFFFFF'))
  fit(im,box,492,49,732,1156)
 }else{
  const font=' "Microsoft YaHei",sans-serif'
  g.font='bold 147px'+font
  const px=Math.floor(Math.min(147,804*147/g.measureText(row.head).width))
  g.font='bold '+px+'px'+font;g.textBaseline='middle'
  g.fillStyle=gold;g.fillText(a,60,129)
  g.fillStyle='#FFFFFF';g.fillText(b,60+g.measureText(a).width,129)
  type(row.sub,65,267,73,801,'#FFFFFF')
  fit(im,box,35,380,1184,840)
 }
 return cv.toDataURL()
}

// Use the white source as a continuous matte. Preserve opaque texture and enclosed
// highlights, attenuate JPEG ringing along the outside silhouette and on open holes.
function studioSweep(im,bg,board,row,box){
 const {g,cv,block,type}=art(board.sales)
 const w=box.w,h=box.h,c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(im,box.x,box.y,w,h,0,0,w,h)
 const frame=ctx.getImageData(0,0,w,h),px=frame.data
 let n=0,l=0
 for(let k=0;k<px.length;k+=4){
  const white=Math.min(px[k],px[k+1],px[k+2])
  if(white<235){l+=px[k]*.212+px[k+1]*.716+px[k+2]*.072;n++}
 }
 const pale=l/Math.max(n,1)>166
 for(let k=0;k<px.length;k+=4){
  const d=255-Math.min(px[k],px[k+1],px[k+2])
  const x=Math.min(1,Math.max(0,(d-3)/(pale?13:26)))
  px[k+3]=255*x*x*(3-2*x)
 }
 // Preserve enclosed lettering and small highlights. Erase only the exterior
 // field and sizeable, optically white gaps, never small print on the product.
 const touched=new Uint8Array(w*h),queue=new Uint32Array(w*h)
 for(let i=0;i<w*h;i++){
  if(touched[i]||px[4*i+3]===255)continue
  let front=0,end=0,rim=false
  const add=k=>{if(!touched[k]&&px[4*k+3]!==255){queue[end++]=k;touched[k]=1}}
  add(i)
  while(front<end){
   const k=queue[front++]
   if(k%w===0||k%w===w-1||k<w||k>=w*(h-1))rim=true
   if(k%w)add(k-1)
   if(k%w!==w-1)add(k+1)
   if(k>=w)add(k-w)
   if(k<w*(h-1))add(k+w)
  }
  if(!rim&&end<w*h*.002)for(let j=0;j<end;j++)px[4*queue[j]+3]=255
 }
 ctx.putImageData(frame,0,0)
 const m=document.createElement('canvas')
 m.width=w;m.height=h
 const layer=m.getContext('2d')
 layer.filter='blur('+Math.max(.75,w/1200)+'px)'
 layer.drawImage(c,0,0)
 layer.filter='none'
 layer.globalCompositeOperation='source-in'
 layer.drawImage(im,box.x,box.y,w,h,0,0,w,h)
 const s={img:m,width:w,height:h,aspect:w/h}
 const v=board.campaign.visual,tone=board.campaign.proof19.tone
 const warm=tone==='warm',paper=warm?'#FBF3E6':'#EFF4F5',base=warm?(pale?'#DEC5AB':'#E8D4BB'):(pale?'#B7CFCF':'#CBD8E2')
 const wash=g.createLinearGradient(0,0,400,1254)
 wash.addColorStop(0,paper);wash.addColorStop(.74,base);wash.addColorStop(1,paper)
 block(wash,0,0,1254,1254)
 g.save()
 g.globalAlpha=pale?.14:.19;g.filter='blur(12px)'
 const z=1314/Math.min(bg.width,bg.height)
 g.drawImage(bg,-30,-30,bg.width*z,bg.height*z)
 g.restore()
 const side=s.aspect<.78,wide=s.aspect>1.95
 const ink=warm?'#25231D':'#102D35',accent=warm?'#943A0D':'#8A3117'
 const [a,b]=namePair(row.head,v.noun)
 if(side){
  type(a,74,223,144,411,accent,true);type(b,74,366,144,411,ink,true)
  railLines(row.sub).forEach((s,k)=>type(s,77,535+k*83,72,391,ink,true))
 }else{
  const face=' "Microsoft YaHei",sans-serif'
  g.font='bold 148px'+face
  const px=Math.floor(Math.min(148,1090*148/g.measureText(row.head).width))
  g.font='bold '+px+'px'+face;g.textBaseline='middle'
  g.fillStyle=accent;g.fillText(a,74,128)
  g.fillStyle=ink;g.fillText(b,74+g.measureText(a).width,128)
  type(row.sub,80,265,78,1100,ink,true)
 }
 const f=placement(s,side?[485,61,715,1098]:[61,wide?347:325,1132,842])
 // A low, diffuse shadow contacts the actual silhouette. No invented feet.
 g.save()
 g.shadowOffsetX=v.light==='right'?-9:9;g.shadowOffsetY=16;g.shadowBlur=23
 g.shadowColor='rgba(45,33,20,.20)'
 if(v.support==='none'||v.view==='separate')g.shadowColor='transparent'
 g.drawImage(s.img,f.x,f.y,f.w,f.h);g.restore()
 return cv.toDataURL()
}

// Retain the activity on the far left of the photographed plate. Text sits
// over the opposite side, with no illustrated panel behind the product.
function counterCover(im,bg,board,row){
 const v=board.campaign.visual,s=extract(im,false,true)
 if(!s||!bg||v.view==='separate'||v.support==='none')return null
 const {cv,g,type,block}=art(board.sales)
 const scale=1254/Math.min(bg.width,bg.height)
 const rail=s.aspect<.73,flat=v.view==='overhead'||v.support==='flat'
 const [paper,ink,accent]=season(board)
 g.save()
 g.filter='blur(2px)'
 g.drawImage(bg,-7,-7,scale*bg.width+14,scale*bg.height+14)
 g.restore()
 const sample=g.getImageData(470,420,760,770).data
 let light=0
 for(let i=0;i<sample.length;i+=40)light+=.21*sample[i]+.72*sample[i+1]+.07*sample[i+2]
 light/=sample.length/40
 const dark=light<136
 const tint=dark?'#142321':paper==='#132933'?'#eff4f6':paper
 const main=dark?'#fffbf1':paper==='#132933'?'#132933':ink
 const spot=dark?'#ffc68a':contrast(accent,tint)>4?accent:'#9f411e'
 const burn=g.createLinearGradient(...(rail?[0,0,750,0]:[0,0,0,545]))
 burn.addColorStop(0,tint+'F7');burn.addColorStop(.50,tint+'E9');burn.addColorStop(1,tint+'00')
 if(rail)block(burn,0,0,750,1254)
 else{
  const fade=g.createLinearGradient(112,0,452,0)
  fade.addColorStop(0,tint+'00');fade.addColorStop(.56,tint+'A2')
  fade.addColorStop(1,tint+'E7')
  g.save()
  const veil=document.createElement('canvas');veil.width=veil.height=1254
  const ctx=veil.getContext('2d')
  ctx.fillStyle=fade;ctx.fillRect(0,0,1254,1254)
  ctx.globalCompositeOperation='destination-in'
  ctx.fillStyle=burn;ctx.fillRect(0,0,1254,1254)
  g.drawImage(veil,0,0);g.restore()
 }
 const [a,b]=namePair(row.head,v.noun)
 if(rail){
  type(a,66,402,139,432,spot,true);type(b,66,555,137,432,main,true)
  railLines(row.sub).forEach((line,i)=>type(line,69,720+i*79,68,410,main,true))
 }else{
  const start=363,end=1180
  const family=' "Microsoft YaHei",sans-serif'
  g.font='bold 130px'+family
  const px=Math.min(130,Math.floor((end-start)*130/Math.max(1,g.measureText(row.head).width)))
  g.font='bold '+px+'px'+family;g.textBaseline='middle'
  const x=end-g.measureText(row.head).width
  g.fillStyle=spot;g.fillText(a,x,131);g.fillStyle=main;g.fillText(b,x+g.measureText(a).width,131)
  g.save();g.textAlign='right'
  type(row.sub,end,253,69,end-start,main,true);g.restore()
 }
 const frame=placement(s,rail?[516,65,675,1085]:[67,326,1120,838])
 if(!flat)frame.y=1150-frame.h
 const color=s.brightness>170&&light>178?'#223331':s.brightness<105&&light<118?'#fff5df':null
 if(color){
  g.save();g.translate(frame.x+frame.w/2,frame.y+frame.h/2);g.scale(frame.w,frame.h)
  const z=g.createRadialGradient(0,0,.15,0,0,.9)
  z.addColorStop(0,color+'55');z.addColorStop(1,color+'00');g.fillStyle=z;g.fillRect(-1,-1,2,2);g.restore()
 }
 shadow(g,s,frame,v,v.light,true)
 return cv.toDataURL()
}

// Preserve the original camera angle. The entire subject shares one transform.
export function composition21(aspect,view,support){
 const rail=aspect<.83&&view!=='separate'
 return {rail,area:rail?[496,162,666,972]:[95,380,1064,761],
  supported:view!=='separate'&&support!=='none'}
}
function onLocation(im,bg,board,row,box){
 const v=board.campaign.visual,{cv,g,block,type,fit,ink,accent,scene}=art(board.sales)
 const subject=bg&&extract(im,false,true,{open:/架|框/.test(board.item?.category||'')})
 const {rail,area,supported}=composition21(subject?.aspect||box.w/box.h,v.view,v.support)
 const solid=!subject||!supported
 if(!solid){
  scene(bg,0,0,1254,1254)
  const light=subject.brightness>189
  if(light)block(/透明|半透|透白|磨砂/.test(board.campaign.facts)?'#fffbf563':'#19282730',0,0,1254,1254)
  const veil=g.createLinearGradient(0,0,...(rail?[702,0]:[0,502]))
  veil.addColorStop(0,'#fffaf4f8');veil.addColorStop(.56,'#fffaf4d9');veil.addColorStop(1,'#fffaf400')
  block(veil,0,0,1254,1254)
  const frame=placement(subject,area)
  if(!rail)frame.y=Math.min(1140-frame.h,area[1]+(area[3]-frame.h)*.64)
  shadow(g,subject,frame,v,v.light,true)
 }else{
  // Closed silhouettes, floating parts and print: retain the uncut photograph.
  block('#ffffff',0,0,1254,1254)
  const shade=g.createLinearGradient(0,0,1254,90)
  const [left,right]=titleTones(ink,accent,board.sales?.paper)
  shade.addColorStop(0,left);shade.addColorStop(1,right)
  block(shade,0,0,1254,362)
  fit(im,box,98,415,1058,750)
  type(row.head,103,148,141,1044,'#ffffff',true)
  type(row.sub,109,272,68,1034,'#ffefd8',true)
  return cv.toDataURL()
 }
 const main=contrast(ink,'#fffaf4')>6?ink:'#142d27',highlight=contrast(accent,'#fffaf4')>4?accent:'#973c1d'
 if(rail){
  const [a,b]=namePair(row.head,v.noun)
  type(a,92,366,122,398,highlight,true)
  type(b,92,498,122,398,main,true)
  block(highlight,96,586,92,9)
  railLines(row.sub).forEach((t,k)=>type(t,95,672+k*72,58,394,main,true))
 }else{
  type(row.head,104,154,144,1038,main,true)
  block(highlight,110,250,9,62)
  type(row.sub,140,281,68,945,highlight,true)
 }
 return cv.toDataURL()
}

export function titleTones(ink,accent,paper){
 const safe=c=>/^#[0-9a-f]{6}$/i.test(c)&&contrast(c,'#ffefd8')>=4.5
 return [safe(ink)?ink:safe(paper)?paper:'#182a30',safe(accent)?accent:'#28423d']
}

// First and fourth commercial frames. The spread always uses the unmasked
// photograph. Never silently substitute it for a failed matte.
export function locationPlan24(aspect,slot,mode,silent=false){
 if(!(aspect>0&&Number.isFinite(aspect))||![0,3].includes(slot)||!['place24','spread24'].includes(mode))
  throw Error('原片入景仅用于首图和情境图')
 const story=slot===3,spread=mode==='spread24'
 const rail=spread?aspect<(story?.96:.82):!silent&&!story&&aspect<.76
 let area,photo=[0,0,1254,1254]
 if(spread){
  if(rail){
   const edge=story?543:486
   photo=[story?1254-edge:0,0,edge,1254];area=[story?37:edge+37,64,1254-edge-82,1126]
  }else{
   const edge=story?488:399
   photo=[0,story?1254-edge:0,1254,edge];area=[58,story?27:edge+27,1138,1254-edge-75]
  }
 }else if(silent)area=story?[136,217,982,879]:[64,114,1126,1020]
 else if(rail)area=[514,90,688,1037]
 else if(story)area=[119,145,1016,768]
 else area=[64,347,1126,783]
 return {story,spread,rail,area,photo}
}

// Some studio shots contain a soft grey shadow already baked onto the white
// floor. Preserve its density on the new surface, only below a steep, dark
// contact edge. Flat pale plastic, feet and enclosed white marks stay intact.
export function floorMatte24(p,w,h,brightness=200){
 const edge=new Int32Array(w),dark=offset=>Math.min(p[offset],p[offset+1],p[offset+2])
 const black=brightness<105,limit=black?96:129,tint=black?17:24
 const floor=Math.floor(h*.56),depth=Math.max(8,Math.round(h*.14))
 let ramps=0
 for(let x=0;x<w;x++){
  let first=0,pale=0,mid=0
  for(let y=h-1;y>=floor;y--){
   const k=4*(w*y+x)
   if(!p[k+3])continue
   const v=dark(k)
   if(v<limit||Math.max(p[k],p[k+1],p[k+2])-v>tint){
    if(first&&first-y<=depth&&pale>=(black?2:3)&&mid>=(black?1:3)&&v<165){
     edge[x]=y
     ramps++
    }
    break
   }
   if(!first)first=y
   if(v>217)pale++
   else if(v<208)mid++
  }
 }
 if(ramps<w*.14)return 0
 let n=0
 for(let x=0;x<w;x++){
  // Bound the search to the bottom-connected ramp. A light object often
  // has a sharp return from the darkest contact patch to its body colour.
  let first=h-1
  while(first>=floor&&p[4*(w*first+x)+3]<110)first--
  if(first<floor)continue
  const low=y=>dark(4*(w*y+x))
  if(!black&&!edge[x]&&low(first)<216)continue
  if(!black&&low(first)>215){
   const d=Math.max(1,Math.round(h*.003))
   let rise=14,fall=7,up=0,down=0
   for(let y=first-d;y>=Math.max(floor,first-depth);y--){
    const above=low(y-d),below=low(y+d)
    if(above-below>rise&&below<205){up=y;rise=above-below}
    if(below-above>fall&&above<222&&below>218){down=y;fall=below-above}
    if(above<40)break
   }
   edge[x]=up||edge[x]||down
  }
  if(black&&!edge[x])edge[x]=Math.max(floor,first-depth)
 }
 if(!black){
  // Bridge short breaks in a continuous shadow. Require multiple neighbouring
  // columns on both sides, and never extrapolate beyond a supported contour.
  const line=edge.slice()
  let last=-1
  for(let x=0;x<w;x++){
   if(!line[x])continue
   const peers=Array.from(line.subarray(Math.max(0,x-5),x+6)).filter(y=>y&&Math.abs(y-line[x])<14)
   if(peers.length<6)continue
   if(last>=0&&x-last<w*.074&&Math.abs(line[x]-line[last])<=3*(x-last)){
    for(let k=last+1;k<x;k++)edge[k]=Math.round(line[last]+(line[x]-line[last])*(k-last)/(x-last))
   }
   last=x
  }
 }
 for(let x=0;x<w;x++){
  if(!edge[x])continue
  let y0=edge[x]
  if(!black){
   const radius=Math.max(3,Math.round(w/100))
   const neighbors=Array.from(edge.subarray(Math.max(0,x-radius),x+radius+1)).filter(Boolean).sort((a,b)=>a-b)
   y0=neighbors[Math.floor(neighbors.length/2)]
  }
  // Smoothing estimates the contact position only. Require a local fade
  // through intermediate tones in this column before changing any pixels.
  // A pale sole or white trim beside a shadow must stay fully opaque.
  let start=-1,level=-1,steps=0,lo=255,hi=0
  for(let y=h-1;y>y0;y--){
   const k=4*(w*y+x),v=dark(k)
   if(!p[k+3])continue
   const color=Math.max(p[k],p[k+1],p[k+2])-v
   if(black?(v<limit||color>(v>180?64:tint)):(v<54||color>35)){y0=y;break}
   // Read the original white-matte tone even on antialiased edge pixels.
   const tone=255-(255-v)*p[k+3]/255
   if(start<0)start=level=p[k+3]<215?255:tone
   if(!black&&tone>level+18){y0=y;break}
   if(tone<=level-(level>244?.8:2)){level=tone;steps++}
   lo=Math.min(lo,v);hi=Math.max(hi,v)
  }
  if(start<200||steps<2||hi-lo<2||start-level<(lo>243?2:8))continue
  for(let y=h-1;y>y0;y--){
   const k=4*(w*y+x),v=dark(k)
   if(!p[k+3])continue
   p[k+3]=Math.round(p[k+3]*(255-v)/231)
   p[k]=31;p[k+1]=28;p[k+2]=24
   n++
  }
 }
 return n
}

// Deepen the occlusion immediately under a broad front-facing base.
// Use the original lower contour instead of an ellipse across open gaps.
function baseShadow24(g,mask,frame){
 const {width:w,height:h,data:p}=mask
 const lip=document.createElement('canvas')
 lip.width=lip.height=1254
 const layer=lip.getContext('2d')
 layer.fillStyle='#29190e'
 for(let x=0;x<w;x++){
  let y=h-1
  while(y>h*.9&&p[4*(y*w+x)+3]<218)y--
  if(y<=h*.9)continue
  layer.globalAlpha=.68*Math.exp(-(h-y)/(h*.041))
  layer.fillRect(frame.x+frame.w*x/w,frame.y+frame.h*y/h-3,frame.w/w+.5,9)
 }
 g.save()
 g.filter='blur(4px)'
 g.drawImage(lip,0,0)
 g.restore()
}

function photographicLayout(im,bg,board,row,box,slot,mode){
 const {cv,g,block,type,fit,ink,paper,accent,scene}=art(board.sales)
 const v=board.campaign?.visual||{}
 let subject
 if(mode==='place24'){
  if(!['desk','floor','flat'].includes(v.support)||!['front','high','overhead'].includes(v.view))
   throw Error('原片缺少可确认的承托面')
  const open=/架|框/.test(board.item?.category||'')
  subject=extract(im,false,true,{open,whiteEdge:!open&&v.series===25&&board.outline25})
  if(!subject)throw Error('未能确认商品的完整轮廓')
  // Feathering a very pale wall can open a notch at a white seam. Keep the
  // original rim on high-key solid subjects, without widening open frames.
  if(subject.brightness>222&&subject.coverage>.28&&!/架|框/.test(board.item?.category||''))
   subject=extract(im,false,false,v.series===25&&board.outline25?{whiteEdge:true}:null)||subject
 }
 const detail=slot===3&&mode==='spread24'&&row&&intersection(row.box,box,im.width,im.height)
 const {rail,story,spread,area,photo}=locationPlan24(subject?.aspect||(detail?detail.width/detail.height:box.w/box.h),slot,mode,!row)
 const [dark,deep]=titleTones(ink,accent,paper)
 const [px,py,pw,ph]=photo
 block('#fff',0,0,1254,1254)
 if(spread){
  // Keep the upper living area, not the empty middle of the support plane.
  const z=Math.max(pw/bg.width,ph/bg.height)*(story?1.24:1),sw=pw/z,sh=ph/z
  g.drawImage(bg,(bg.width-sw)*(story?.94:.76),(bg.height-sh)*.045,sw,sh,...photo)
  const region=detail&&crop22(row.box,im.width,im.height,area[2]/(area[3]-76))
  if(region){
   const [x,y,w,h]=area
   const [l,t,r,b]=row.box
   const z=Math.min(3.4,w/region.w,(h-76)/region.h)
   const sw=Math.min(im.width,w/z),sh=Math.min(im.height,(h-76)/z)
   const sx=Math.max(0,Math.min(im.width-sw,(l+r)*im.width/2000-sw/2))
   const sy=Math.max(0,Math.min(im.height-sh,(t+b)*im.height/2000-sh/2))
   fit(im,{x:sx,y:sy,w:sw,h:sh},x,y,w,h-76)
   block(dark,x+15,y+h-47,61,6)
   type('原片局部',x+91,y+h-45,35,199,dark,true)
  }else fit(im,box,...area)
 }else{
  scene(bg,...photo)
  const sample=(x,y,w,h)=>{
   const p=g.getImageData(x,y,w,h).data
   let s=0
   for(let j=0;j<p.length;j+=16)s+=.21*p[j]+.72*p[j+1]+.07*p[j+2]
   return s*16/p.length
  }
  const left=sample(88,536,336,306),right=sample(830,536,336,306)
  const light=lightOnSet(left,right,v.light)
  const frame=placement(subject,area)
  const flat=v.view==='overhead'||v.support==='flat'
  if(!flat)frame.y+=(area[3]-frame.h)*.18
  if(!flat){
   const cut=subject.img.getContext('2d')
   const mask=cut.getImageData(0,0,subject.width,subject.height)
   if(floorMatte24(mask.data,subject.width,subject.height,subject.brightness))cut.putImageData(mask,0,0)
   if(v.view==='front'&&subject.aspect>1.1)baseShadow24(g,mask,frame)
  }
  const luma=sample(Math.floor(frame.x),Math.floor(frame.y),Math.ceil(frame.w),Math.ceil(frame.h))
  if(subject.brightness>180&&luma>162)block('#18263236',...photo)
  if(subject.brightness<84&&luma<91)block('#fff3e12e',...photo)
  shadow(g,subject,frame,v,light,true)
 }
 if(!row)return cv.toDataURL()

 // Reserve a separate copy area. Keep scene props visible at the far edge.
 g.translate(px,py)
 const sub=row.sub||''
 const gradient=(coords,stops,rect)=>{
  const fill=g.createLinearGradient(...coords)
  for(const [k,color] of stops)fill.addColorStop(k,color)
  block(fill,...rect)
 }
 const stripe=contrast(accent,dark)>3?accent:'#ffda97'
 const body=(x,y,size,w)=>type(sub,x,y,size,w,'#fff6e9')
 if(rail){
  const x=spread?53:77,w=spread?pw-x-36:411
  if(spread)gradient([0,250,0,1254],[[0,dark+'00'],[.43,dark+'e6'],[1,dark]],[0,0,pw,ph])
  else gradient([0,0,518,0],[[0,dark+'f7'],[.76,dark+'df'],[1,dark+'00']],[0,0,518,1254])
  const lines=parts(row.head,Math.max(4,Math.ceil(row.head.length/2)))
  const y=spread?739:466
  const max=Math.max(...lines.map(s=>s.length))
  const size=Math.min(117,Math.floor(w/max))
  lines.forEach((s,j)=>type(s,x,y+(j-lines.length+1)*(size+14),size,w,'#fff',true))
  if(sub){
   block(stripe,x+5,y+101,88,9)
   railLines(sub).forEach((s,j)=>type(s,x+3,y+196+j*72,59,w,'#fff6e9'))
  }
 }else if(story&&!spread){
  gradient([0,917,0,1235],[[0,dark+'00'],[.38,dark+'e1'],[1,dark]],[0,917,1254,337])
  block(stripe,86,1035,9,133)
  type(row.head,127,sub?1060:1100,92,1040,'#fff',true)
  body(131,1160,56,1038)
 }else{
  const y=spread?ph*.41:140
  if(spread)gradient([0,0,pw,0],[[0,dark+'f8'],[.57,dark+'d0'],[1,deep+'12']],[0,0,pw,ph])
  else gradient([0,0,0,353],[[0,dark+'f3'],[.68,dark+'cd'],[1,dark+'00']],[0,0,1254,353])
  const w=spread?929:1068
  type(row.head,81,sub?y:y+38,story?111:138,w,'#fff',true)
  if(sub){
   block(stripe,91,y+82,10,58)
   body(125,y+112,66,w-28)
  }
 }
 return cv.toDataURL()
}

// All detail views use the original photo's coordinate system. The selected
// region always fits inside the viewport, including very wide handles.
export function crop22(box,w,h,ratio){
 if(!validRect(box)||!Number.isFinite(ratio)||ratio<=0||w<=0||h<=0)return null
 const [l,t,r,b]=box.map((v,k)=>v*(k%2?h:w)/1000)
 if(Math.min(r-l,b-t)<18)return null
 const width=Math.min(w,Math.max(r-l,(b-t)*ratio)*1.24)
 const height=Math.min(h,Math.max(b-t,(r-l)/ratio)*1.24)
 return {x:Math.max(0,Math.min(w-width,(l+r-width)/2)),y:Math.max(0,Math.min(h-height,(t+b-height)/2)),w:width,h:height}
}
export function labelLayer22(p,w,h,W,H){
 if(!p?.uncovered||p.uncovered!==true||!validRect(p.hand)||!validRect(p.target))return null
 const [l,t,r,b]=p.target,[x,y,a,z]=p.hand
 if(!(a+5<l||z+5<t||x>r+5||y>b+5))return null
 return patchBounds(p,w,h,W,H)
}
function buyerLayout(im,bg,board,row,box){
 const {cv,g,block,type,fit,scene,ink,accent,paper}=art(board.sales)
 const {slot,patch,feature}=board.buyerLayout,v=board.campaign.visual
 const [main,spot]=titleTones(ink,accent,paper)
 const grad=(x,y,X,Y,a,b)=>{const d=g.createLinearGradient(x,y,X,Y);d.addColorStop(0,a);d.addColorStop(1,b);return d}
 const soft=contrast(main,paper)>=5?paper:'#f6f3eb'
 const label=(s,x,y,width)=>{block(spot,x,y,width,65,7);type(s,x+18,y+32,39,width-36,'#fff',true)}
 const full=(x,y,width,height)=>fit(im,box,x,y,width,height)
 const zoom=(x,y,width,height)=>{
  const rect=crop22(row.box,im.width,im.height,width/height)
  if(!rect)throw Error('没有可用的原片局部')
  block('#fff',x,y,width,height)
  fit(im,rect,x,y,width,height)
 }
 if(slot===4&&board.buyerLayout.guide){
  block(soft,0,0,1254,1254)
  type(row.head,85,147,119,1084,main,true)
  type(row.sub,94,271,65,1070,spot,true)
  block('#fff',68,374,1118,548,19)
  const scale=Math.min(538/box.w,466/box.h)
  const x=96+(538-scale*box.w)/2,y=408+(466-scale*box.h)/2
  full(96,408,538,466)
  const [l,t,r,b]=row.box.map((n,k)=>n*(k%2?im.height:im.width)/1000)
  const left=x+scale*(l-box.x),top=y+scale*(t-box.y)
  g.save()
  g.beginPath();g.rect(77,379,563,524);g.clip()
  g.strokeStyle=spot;g.lineWidth=4;g.setLineDash([13,6])
  g.strokeRect(left,top,scale*(r-l),scale*(b-t));g.restore()
  block(soft,654,390,7,512)
  zoom(687,410,465,472)
  block(main,0,980,1254,274)
  type(row.fit,88,1101,65,1080,'#ffffff',true)
 }else if(feature&&slot===0){
  if(!bg)throw Error('广告缺少现场摄影')
  scene(bg,0,0,1254,1254)
  block(grad(0,120,0,460,'#101a22dd','#101a2200'),0,0,1254,466)
  label(feature.hero,91,77,Math.min(506,49+feature.hero.length*46))
  const parts=feature.tagline.split(/[，、,]/).filter(Boolean)
  if(parts.length===2){
   const n=parts.join('').length
   const size=Math.min(123,Math.floor(1050/(n+1)))
   type(parts[0]+'，',84,237,size,(parts[0].length+1)*size,'#fff',true)
   type(parts[1],84+(parts[0].length+1)*size,237,size,parts[1].length*size,'#ffda8f',true)
  }else type(feature.tagline,86,236,118,1080,'#ffffff',true)
  type(feature.fact,94,344,55,1050,'#ffffff')
 }else if(feature&&slot===4){
  block('#fff',0,0,1254,1254)
  block(soft,0,0,1254,333)
  type(row.head,92,136,110,1060,main,true)
  type(row.sub,99,254,65,1040,spot,true)
  const crop=crop22(row.box,im.width,im.height,1)
  if(!crop)throw Error('选购取景不明确')
  full(87,389,605,512)
  block(soft,728,413,417,422,24)
  zoom(733,419,407,411)
  type('实物局部',822,895,39,255,main,true)
  block(main,0,967,1254,287)
  type(feature.choice.fit,94,1099,69,1065,'#ffffff',true)
 }else if(slot===0){
  const subject=bg&&v.view!=='separate'&&v.support!=='none'&&extract(im,false,true,{open:/架|框/.test(board.item?.category||'')})
  if(subject){
   scene(bg,0,0,1254,1254)
   if(subject.brightness>192)block('#14273130',0,0,1254,1254)
   block(grad(0,275,0,505,'#fffcf3fa','#fffcf300'),0,0,1254,510)
   shadow(g,subject,placement(subject,[89,399,1076,760]),v,v.light,true)
  }else{
   block('#fff',0,0,1254,1254)
   block(grad(0,0,0,430,soft,'#ffffff'),0,0,1254,430)
   full(85,396,1084,765)
  }
  const [first,...rest]=row.sub.split(/[，。；、]/).filter(Boolean)
  const title=rest.length&&first.length>=3?first:row.head
  if(title===row.head){
   type(row.head,93,151,143,1066,main,true)
   type(row.sub,98,286,75,1058,spot,true)
  }else{
   label(row.head,95,81,Math.min(414,48+row.head.length*42))
   type(first+'，'+rest.join('，'),90,241,122,1073,main,true)
  }
 }else if(slot===1){
  block(soft,0,0,1254,1254)
  block(main,0,0,17,1254)
  type(row.head,98,155,124,1058,main,true)
  type(row.sub,105,281,65,1040,main)
  zoom(86,386,1082,777)
 }else if(slot===2){
  zoom(0,0,1254,862)
  block(main,0,863,1254,391)
  block('#f9d394',94,919,98,9)
  type(row.head,92,1006,100,1065,'#ffffff',true)
  type(row.sub,97,1126,61,1065,'#fff0d5')
 }else if(slot===3){
  if(!bg)throw Error('缺少使用场景')
  const coords=patch?labelLayer22(patch,im.width,im.height,bg.width,bg.height):null
  if(patch&&!coords)throw Error('标识与手部重叠或定位不可靠')
  if(v.photo===23&&(feature||board.buyerLayout.caption)){
   // Preserve the whole square, including hands at either side. No second product inset.
   const side=1062,x=(1254-side)/2
   block(soft,0,0,1254,1254)
   g.drawImage(bg,x,0,side,side)
   if(coords){
    const d=coords.d.map((n,k)=>n*side/(k%2?bg.height:bg.width))
    g.drawImage(im,...coords.s,d[0]+x,d[1],d[2],d[3])
   }
   block(main,0,side,1254,1254-side)
   block('#f9d394',96,1109,8,98)
   type(row.head,135,1123,78,1015,'#fff',true)
   type(row.sub,139,1206,47,1012,'#fff2de')
   return cv.toDataURL()
  }
  if(board.buyerLayout.caption){
   // Reserve a separate column: no type touches the hand or product.
   block(main,0,0,1254,1254)
   g.drawImage(bg,0,0,940,940)
   if(coords){
    const d=coords.d.map((n,k)=>n*940/(k%2?bg.height:bg.width))
    g.drawImage(im,...coords.s,...d)
   }
   block('#fff',940,0,314,940)
   full(960,315,274,302)
   type('原片对照',1005,683,36,196,main,true)
   type(row.head,95,1021,83,1060,'#fff',true)
   type(row.sub,99,1140,56,1056,'#fff2de')
   return cv.toDataURL()
  }
  g.drawImage(bg,0,0,1254,1254)
  if(coords){
   const d=coords.d.map((n,k)=>n*1254/(k%2?bg.height:bg.width))
   g.drawImage(im,...coords.s,...d)
  }
  block(grad(0,0,0,371,'#101b20dc','#101b2000'),0,0,1254,380)
  type(row.head,95,136,106,1032,'#ffffff',true)
  type(row.sub,100,240,60,1042,'#fff5e4')
  if(feature){
   block('#fff',863,860,320,319,12)
   full(880,873,286,220)
   type('原片对照',925,1131,39,242,main,true)
  }
 }else if(slot===4){
  block(soft,0,0,1254,1254)
  type(row.head,88,158,116,1072,main,true)
  block('#fff',74,277,1106,624,16)
  full(91,315,573,540)
  block('#e1e1dc',672,352,3,474)
  zoom(695,358,465,454)
  type('原图局部',823,845,34,212,main,true)
  block(main,0,961,1254,293)
  type(row.sub,91,1090,69,1072,'#fff',true)
 }else throw Error('不支持的买家问题图位')
 return cv.toDataURL()
}

// Layout geometry is measured on the real cutout. The title and the measured
// subject occupy disjoint rectangles, including after a portrait line break.
export function planRoom27(aspect,slot){
 if(!Number.isFinite(aspect)||aspect<.147||aspect>6.6||![0,3].includes(slot))
  throw Error('主体比例或场景图位不支持重建')
 const hero=slot===0,side=aspect<(hero?.78:.86)
 if(side)return {side,hero,area:hero?[535,98,650,1040]:[72,123,628,966],
   text:hero?[70,243,433,488]:[735,367,452,481]}
 if(hero)return {side,hero,area:[65,349,1124,817],text:[76,56,1094,249]}
 return {side,hero,area:[91,175,1072,702],text:[83,917,1086,252]}
}

// Only the supporting surface, never the product itself, receives relighting.
function shadowField27(g,frame,v,light){
 const {x,y,w,h}=frame
 const side=light==='left'?1:light==='right'?-1:0
 const flat=v.view==='overhead'||v.support==='flat'
 g.save()
 g.translate(x+w*(.5+.032*side),flat?y+h*.55:y+h*.963)
 g.scale(w*.63,flat?h*.63:Math.max(47,h*.105))
 const glow=g.createRadialGradient(0,0,0,0,0,1)
 glow.addColorStop(0,flat?'#291f171c':'#291f1740')
 glow.addColorStop(.66,'#30201317')
 glow.addColorStop(1,'#291f1700')
 g.fillStyle=glow;g.fillRect(-1,-1,2,2)
 g.restore()
}
function readable27(g,box,orientation,ink){
 const [x,y,w,h]=box
 const p=g.getImageData(x,y,w,h).data
 let mean=0,n=0
 for(let k=0;k<p.length;k+=128){mean+=.2126*p[k]+.7152*p[k+1]+.0722*p[k+2];n++}
 const bright=mean/n>=151
 const tint=bright?'#fffaf2':ink
 const point={
  top:[0,0,0,y+h+141],bottom:[0,1254,0,y-141],
  left:[0,0,x+w+141,0],right:[1254,0,x-141,0]
 }[orientation]
 const grad=g.createLinearGradient(...point)
 grad.addColorStop(0,tint+'e5');grad.addColorStop(.46,tint+'d0')
 grad.addColorStop(.72,tint+'9b');grad.addColorStop(1,tint+'00')
 g.save()
 if(orientation==='top'||orientation==='bottom'){
  const plate=document.createElement('canvas');plate.width=plate.height=1254
  const t=plate.getContext('2d')
  t.fillStyle=grad;t.fillRect(0,0,1254,1254)
  const fade=t.createLinearGradient(0,0,1254,0)
  fade.addColorStop(0,'#fff');fade.addColorStop(.59,'#fff');fade.addColorStop(1,'#ffffff22')
  t.globalCompositeOperation='destination-in';t.fillStyle=fade;t.fillRect(0,0,1254,1254)
  g.drawImage(plate,0,0)
 }else{g.fillStyle=grad;g.fillRect(0,0,1254,1254)}
 g.restore()
 return bright
}
function roomType27(ctx,plan,row){
 const {type,ink,accent,paper,g}=ctx
 const [strong,second]=titleTones(ink,accent,paper)
 const {side,hero,text}=plan
 const [x,y,w,h]=text
 const bright=readable27(g,text,side?(hero?'left':'right'):(hero?'top':'bottom'),strong)
 const color=bright?strong:'#ffffff',minor=bright?second:'#fff2d6'
 if(!side){
  type(row.head,x,y+75,hero?131:109,w,color,true)
  type(row.sub,x+4,y+196,hero?68:64,w-6,minor,true)
  return
 }
 const lines=parts(row.head,Math.max(4,Math.ceil(row.head.length/2)))
 const sub=parts(row.sub,Math.max(7,Math.ceil(row.sub.length/2)))
 const top=y+(h-lines.length*120-sub.length*75-24)/2
 lines.forEach((s,k)=>type(s,x,top+61+k*120,106,w,color,true))
 sub.forEach((s,k)=>type(s,x+2,top+lines.length*120+59+k*75,59,w-5,minor,true))
}

function rebuildRoom27(im,bg,board,row){
 const v=board.campaign.visual,slot=board.rebuildSlot
 if(v.rebuild!==27||!['front','high','overhead'].includes(v.view)||
  !['desk','floor','flat'].includes(v.support)||!row.head||!row.sub)
  throw Error('机位与承托面缺少可验证的对应关系')
 const open=/架|框|网篮|通孔/.test(v.noun+' '+(board.item?.category||''))
 let subject=extract(im,false,true,{open,whiteEdge:!open})
 if(!subject||subject.coverage<.07)throw Error('缺少连续的原片主体轮廓')
 // A pure white product wall remains opaque. Only consider the floor
 // connected to the cutout's lower boundary, keeping the top rim intact.
 if(!open&&subject.brightness>221&&subject.coverage>.28)
  subject=extract(im,false,false,{whiteEdge:true})||subject
 const plan=planRoom27(subject.aspect,slot),frame=placement(subject,plan.area)
 if(Math.max(frame.w,frame.h)<(slot===0?656:565))throw Error('原片有效像素不足以展示细节')
 const ctx=art(board.sales,true),{g,cv,scene}=ctx
 scene(bg,0,0,1254,1254)
 const flat=v.support==='flat'||v.view==='overhead'
 if(!flat){
  const spare=Math.max(0,plan.area[3]-frame.h)
  frame.y=plan.area[1]+spare*(v.view==='high'?.73:.94)
 }
 const layer=subject.img.getContext('2d')
 const mask=layer.getImageData(0,0,subject.width,subject.height)
 if(!flat&&!open){
  if(floorMatte24(mask.data,mask.width,mask.height,subject.brightness))layer.putImageData(mask,0,0)
  baseShadow24(g,mask,frame)
 }
 if(!open)shadowField27(g,frame,v,v.light)
 if(!board.rebuildGuide)roomType27(ctx,plan,row)
 shadow(g,subject,frame,v,v.light,true)
 return cv.toDataURL()
}

// A complete square photograph without blurred duplicate panels. Estimate
// low-detail space in each corner and keep the copy away from hand boxes.
export function captionCorner27(pixels,w,h,hands=[],span=.52){
 const options=[]
 for(const left of [true,false])for(const bottom of [true,false]){
  const x=left?.063:.937-span,y=bottom?.767:.068
  const l=Math.floor(x*w),r=Math.ceil((x+span)*w)
  const a=Math.floor(y*h),b=Math.ceil((y+.162)*h)
  let sum=0,total=0,energy=0
  const intensity=k=>pixels[k]*.21+pixels[k+1]*.72+pixels[k+2]*.07
  for(let j=Math.max(1,a);j<b;j+=3)for(let i=Math.max(1,l);i<r;i+=3){
   const k=4*(j*w+i),y0=intensity(k)
   const edge=Math.abs(y0-intensity(k-4))+Math.abs(y0-intensity(k-4*w))
   energy+=Math.min(130,edge)**1.5
   sum+=y0;total++
  }
  const hand=hands.some(t=>validRect(t)&&x*1000<t[2]+14&&(x+span)*1000>t[0]-14&&y*1000<t[3]+14&&(y+.162)*1000>t[1]-14)
  if(!hand&&total)options.push({x,y,light:sum/total,price:energy/total+(bottom?0:3)})
 }
 return options.sort((a,b)=>a.price-b.price)[0]
}
function rebuildStory27(im,photo,board,row){
 const {cv,g,type,ink,accent,paper}=art(board.sales,true)
 if(board.rebuildSlot!==3||board.campaign.visual.rebuild!==27||Math.abs(photo.width/photo.height-1)>.025)
  throw Error('使用实景需要完整方图')
 const [dark]=titleTones(ink,accent,paper)
 const scale=1254/Math.max(photo.width,photo.height)
 const width=photo.width*scale,height=photo.height*scale
 g.fillStyle=dark;g.fillRect(0,0,1254,1254)
 g.drawImage(photo,(1254-width)/2,(1254-height)/2,width,height)
 const span=Math.max(.388,Math.min(.56,Math.max(row.head.length*91,row.sub.length*51)/1254))
 const pos=captionCorner27(g.getImageData(0,0,1254,1254).data,1254,1254,board.storyHands||[],span)
 if(!pos)throw Error('文字可能遮挡手部，暂停使用该候选')
 const x=pos.x*1254,y=pos.y*1254,w=span*1254
 const light=pos.light>156
 const tone=light?'#fffcf5':dark
 g.save();g.translate(x+w*.5,y+100);g.scale(w/2+216,265)
 const fade=g.createRadialGradient(0,0,.04,0,0,1)
 fade.addColorStop(0,tone+'f6');fade.addColorStop(.55,tone+'e6');fade.addColorStop(1,tone+'00')
 g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
 type(row.head,x,y+52,93,w,light?dark:'#ffffff',true)
 type(row.sub,x+2,y+152,53,w-4,light?dark:'#fff0cf',true)
 return cv.toDataURL()
}

// A full photograph avoids the edge assumptions of a white-on-white matte.
// The uncut object has its own neutral field, distinct from the copy scene.
function proofHero27(im,box,bg,board,row){
 if(board.rebuildSlot!==0||board.campaign.visual?.rebuild!==27||!(box.w>72&&box.h>72))
  throw Error('原片无完整展示区域')
 const {cv,g,scene,block,fit,type,ink,accent,paper}=art(board.sales,true)
 const [main,emphasis]=titleTones(ink,accent,paper)
 const side=box.h>box.w*1.31
 const margin=Math.max(10,Math.round(Math.min(box.w,box.h)*.055))
 const x=Math.max(0,box.x-margin),y=Math.max(0,box.y-margin)
 const rect={x,y,w:Math.min(im.width,box.x+box.w+margin)-x,h:Math.min(im.height,box.y+box.h+margin)-y}
 block('#fff',0,0,1254,1254)
 const width=side?521:1254,height=side?1254:372
 if(bg)scene(bg,0,0,width,height)
 else block(main,0,0,width,height)
 const fade=g.createLinearGradient(0,0,side?0:1254,side?1254:0)
 fade.addColorStop(0,main+'ed');fade.addColorStop(.54,main+'dd');fade.addColorStop(1,main+'46')
 g.fillStyle=fade;g.fillRect(0,0,width,height)
 const tone=contrast(main,'#fff1db')>4.5?'#fff1db':'#fff'
 const stripe=contrast(main,emphasis)>3.5?emphasis:tone
 if(side){
  fit(im,rect,530,27,715,1200)
  const h=parts(row.head,4),s=parts(row.sub,7)
  const top=(1254-h.length*124-s.length*72-55)/2
  block(stripe,60,top-36,74,10)
  h.forEach((line,i)=>type(line,55,top+63+i*124,114,427,'#fff',true))
  s.forEach((line,i)=>type(line,58,top+78+h.length*124+i*72,62,420,tone))
 }else{
  fit(im,rect,41,383,1172,858)
  block(stripe,85,51,89,10)
  type(row.head,75,157,136,1095,'#fff',true)
  type(row.sub,82,285,68,1090,tone)
 }
 return cv.toDataURL()
}


// Only adjust partially covered edge pixels near a confirmed exterior.
// White paint and the interior of every label stay opaque.
export function edge28(data,w,h,light=false){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8||data.length!==4*w*h)throw Error('实物轮廓范围不符')
 const src=data.slice(),stride=w*4
 const across=(op,cl)=>op>238&&cl<21
 let changes=0
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const k=(y*w+x)*4,a=src[k+3]
  const east=src[k+11],west=src[k-5],up=src[k+3-2*stride],down=src[k+3+2*stride]
  const off=across(east,west)?8:across(west,east)?-8:across(up,down)?-2*stride:across(down,up)?2*stride:0
  if(!off)continue
  const l=k+off
  if(light){
   if(Math.min(src[l],src[l+1],src[l+2])<208||Math.max(src[l],src[l+1],src[l+2])-Math.min(src[l],src[l+1],src[l+2])>20)continue
   const tangent=Math.abs(off)===8?stride:4
   const a1=src[k-tangent+3],a2=src[k+tangent+3]
   if(Math.abs(a1-a2)>155||a===255&&Math.min(src[k],src[k+1],src[k+2])<210)continue
   const s=(2*a+2*a1+2*a2+src[k-2*tangent+3]+src[k+2*tangent+3])/8
   const alpha=Math.max(0,Math.min(255,Math.round((s-127.5)*1.34+127.5)))
   if(!a&&alpha>0)for(let c=0;c<3;c++)data[k+c]=src[l+c]
   if(alpha!==a){data[k+3]=alpha;changes++}
  }else if(a>0&&a<246){
   const floor=Math.min(src[l],src[l+1],src[l+2])
   if(floor>168)continue
   const coverage=(255-Math.min(src[k],src[k+1],src[k+2]))/(255-floor)
   if(coverage<.05||coverage>1||Math.abs(coverage-a/255)>.48)continue
   for(let c=0;c<3;c++){
    const recovered=255-(255-src[k+c])/coverage
    data[k+c]=Math.max(0,Math.min(255,Math.round(Math.max(src[l+c]-24,Math.min(src[l+c]+24,recovered)))))
   }
   data[k+3]=Math.round(255*coverage);changes++
  }
 }
 return changes
}

export function composition28(aspect,slot,side='left',shift=false){
 if(![0,3].includes(slot)||!Number.isFinite(aspect)||aspect<.14||aspect>7)throw Error('无法在此图位使用原片实景')
 const hero=slot===0,tall=aspect<(hero?.73:.91)
 if(tall){
  const onLeft=shift?side==='right':side!=='right'
  const area=hero?[onLeft?473:35,76,744,1116]:[onLeft?545:51,192,664,939]
  const copy=[onLeft?72:hero?814:757,hero?341:481,hero?374:425,435]
  return {area,copy,tall,hero}
 }
 if(shift){
  const right=side==='right'
  return hero?{area:[57,107,1140,837],copy:[88,975,1075,216],tall,hero}:
   {area:[right?63:204,361,986,778],copy:[right?222:86,83,949,218],tall,hero}
 }
 if(hero)return {area:[53,310,1148,892],copy:[88,62,1075,222],tall,hero}
 return {area:[90,210,1074,749],copy:[95,982,1057,210],tall,hero}
}
function caption28(ctx,layout,row){
 const {g,type,ink,paper,accent}=ctx,[x,y,w,h]=layout.copy
 const [deep,bright]=titleTones(ink,accent,paper)
 const a=g.getImageData(x,y,w,h).data
 let total=0,n=0
 for(let k=0;k<a.length;k+=124){total+=.2126*a[k]+.7152*a[k+1]+.0722*a[k+2];n++}
 const pale=total/n>=151
 const fg=pale?deep:'#ffffff',minor=pale?bright:'#fff4d7'
 const main=parts(row.head,layout.tall?Math.max(4,Math.ceil(row.head.length/2)):10)
 const sub=parts(row.sub,layout.tall?Math.max(7,Math.ceil(row.sub.length/2)):16)
 const span=layout.tall?1:Math.min(1,Math.max(row.head.length*127,row.sub.length*65)/w+.045)
 const x0=x+w*span/2,y0=y+h/2
 g.save()
 g.translate(x0,y0);g.scale(w*span*.5+175,h*.5+(layout.tall?240:108))
 const mist=g.createRadialGradient(0,0,0,0,0,1),color=pale?'#fffaf0':deep
 mist.addColorStop(0,color+'ee');mist.addColorStop(.59,color+'cc');mist.addColorStop(1,color+'00')
 g.fillStyle=mist;g.fillRect(-1,-1,2,2);g.restore()
 const pitch=layout.tall?104:124,step=layout.tall?61:72,dy=y+(h-main.length*pitch-sub.length*step-14)*.5
 main.forEach((s,k)=>type(s,x,dy+pitch*(k+.52),pitch,w,fg,true))
 sub.forEach((s,k)=>type(s,x+2,dy+pitch*main.length+step*(k+.54)+16,step*.87,w-3,minor,true))
}

function scene28(im,bg,board,row){
 const v=board.campaign.visual,k=board.rebuildSlot
 if(v.lifestyle!==28||!['front','high','overhead'].includes(v.view)||!['desk','floor','flat'].includes(v.support))
  throw Error('实景机位或承托方式不能按原片落地')
 const open=/架|框|网篮|通孔/.test(v.noun+' '+(board.item?.category||''))
 let subject=extract(im,false,true,{open,whiteEdge:!open,track:true})
 if(!subject||subject.coverage<.048)throw Error('主体没有稳定的实物轮廓')
 if(!open&&subject.brightness>221&&subject.coverage>.28)
  subject=extract(im,false,false,{whiteEdge:true,track:true})||subject
 const ctx=art(board.sales,true)
 const {g,cv,scene}=ctx
 const comp=composition28(subject.aspect,k,board.daySide,board.dayShift===true)
 const frame=placement(subject,comp.area)
 if(Math.max(frame.w,frame.h)<(k===0?748:585))throw Error('原片有效区域不足')
 if(v.view!=='overhead'&&v.support!=='flat'){
  const spare=Math.max(0,comp.area[3]-frame.h)
  frame.y=comp.area[1]+spare*(v.view==='front'?.87:.65)
 }
 const layer=subject.img.getContext('2d'),mask=layer.getImageData(0,0,subject.width,subject.height)
 if(!open&&v.view!=='overhead'&&v.support!=='flat'){
  const n=floorMatte24(mask.data,mask.width,mask.height,subject.brightness)
  if(n&&subject.brightness<105)contact28(mask.data,mask.width,mask.height)
  if(subject.brightness>=185)tail28(mask.data,mask.width,mask.height,n)
 }
 apertures28(mask.data,mask.width,mask.height,subject.origin,board.holes28)
 edge28(mask.data,mask.width,mask.height,subject.brightness>=196)
 layer.putImageData(mask,0,0)
 scene(bg,0,0,1254,1254)
 // One contact shadow. No secondary cast across feet.
 if(!board.dayGuide)caption28(ctx,comp,row)
 shadow(g,subject,frame,v,v.light,true)
 return cv.toDataURL()
}

// A nearly white sweep under a tinted surface may extend past the end of
// the dark contact shadow. Continue only from a confirmed shadow patch,
// along a neutral fade to the exterior. Never flood into an enclosed label.
export function tail28(p,w,h,removed){
 if(removed<2*w||w<32||h<32||p.length!==4*w*h)return 0
 const margin=Math.max(3,Math.ceil(w*.046)),limit=Math.floor(h*.55)
 const base=new Int32Array(w)
 for(let x=0;x<w;x++){
  for(let y=h-1;y>=limit;y--){
   const k=4*(y*w+x)
   if(p[k]===31&&p[k+1]===28&&p[k+2]===24&&p[k+3]<120)base[x]=y
   else if(p[k+3]>155)break
  }
 }
 const boundary=base.slice()
 let n=0
 for(let x=0;x<w;x++){
  let support=0,near=0
  for(let i=Math.max(0,x-margin);i<=Math.min(w-1,x+margin);i++)if(base[i]){
   support++
   if(!near||Math.abs(i-x)<Math.abs(near-x))near=i
  }
  if(support<margin*.36)continue
  let end=-1,high=0,faint=0
  for(let y=h-1;y>=limit;y--){
   const k=4*(w*y+x)
   if(p[k+3]<35||p[k]===31&&p[k+1]===28&&p[k+2]===24&&p[k+3]<120)continue
   const lo=Math.min(p[k],p[k+1],p[k+2]),hi=Math.max(p[k],p[k+1],p[k+2])
   if(lo<211||hi-lo>6){end=y;break}
   if(!high)high=y
   if(lo>231)faint++
  }
  if(end<limit||faint<2||high-end>h*.2||Math.abs(base[near]-end)>h*.13)continue
  const l=4*((end-2)*w+x)
  if(p[l+3]<182||Math.max(p[l],p[l+1],p[l+2])-Math.min(p[l],p[l+1],p[l+2])<7)continue
  boundary[x]=end+1
  for(let y=high;y>end;y--){
   const k=4*(w*y+x)
   if(p[k+3]<35)continue
   p[k+3]=Math.round(p[k+3]*(255-Math.min(p[k],p[k+1],p[k+2]))/231)
   p[k]=31;p[k+1]=28;p[k+2]=24;n++
  }
 }
 for(let x=1;x<w-1;x++){
  if(!boundary[x]||!boundary[x-1]||!boundary[x+1])continue
  const local=Array.from(boundary.subarray(Math.max(0,x-4),x+5)).filter(Boolean).sort((a,b)=>a-b)
  if(local.length<6)continue
  const mid=local[Math.floor(local.length/2)]
  const center=boundary[x]
  const end=Math.max(center-4,Math.min(center,Math.round((boundary[x-1]+2*mid+boundary[x+1])/4)))-1
  if(end<limit)continue
  for(let y=center-1;y>end;y--){
   const k=4*(w*y+x)
   if(p[k+3]<35||Math.min(p[k],p[k+1],p[k+2])<211||Math.max(p[k],p[k+1],p[k+2])-Math.min(p[k],p[k+1],p[k+2])>6)continue
   p[k+3]=Math.round(p[k+3]*(255-Math.min(p[k],p[k+1],p[k+2]))/231)
   p[k]=31;p[k+1]=28;p[k+2]=24;n++
  }
 }
 // Smooth stair steps only along the boundary of the removed sweep.
 if(n){
  const q=p.slice(),radius=5
  for(let x=radius;x<w-radius;x++){
   const near=Array.from(boundary.subarray(x-radius,x+radius+1)).filter(Boolean).sort((a,b)=>a-b)
   if(near.length<5)continue
   const y0=near[Math.floor(near.length/2)]
   if(near.at(-1)-near[0]<3)continue
   if(base[x]>y0+4&&base[x]-y0<=18&&Math.abs(base[x-1]-base[x+1])<=3&&base[x-1]&&base[x+1]){
    const matte=i=>q[i]===31&&q[i+1]===28&&q[i+2]===24
    for(let y=base[x]-1;y>y0;y--){
     const k=4*(w*y+x),l=Math.min(q[k],q[k+1],q[k+2])
     if(!matte(k-4)||!matte(k+4)||l<105||Math.max(q[k],q[k+1],q[k+2])-l>32)break
     p[k+3]=Math.round((q[k-1]+q[k+7])/2)
     p[k]=31;p[k+1]=28;p[k+2]=24
    }
   }
   const start=Math.max(radius,y0-19),stop=Math.min(h-radius-1,y0+19)
   for(let y=start;y<=stop;y++){
    const k=(w*y+x)*4
    if(q[k+3]>130&&Math.min(q[k],q[k+1],q[k+2])<196)continue
    let inside=0
    for(const off of [-4*radius*w,-4*radius,4*radius]){
     if(q[k+off+3]>234&&q[k-off+3]<72){inside=k+off;break}
    }
    if(!inside)continue
    let a=0,hi=0,lo=0
    for(let j=y-radius;j<=y+radius;j++)for(let i=x-radius;i<=x+radius;i++){
     const v=q[(j*w+i)*4+3]
     a+=v>150?1:0
     if(v>234)hi++
     if(v<72)lo++
    }
    if(hi<15||lo<15)continue
    const alpha=Math.max(0,Math.min(255,Math.round(127.5+255*(a/121-.5)*4.3)))
    if(alpha>q[k+3]&&q[k+3]<130){
     const l=inside
     if(Math.min(q[l],q[l+1],q[l+2])<196)continue
     p[k]=q[l];p[k+1]=q[l+1];p[k+2]=q[l+2]
    }
    p[k+3]=alpha
   }
  }
 }
 return n
}

// Remove only enclosed traces of the original white backdrop. A visual
// annotation locates the hole, but never supplies a replacement silhouette.
export function apertures28(data,w,h,region,guide){
 if(!guide?.windows?.length||!Array.isArray(guide.protect)||!region||data.length!==w*h*4)return 0
 const [ox,oy,sw,sh]=region
 const panels=guide.windows.map(t=>t.box)
 const protect=guide.protect
 if(![...panels,...protect].every(b=>Array.isArray(b)&&b.length===4&&b.every(n=>Number.isInteger(n)&&n>=0&&n<=1000)&&b[0]<b[2]&&b[1]<b[3]))return 0
 const X=x=>(x+ox)*1000/sw,Y=y=>(y+oy)*1000/sh
 const seen=new Uint8Array(w*h),all=new Int32Array(w*h)
 const white=i=>data[4*i+3]>=120&&Math.min(data[4*i],data[4*i+1],data[4*i+2])>=156&&
  Math.max(data[4*i],data[4*i+1],data[4*i+2])-Math.min(data[4*i],data[4*i+1],data[4*i+2])<=60
 let n=0
 for(const [l,t,r,b] of panels){
  const x0=Math.max(0,Math.floor(l*sw/1000-ox)-2),x1=Math.min(w,r*sw/1000-ox+2)
  const y0=Math.max(0,Math.floor(t*sh/1000-oy)-2),y1=Math.min(h,b*sh/1000-oy+2)
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=y*w+x
   if(seen[i]||!white(i))continue
   let left=x,right=x,top=y,end=y,count=1,peak=0,border=0,tone=0,enclosed=true,shadow=0
   seen[i]=1;all[0]=i
   for(let a=0;a<count;a++){
    const k=all[a],v=Math.floor(k/w),u=k-v*w
    if(u===0||u===w-1||v===0||v===h-1){enclosed=false;continue}
    left=Math.min(left,u);top=Math.min(top,v);right=Math.max(right,u);end=Math.max(end,v)
    if(Math.min(data[4*k],data[4*k+1],data[4*k+2])>214)peak++
    for(const f of [k-w,k+w,k-1,k+1]){
     if(data[4*f+3]<120){enclosed=false;continue}
     if(!white(f)){
      border++;tone+=Math.min(data[4*f],data[4*f+1],data[4*f+2])
      for(let a=2;a<=8;a++){
       const j=k+(f-k)*a,s=4*j
       if(j<0||j>=w*h||Math.abs(j%w-u)>8||data[s+3]<120)break
       if(data[s+3]>220&&Math.max(data[s],data[s+1],data[s+2])<125){shadow++;break}
      }
      continue
     }
     if(!seen[f]){all[count++]=f;seen[f]=1}
    }
   }
   if(!enclosed||peak<count*.01||count<12||count>w*h*.047||!border||
    right-left<2||end-top<2||count<(right-left)*(end-top)*.22)continue
   const xL=X(left),xR=X(right),yT=Y(top),yB=Y(end)
   if((tone/border>156||peak<count*.4)&&(shadow<=border*.5||xR-xL>36||yB-yT>55))continue
   if(!panels.some(([a,b,c,d])=>xL>=a-10&&xR<=c+10&&yT>=b-10&&yB<=d+10&&
      (xR-xL)*(yB-yT)>=(c-a)*(d-b)*.10)||
     protect.some(([a,b,c,d])=>xR>=a-2&&xL<=c+2&&yB>=b-2&&yT<=d+2))continue
   for(let a=0;a<count;a++){
    const k=all[a]
    const opaque=[k-w,k+w,k-1,k+1].some(f=>!seen[f])
    data[4*k+3]=opaque?Math.round((255-Math.min(data[4*k],data[4*k+1],data[4*k+2]))*.5):0
    n++
   }
  }
 }
 return n
}

// Blend only a neutral, steadily fading tail directly connected to an
// already detected contact shadow. Stop at coloured trim or a dark step.
export function contact28(p,w,h){
 let n=0
 for(let x=0;x<w;x++){
  let k0=-1
  for(let y=h-1;y>h*.73;y--){
   const k=4*(w*y+x)
   if(!p[k+3])continue
   if(p[k]!==31||p[k+1]!==28||p[k+2]!==24)break
   k0=y
  }
  if(k0<2)continue
  let prev=120
  for(let y=k0-1;y>=Math.max(k0-16,1);y--){
   const k=4*(w*y+x),lo=Math.min(p[k],p[k+1],p[k+2]),hi=Math.max(p[k],p[k+1],p[k+2])
   if(hi-lo>13||hi>prev+4||hi<38||p[k+3]<225)break
   prev=hi
   const ratio=Math.max(0,Math.min(1,(lo-32)/60))
   for(let c=0;c<3;c++)p[k+c]=Math.round(p[k+c]*(1-ratio)+[31,28,24][c]*ratio)
   p[k+3]=Math.round(p[k+3]*(1-ratio*(lo-24)/231))
   n++
  }
 }
 return n
}
