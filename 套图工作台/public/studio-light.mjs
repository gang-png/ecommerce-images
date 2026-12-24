import {parts} from './covers.mjs'
import {theme,contrast} from './selling.mjs'
const N=1254
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const channel=c=>c.slice(1).match(/../g).map(s=>parseInt(s,16))
const mix=(a,b,t)=>'#'+channel(a).map((v,i)=>Math.round(v*(1-t)+channel(b)[i]*t).toString(16).padStart(2,'0')).join('')
const lum=c=>channel(c).reduce((s,v,i)=>s+v*[.21,.72,.07][i],0)
function canvas(w=N,h=N){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true})
 g.imageSmoothingQuality='high'
 return g
}
// Extract an opaque subject from a verified white photograph. Interior colors stay in source space.
export function extract(im){
 const z=Math.min(1,2100/Math.max(im.width,im.height))
 const w=Math.round(im.width*z),h=Math.round(im.height*z),g=canvas(w,h)
 g.drawImage(im,0,0,w,h)
 const data=g.getImageData(0,0,w,h),p=data.data,sz=w*h
 const d=new Uint8Array(sz),mask=new Uint8Array(sz),q=new Uint32Array(sz)
 for(let k=0;k<sz;k++)d[k]=255-Math.min(p[k*4],p[k*4+1],p[k*4+2])
 function fill(k,outer){
  let n=0,t=0,core=0
  const add=i=>{
   if(mask[i]||d[i]>(outer?6:3))return
   mask[i]=1;q[n++]=i;if(!d[i])core++
  }
  add(k)
  while(t<n){
   const j=q[t++]
   if(j%w)add(j-1)
   if(j%w!==w-1)add(j+1)
   if(j>=w)add(j-w)
   if(j<sz-w)add(j+w)
  }
  if(outer||n>Math.max(135,sz*.0009)&&core>n*.88){
   for(let i=0;i<n;i++){
    const j=q[i];p[4*j+3]=clamp((d[j]-2)*45,0,255)
   }
  }
 }
 fill(0,true)
 for(let i=0;i<sz;i++)if(!mask[i]&&!d[i])fill(i,false)
 let lo=w,hi=0,top=h,bottom=0,total=0,count=0
 const xs=new Uint32Array(w),ys=new Uint32Array(h)
 for(let k=0;k<sz;k++){
  if(!p[4*k+3]||d[k]<8)continue
  const x=k%w,y=Math.floor(k/w)
  xs[x]++;ys[y]++
  if(d[k]>=14){total+=p[4*k]*.21+p[4*k+1]*.72+p[4*k+2]*.07;count++}
 }
 for(let x=0;x<w;x++)if(xs[x]>1){lo=Math.min(lo,x);hi=x}
 for(let y=0;y<h;y++)if(ys[y]>1){top=Math.min(top,y);bottom=y}
 if(hi-lo<35||bottom-top<35||count<sz*.001)return null
 g.putImageData(data,0,0)
 lo=Math.max(0,lo-5);top=Math.max(0,top-5)
 const sw=Math.min(w,hi+6)-lo,sh=Math.min(h,bottom+6)-top
 const cut=canvas(sw,sh)
 cut.drawImage(g.canvas,lo,top,sw,sh,0,0,sw,sh)
 return {img:cut.canvas,width:sw,height:sh,brightness:total/count,aspect:sw/sh}
}
export function framing(aspect,variant,words){
 const side=aspect<.73&&(variant!==1||aspect<.56)&&words<=9
 if(side)return {side,area:[517,70,693,1112],align:'left'}
 if(variant===2)return {side,area:[56,53,1142,819],align:'left'}
 return {side,area:[55,361,1144,820],align:variant===1?'center':'left'}
}
function wash(g,c,x,y,w,h,alpha){
 g.save();g.translate(x,y);g.scale(w,h)
 const z=g.createRadialGradient(0,0,0,0,0,1)
 z.addColorStop(0,c);z.addColorStop(1,c+'00')
 g.globalAlpha=alpha;g.fillStyle=z;g.fillRect(-1,-1,2,2);g.restore()
}
export function placement(subject,area){
 const [a,b,c,d]=area
 const scale=Math.min(c/subject.width,d/subject.height,3.3)
 const w=subject.width*scale,h=subject.height*scale
 return {x:a+(c-w)/2,y:b+(d-h)/2,w,h}
}
export function shadow(g,subject,frame,v,light,contact=false){
 const {x,y,w,h}=frame,dir=light==='right'?-1:light==='left'?1:0
 const flat=v.view==='overhead'||v.support==='flat'
 if(v.support!=='none'&&v.view!=='separate'){
  const cast=canvas()
  cast.drawImage(subject.img,x,y,w,h)
  cast.globalCompositeOperation='source-in'
  cast.fillStyle='#271811';cast.fillRect(0,0,N,N)
  g.save()
  if(contact&&v.view==='high'&&!flat){
   for(const [blur,dx,dy,alpha] of [[20,18,21,.23],[5,3,6,.31]]){
    g.filter='blur('+blur+'px)';g.globalAlpha=alpha;g.drawImage(cast.canvas,dx*dir,dy)
   }
  }else if(flat){
   for(const [blur,dx,dy,alpha] of [[24,16,25,.19],[5,4,7,.24]]){
    g.filter='blur('+blur+'px)';g.globalAlpha=alpha;g.drawImage(cast.canvas,dx*dir,dy)
   }
  }else{
   // Mirror the real silhouette at the bottom plane and compress it along the light vector.
   const baseline=y+h-Math.min(10,h*.014)
   const projection=canvas()
   projection.translate(0,baseline);projection.transform(1,0,-dir*.15,-.075,0,0)
   projection.drawImage(cast.canvas,0,-baseline)
   g.filter='blur(15px)';g.globalAlpha=.24;g.drawImage(projection.canvas,0,0)
   g.filter='none';g.globalAlpha=1
   wash(g,'#291907',x+w*.5+dir*w*.065,baseline+3,w*.62,Math.max(17,h*.04),.25)
   // Read contact intervals from the actual lower outline, including narrow feet.
   const strip=cast.getImageData(0,Math.floor(baseline)-Math.ceil(h*.045),N,Math.ceil(h*.045)+10)
   let left=-1
   for(let k=0;k<N;k++){
    let hit=false
    for(let t=0;t<strip.height;t++)if(strip.data[4*(t*N+k)+3]>210){hit=true;break}
    if(hit&&left<0)left=k
    if(!hit&&left>=0){
     if(k-left>3)wash(g,'#211612',(left+k)/2,baseline-2,Math.max(12,(k-left)*.73),Math.max(6,h*.015),.41)
     left=-1
    }
   }
  }
  g.restore()
 }
 g.drawImage(subject.img,x,y,w,h)
}
function write(g,s,x,y,size,max,c,face,bold=true){
 const font=n=>(bold?'bold ':'')+n+'px '+face
 g.font=font(size)
 const px=Math.floor(Math.min(size,size*max/Math.max(1,g.measureText(s).width)))
 g.font=font(px);g.textBaseline='middle';g.fillStyle=c
 g.fillText(s,x,y,max)
}
export function heroArt(subject,idea,index,board){
 const g=canvas(),v=board.campaign.visual
 const [head,sub]=idea.plan[0],t=theme(board.sales)
 const {side,area,align}=framing(subject.aspect,index,head.length)
 const frame=placement(subject,area)
 const bright=subject.brightness>179
 const ink=lum(t.ink)<165?t.ink:t.paper,light=lum(t.paper)>170?t.paper:'#fff8ef'
 const accent=t.accent===ink?'#C46B36':t.accent
 const base=bright?mix(ink,accent,.24):mix(light,accent,.14)
 const dark=bright&&(index!==1||side)
 const start=dark?mix(base,'#182233',.45):mix(light,'#ffffff',.52)
 const end=dark?mix(base,'#8c959c',.42):mix(light,index===1?ink:accent,bright?.39:.20)
 const bg=g.createLinearGradient(v.light==='right'?N:0,0,v.light==='right'?0:N,N)
 bg.addColorStop(0,start);bg.addColorStop(.61,mix(start,end,.58));bg.addColorStop(1,end)
 g.fillStyle=bg;g.fillRect(0,0,N,N)
 const {x,y,w,h}=frame
 wash(g,dark?'#ffeaca':bright?ink:'#fffcf4',x+w*.53,y+h*.5,w*.86,h*.87,dark?.19:bright?.13:.7)
 // Soft window light is kept entirely behind the photographic cutout.
 g.save();g.globalAlpha=dark?.065:.23;g.translate(627,627);g.rotate(v.light==='right'?.58:-.58)
 for(const k of [-725,-476,552]){
  const grad=g.createLinearGradient(k,0,k+164,0)
  grad.addColorStop(0,'#ffffff00');grad.addColorStop(.35,'#ffffff');grad.addColorStop(.79,'#ffffff');grad.addColorStop(1,'#ffffff00')
  g.fillStyle=grad;g.fillRect(k,-970,164,1940)
 }
 g.restore()
 shadow(g,subject,frame,v,v.light)
 const fg=dark?'#fffdf6':contrast(ink,start)>4.5?ink:'#15232A'
 const highlight=dark?'#ffd393':contrast(accent,start)>3.5?accent:fg
 const sans='"Microsoft YaHei",sans-serif',face=t.type==='宋体'?'"SimSun",serif':sans
 g.textAlign=align
 if(side){
  const lines=parts(head,Math.max(4,Math.ceil(head.length/2)))
  const secondary=parts(sub,Math.max(6,Math.ceil(sub.length/2)))
  const ty=lines.length>1?390:455
  lines.forEach((s,i)=>write(g,s,101,ty+132*i,124,404,fg,face))
  const bar=ty+132*lines.length-22
  g.fillStyle=highlight;g.fillRect(105,bar,105,9)
  secondary.forEach((s,i)=>write(g,s,104,bar+84+74*i,59,407,fg,sans,false))
 }else{
  const bottom=index===2,center=index===1,tx=center?627:103,ty=bottom?968:167
  write(g,head,tx,ty,145,1048,fg,face)
  if(center)write(g,sub,tx,ty+129,65,1034,highlight,sans,false)
  else{
   g.fillStyle=highlight;g.fillRect(tx+3,ty+120,75,9)
   write(g,sub,tx+102,ty+122,65,945,fg,sans,false)
  }
 }
 return g.canvas.toDataURL()
}

// A separate proof, using the same two lines as the chosen cover. No text is baked into the plate.
export function featureCover(subject,bg,row,v,sales){
 fringe(subject)
 const g=canvas(),t=theme(sales)
 const bright=subject.brightness>174
 const tall=subject.aspect<.59
 const frame=placement(subject,tall?[545,73,620,1079]:[50,349,1154,805])
 const {h}=frame
 frame.y=tall?1156-h:Math.min(1161-h,762-h/2)
 // Use the empty support from the right of the master photo. Defocus distracting context.
 const sw=Math.min(bg.width,bg.height),sx=bg.width-sw
 g.filter='blur(7px)'
 g.drawImage(bg,sx,0,sw,sw,-22,-22,1298,1298)
 g.filter='none'
 const key=bright?'#18202c':'#fffaf0'
 const start=tall?g.createLinearGradient(0,0,N,0):g.createLinearGradient(0,0,0,N)
 start.addColorStop(0,key+'fa');start.addColorStop(tall?.34:.22,key+'dc')
 start.addColorStop(tall?.70:.5,key+'26');start.addColorStop(1,key+'08')
 g.fillStyle=start;g.fillRect(0,0,N,N)
 const fg=bright?'#fffdf8':contrast(t.ink,key)>5?t.ink:'#1a2427'
 const accent=bright?'#ffdc9b':contrast(t.accent,key)>4?t.accent:fg
 const sxLight=x=>{
  const pixels=g.getImageData(x,586,265,255).data
  let a=0
  for(let i=1;i<pixels.length;i+=32)a+=pixels[i]
  return a*32/pixels.length
 }
 const diff=sxLight(928)-sxLight(48)
 const light=tall||Math.abs(diff)<18?v.light:diff>0?'right':'left'
 shadow(g,subject,frame,v,light,true)
 const font='"Microsoft YaHei",sans-serif',face=t.type==='宋体'?'"SimSun",serif':font
 if(tall){
  const [a,b]=headlineLines(row.head)
  write(g,a,99,401,137,435,fg,face)
  if(b)write(g,b,99,540,137,435,fg,face)
  const bar=b?655:513
  g.fillStyle=accent;g.fillRect(103,bar,97,10)
  parts(row.sub,6).forEach((s,i)=>write(g,s,100,bar+89+80*i,65,420,fg,font,false))
 }else{
  g.textAlign='center'
  write(g,row.head,627,163,147,1065,fg,face)
  write(g,row.sub,627,299,72,1035,accent,font,false)
 }
 return g.canvas.toDataURL()
}
export function headlineLines(s){
 if(s.length<=3)return [s]
 const noun=s.match(/(垃圾桶|置物架|钥匙扣|纸巾盒|双肩包|收纳盒|收纳盘|煎锅|茶壶|挂带|背包|水杯)$/)?.[1]
 const cut=noun&&s.length-noun.length>=2&&s.length-noun.length<=5?s.length-noun.length:Math.ceil(s.length/2)
 return [s.slice(0,cut),s.slice(cut)]
}

// Remove connected neutral-white spill near a dark edge on the trial only.
// Stop at colored pixels, enclosed marks, hardware and broad light panels.
function fringe(subject){
 if(subject.brightness>164)return
 const {img,width:w,height:h}=subject,g=img.getContext('2d')
 const data=g.getImageData(0,0,w,h),p=data.data
 const near=new Uint8Array(w*h),queue=new Uint32Array(w*h)
 const reach=Math.min(26,Math.max(3,Math.round(Math.min(w,h)*.025)))
 let n=0
 for(let k=0;k<near.length;k++){
  if(!p[4*k+3]){near[k]=1;queue[n++]=k}
 }
 for(let t=0;t<n;t++){
  const k=queue[t]
  if(near[k]>reach)continue
  for(const j of [k-w,k+w,k-1,k+1]){
   if(j<0||j>=near.length||near[j]||Math.abs(j%w-k%w)>1)continue
   const i=4*j,lo=Math.min(p[i],p[i+1],p[i+2]),hi=Math.max(p[i],p[i+1],p[i+2])
   if(hi-lo>9||lo<155)continue
   near[j]=near[k]+1
   queue[n++]=j
  }
 }
 for(let k=0;k<near.length;k++){
  if(near[k]<2)continue
  const i=4*k,dist=near[k]-1
  let dark=false
  for(let a=1;a<=reach-dist+1&&!dark;a++){
   for(const j of [k+a,k-a,k+w*a,k-w*a]){
    if(Math.abs(j%w-k%w)>a)continue
    if(p[4*j+3]>245&&Math.max(p[4*j],p[4*j+1],p[4*j+2])<116){dark=true;break}
   }
  }
  if(!dark)continue
  const alpha=Math.max(.04,(255-Math.min(p[i],p[i+1],p[i+2]))/160)
  for(let j=i;j<i+3;j++)p[j]=255-(255-p[j])/alpha
  p[i+3]*=alpha
 }
 g.putImageData(data,0,0)
}

// Keep the original white field beneath the product. Emphasis falls on the differentiator.
export function retailTitle(head){
 const noun=head.match(/(斜挎包|双肩包|零钱包|收纳盒|厨房夹|垃圾桶|置物架|纸巾盒|手机壳|漱口杯|钥匙带|钥匙扣|拉杆包|旅行包|推车架|手柄架|平底锅|茶壶|托盘|煎锅|烤盘|支架|挂带|套装|三件套|套组)$/)?.[1]
 const cut=noun&&head.length-noun.length>=2?head.length-noun.length:Math.ceil(head.length/2)
 return [head.slice(0,cut),head.slice(cut)]
}
export function retailCover(im,box,idea,index,sales){
 const g=canvas(),t=theme(sales),[head,sub]=idea.plan[0],white='#ffffff'
 const aspect=box.w/box.h
 const ink=contrast(t.ink,white)>7?t.ink:'#14292E'
 const paper=lum(t.paper)>197?t.paper:mix(t.ink,white,.93)
 const accent=contrast(t.accent,paper)>4&&t.accent!==ink?t.accent:'#9B421B'
 const rail=aspect<.72&&(index!==1||aspect<.49)
 const bottom=!rail&&index===2
 const h=aspect>1.45?370:317
 const [a,b]=retailTitle(head)
 const area=rail?[502,58,700,1138]:[51,bottom?48:h,1152,1206-h]
 const z=Math.min(area[2]/box.w,area[3]/box.h,3.3)
 const w=box.w*z,ph=box.h*z,x=area[0]+(area[2]-w)/2,y=area[1]+(area[3]-ph)/2
 const fade=rail?g.createLinearGradient(0,0,x,0):g.createLinearGradient(0,bottom?N:0,0,bottom?y+ph:y)
 fade.addColorStop(0,mix(paper,accent,index===1?.035:.08))
 fade.addColorStop(.72,paper);fade.addColorStop(1,white)
 g.fillStyle=fade;g.fillRect(0,0,N,N)
 g.drawImage(im,box.x,box.y,box.w,box.h,x,y,w,ph)
 const font='"Microsoft YaHei",sans-serif'
 if(rail){
  const cy=index===0?292:395
  write(g,a,85,cy,133,423,index===2?ink:accent,font)
  write(g,b,85,cy+140,128,422,index===2?accent:ink,font)
  parts(sub,6).forEach((s,k)=>write(g,s,89,cy+286+81*k,65,402,ink,font,false))
 }else{
  const center=index===1
  const py=bottom?N-h+96:h*.395
  const max=1080
  g.font='bold 148px '+font
  const size=Math.floor(Math.min(148,max*148/Math.max(1,g.measureText(head).width)))
  g.font='bold '+size+'px '+font;g.textBaseline='middle'
  const left=center?(N-g.measureText(head).width)/2:91
  g.fillStyle=index===0?accent:ink;g.fillText(a,left,py)
  g.fillStyle=index===2?accent:ink;g.fillText(b,left+g.measureText(a).width,py)
  if(center)g.textAlign='center'
  write(g,sub,center?627:94,py+Math.max(117,size*.84),73,1066,center?accent:ink,font,false)
 }
 return g.canvas.toDataURL()
}
