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
// Estimate white spill only along the outer, connected boundary. A pale core
// (lettering, white hardware, soft fabric) is never sampled as a dark edge.
export function featherBoundary(p,w,h){
 const stride=4*w
 // A compressed white background can leave a six-pixel collar of near-white
 // blocks. Limit propagation to that collar, never through pale interior panels.
 const spill=new Uint8Array(w*h)
 const queue=new Uint32Array(w*h)
 let head=0,tail=0
 for(let i=0;i<spill.length;i++)if(!p[4*i+3])spill[i]=1
 function extend(i,layer){
  if(spill[i])return
  const k=i*4,d=255-Math.min(p[k],p[k+1],p[k+2])
  if(d>15)return
  spill[i]=layer;queue[tail++]=i
  const a=Math.min(p[k+3],Math.max(0,(d-7)*27))
  p[k+3]=a
 }
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x
  if(!spill[i]&&(spill[i-1]===1||spill[i+1]===1||spill[i-w]===1||spill[i+w]===1))extend(i,2)
 }
 while(head<tail){
  const i=queue[head++],layer=spill[i]+1
  if(layer>7)continue
  if(i%w)extend(i-1,layer)
  if(i%w!==w-1)extend(i+1,layer)
  if(i>=w)extend(i-w,layer)
  if(i<spill.length-w)extend(i+w,layer)
 }
 const band=new Uint8Array(w*h)
 for(let i=0;i<band.length;i++)if(!p[i*4+3])band[i]=1
 for(let pass=1;pass<=3;pass++){
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x
   if(band[i]||!(band[i-1]===pass||band[i+1]===pass||band[i-w]===pass||band[i+w]===pass))continue
   band[i]=pass+1
  }
 }
 const depth=k=>255-Math.min(p[k],p[k+1],p[k+2])
 const changes=[]
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x,k=i*4
  if(band[i]<2||band[i]>3)continue
  const d=depth(k)
  let core=d
  for(const step of [-4,4,stride,-stride]){
   if(band[i-step/4]!==band[i]-1)continue
   const m=k+step
   if(p[m+3]===255&&p[m+step+3]===255)core=Math.max(core,Math.min(depth(m),depth(m+step)))
  }
  if(core<36||d>=core*.96)continue
  // Invert the original white matte. Bound second-pixel changes to protect thin edges.
  const alpha=Math.min(p[k+3]/255,Math.max(band[i]===3?.64:.015,d/core))
  changes.push([k,alpha])
 }
 for(const [k,alpha]of changes){
  for(let j=0;j<3;j++)p[k+j]=255-(255-p[k+j])/alpha
  p[k+3]=Math.round(255*alpha)
 }
 // Suppress isolated JPEG flecks and soften stair steps without blurring the print.
 const alpha=new Uint8ClampedArray(w*h)
 for(let i=0;i<w*h;i++)alpha[i]=p[i*4+3]
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x,k=4*i
  if(!band[i]||!alpha[i])continue
  let mass=0,solid=0,dark=0
  for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
   const j=i+v*w+u
   mass+=alpha[j]
   if(alpha[j]>170)solid++
   if(depth(j*4)>25)dark++
  }
  if(solid<6||depth(k)<13&&dark>4&&mass<4000)p[k+3]=0
  else if(mass<5950&&(band[i]===2||alpha[i]<255))p[k+3]=Math.min(alpha[i],Math.max(0,(mass/25-73)*1.72))
 }
 return changes.length
}
// Long saturated straps and dark hardware often have a baked-in gray studio
// shadow. Recompute only the connected background. Leave enclosed marks intact.
export function liftBackdrop(p,w,h,queue){
 let vivid=0,dark=0,top=h,bottom=0,lo=w,hi=0,count=0
 const bytes=new Uint8Array(w*h)
 for(let i=0;i<bytes.length;i++){
  const k=i*4,a=Math.min(p[k],p[k+1],p[k+2]),b=Math.max(p[k],p[k+1],p[k+2])
  bytes[i]=255-a
  if(a>=155)continue
  if(b-a>95)vivid++
  if(b<110)dark++
  const y=Math.floor(i/w),x=i%w
  lo=Math.min(lo,x);hi=Math.max(hi,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
  count++
 }
 if(!count||hi-lo<3.4*(bottom-top)||vivid<count*.28||dark<count*.12)return false
 const seen=new Uint8Array(w*h)
 let n=0,head=0
 function mark(i){
  if(seen[i]||bytes[i]>88)return
  seen[i]=1;queue[n++]=i
  const k=i*4
  if(bytes[i]<54)p[k+3]=0
  else{
   const a=(bytes[i]-53)/36
   for(let j=0;j<3;j++)p[k+j]=255-(255-p[k+j])/Math.max(a,.45)
   p[k+3]=Math.round(255*a)
  }
 }
 for(let i=0;i<seen.length;i++)if(!p[i*4+3])mark(i)
 while(head<n){
  const i=queue[head++]
  if(i%w)mark(i-1)
  if(i%w<w-1)mark(i+1)
  if(i>=w)mark(i-w)
  if(i<seen.length-w)mark(i+w)
 }
 // Only neutral enclosed openings at the ends of a strap can be holes.
 // Protect the printed central webbing, even for a pure white label.
 const holes=[]
 for(let start=0;start<seen.length;start++){
  if(seen[start]||bytes[start]>33)continue
  const x=start%w
  if(x>lo+(hi-lo)*.175&&x<hi-(hi-lo)*.175)continue
  n=0;head=0
  let edge=0,deep=0,protectedArea=false
  const visit=j=>{
   if(bytes[j]>55){edge++;if(bytes[j]>105)deep++;return}
   if(seen[j])return
   const u=j%w
   if(u>lo+(hi-lo)*.20&&u<hi-(hi-lo)*.20)protectedArea=true
   seen[j]=1;queue[n++]=j
  }
  visit(start)
  while(head<n){
   const i=queue[head++]
   if(i%w)visit(i-1)
   if(i%w<w-1)visit(i+1)
   if(i>=w)visit(i-w)
   if(i<seen.length-w)visit(i+w)
  }
  if(!protectedArea&&n>(hi-lo)*(bottom-top)*.0015&&edge&&deep>=edge*.11){
   holes.push({left:x<(lo+hi)/2,pixels:queue.slice(0,n)})
  }
 }
 // A paired opening of comparable size is required. Ambiguous regions stay intact.
 if(holes.length===2&&holes[0].left!==holes[1].left){
  const ratio=holes[0].pixels.length/holes[1].pixels.length
  if(ratio>.5&&ratio<2)for(const hole of holes)for(const i of hole.pixels)p[4*i+3]=0
 }
 return true
}
// Large open frames can have multiple small, compressed white cut-outs.
// Keep this rule local to location composites and require a genuine open centre.
export function clearFrameWindows(p,regions){
 if(!regions.some(r=>r.large&&r.fraction>.95)||regions.length<3)return 0
 let removed=0
 for(const {pixels,fraction} of regions){
  if(fraction<.56)continue
  for(const i of pixels){p[i*4+3]=0;removed++}
 }
 return removed
}
export function softenRim(p,w,h){
 const alpha=new Uint8Array(w*h)
 for(let i=0;i<alpha.length;i++)alpha[i]=p[i*4+3]
 for(let i=w+1;i<alpha.length-w-1;i++){
  const k=i*4
  if(alpha[i]===0||Math.min(p[k],p[k+1],p[k+2])<198)continue
  const l=alpha[i-1],r=alpha[i+1],a=alpha[i-w],b=alpha[i+w]
  if(Math.min(l,r,a,b)>64)continue
  const value=(4*alpha[i]+a+b+l+r)/8
  p[k+3]=Math.round(value)
 }
}
// JPEG quantisation makes the very light outer edge of an opaque item
// alternate between foreground and background. Only adjust boundary alpha;
// protect dark features, fully enclosed marks and narrow isolated parts.
export function smoothWhiteEdge25(p,w,h){
 const r=Math.min(7,Math.floor(Math.min(w,h)/215))
 if(r<2)return 0
 const original=new Uint8Array(w*h)
 const stride=w+1,integral=new Uint32Array(stride*(h+1))
 for(let y=0;y<h;y++){
  let row=0
  for(let x=0;x<w;x++){
   original[y*w+x]=p[4*(y*w+x)+3]
   row+=original[y*w+x]
   integral[(y+1)*stride+x+1]=row+integral[y*stride+x+1]
  }
 }
 const side=2*r+1,full=255*side*side
 let changed=0
 for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
  const k=(y*w+x)*4
  if(Math.min(p[k],p[k+1],p[k+2])<225)continue
  const a=(y-r)*stride+x-r,b=a+side*stride
  const sum=integral[b+side]-integral[b]-integral[a+side]+integral[a]
  if(sum===0||sum===full)continue
  // Require a solid inside on one side and clear exterior on the other.
  let low=255,high=0
  for(const offset of [1,w,w+1,w-1]){
   const step=offset*r
   const l=original[y*w+x-step],u=original[y*w+x+step]
   low=Math.min(low,l,u);high=Math.max(high,l,u)
  }
  if(low>55||high<207||sum<full*.10||sum>full*.90)continue
  const value=Math.round(255*clamp(.5+(sum/full-.5)*side*.55,0,1))
  if(value!==p[k+3]){p[k+3]=value;changed++}
 }
 return changed
}
export function extract(im,proof=false,refine=false,matte=null){
 const z=Math.min(1,2100/Math.max(im.width,im.height))
 const w=Math.round(im.width*z),h=Math.round(im.height*z),g=canvas(w,h)
 g.drawImage(im,0,0,w,h)
 const data=g.getImageData(0,0,w,h),p=data.data,sz=w*h
 const d=new Uint8Array(sz),mask=new Uint8Array(sz),q=new Uint32Array(sz)
 for(let k=0;k<sz;k++)d[k]=255-Math.min(p[k*4],p[k*4+1],p[k*4+2])
 const windows=[]
 function fill(k,outer){
  let n=0,t=0,core=0
  const add=i=>{
   if(mask[i]||d[i]>(proof?10:outer?6:3))return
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
  if(matte?.open&&!outer&&n>sz*.00029&&core>n*.55)
   windows.push({large:n>sz*.08,fraction:core/n,pixels:q.slice(0,n)})
  if(outer||n>Math.max(135,sz*.0009)&&core>n*(proof?.50:.88)){
   for(let i=0;i<n;i++){
    const j=q[i];p[4*j+3]=proof?0:clamp((d[j]-2)*45,0,255)
   }
  }
 }
 fill(0,true)
 if(refine){
  for(let x=0;x<w;x++){fill(x,true);fill(sz-w+x,true)}
  for(let y=0;y<h;y++){fill(y*w,true);fill(y*w+w-1,true)}
 }
 for(let i=0;i<sz;i++)if(!mask[i]&&!d[i])fill(i,false)
 if(windows.length)clearFrameWindows(p,windows)
 if(refine){liftBackdrop(p,w,h,q);featherBoundary(p,w,h)}
 if(matte)softenRim(p,w,h)
 if(matte?.whiteEdge&&!matte.open){
  let visible=0,light=0
  for(let k=0;k<sz;k++)if(d[k]>=14&&p[k*4+3]>=100){
   visible++
   if(d[k]<82)light++
  }
  if(visible&&light/visible>.85)smoothWhiteEdge25(p,w,h)
 }
 let lo=w,hi=0,top=h,bottom=0,total=0,count=0
 const xs=new Uint32Array(w),ys=new Uint32Array(h)
 for(let k=0;k<sz;k++){
  if((refine?p[4*k+3]<100:!p[4*k+3])||d[k]<8)continue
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
 return {img:cut.canvas,...(matte?.track?{origin:[lo,top,w,h]}:{}),coverage:count/(sw*sh),width:sw,height:sh,brightness:total/count,aspect:sw/sh}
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
  let touchY
  if(contact&&v.calibrate===20){
   // Follow each contact patch, including gaps between feet and handles.
   const lip=canvas()
   const top=Math.max(0,Math.floor(y)),rows=Math.min(N-top,Math.ceil(h)+1)
   const mask=cast.getImageData(0,top,N,rows).data
   let heel=rows-1
   for(;heel>rows*.7;heel--){
    let n=0
    for(let u=0;u<N;u++)if(mask[4*(heel*N+u)+3]>195)n++
    if(n>=Math.max(2,w*.012))break
   }
   touchY=top+heel
   lip.fillStyle='#25190f'
   for(let u=Math.max(0,Math.floor(x));u<Math.min(N,x+w);u++){
    for(let t=heel;t>=0;t--){
     if(mask[(t*N+u)*4+3]<175)continue
     const gap=heel-t
     if(!flat&&gap>h*(v.view==='high'?.32:.11))break
     lip.globalAlpha=flat?.45:.75*Math.exp(-gap/(h*.09))
     lip.fillRect(u,top+t-3,1,7)
     break
    }
   }
   for(const [blur,dx,dy,opacity] of [[9,5,3,.6],[2,1,1,.82]]){
    g.filter='blur('+blur+'px)';g.globalAlpha=opacity
    g.drawImage(lip.canvas,dx*dir,dy)
   }
   g.filter='none';g.globalAlpha=1
  }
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
   const baseline=touchY??(y+h-Math.min(10,h*.014))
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
export function retailCover(im,box,idea,index,sales,noun){
 const g=canvas(),t=theme(sales),[head,sub]=idea.plan[0],white='#ffffff'
 const aspect=box.w/box.h
 const ink=contrast(t.ink,white)>7?t.ink:'#14292E'
 const paper=lum(t.paper)>197?t.paper:mix(t.ink,white,.93)
 const accent=contrast(t.accent,paper)>4&&t.accent!==ink?t.accent:'#9B421B'
 const rail=aspect<.72&&(index!==1||aspect<.49)
 const bottom=!rail&&index===2
 const h=aspect>1.45?370:317
 const [a,b]=namePair(head,noun)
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

// Preserve the product noun as a unit, including on very tall packshots.
export function namePair(head,noun){
 if(noun&&head.endsWith(noun)&&head.length>noun.length)return [head.slice(0,-noun.length),noun]
 return retailTitle(head)
}
export function shopCover(im,rect,subject,idea,index,board){
 const {visual:v}=board.campaign,t=theme(board.sales),[head,sub]=idea.plan[0]
 const guarded=v.calibrate===20
 // Thin, bright structures lose their feet against a dark matte. Preserve the native surround.
 if(!subject||index===1||(guarded&&subject.coverage<.32&&subject.brightness>160))
  return retailCover(im,rect,idea,index,board.sales,v.noun)
 const g=canvas(),side=subject.aspect<.77,wide=subject.aspect>2.2
 const bottom=index===2&&!side&&!wide
 const bright=subject.brightness>167
 const deep=lum(t.ink)<105?t.ink:'#173032'
 const base=lum(t.paper)>210?t.paper:'#F8F4EB'
 const dark=bright&&index===2
 const from=dark?mix(deep,'#141C28',.4):mix(base,'#ffffff',.56)
 const to=dark?mix(deep,'#92A6A2',.53):mix(base,deep,bright?.32:.12)
 const dir=v.light==='right'?-1:1
 const bg=g.createLinearGradient(dir===1?0:N,0,dir===1?N:0,N)
 bg.addColorStop(0,from);bg.addColorStop(1,to)
 g.fillStyle=bg;g.fillRect(0,0,N,N)
 const area=side?[480,52,737,1131]:wide?(guarded?[38,385,1178,795]:[38,377,1178,630]):[43,bottom?45:316,1168,876]
 const frame=placement(subject,area),{x,y,w,h}=frame
 // Diffuse light, cast and contact shadows are below the product layer.
 wash(g,dark?'#DBE2ED':bright?deep:'#FFFDF5',x+w*.52,y+h*.55,w*.8,h*.75,dark?.14:bright?.17:.8)
 g.save();g.translate(627,627);g.rotate(-dir*.49)
 for(const start of [-750,-552,422]){
  const beam=g.createLinearGradient(start,0,start+158,0)
  beam.addColorStop(0,'#ffffff00');beam.addColorStop(.33,'#ffffff');beam.addColorStop(.63,'#ffffff');beam.addColorStop(1,'#ffffff00')
  g.globalAlpha=dark?.06:.24;g.fillStyle=beam;g.fillRect(start,-960,160,1920)
 }
 g.restore()
 shadow(g,subject,frame,v,v.light,true)
 const ink=dark?'#FFFDF6':deep
 const accent=dark?'#FFD59C':contrast(t.accent,from)>4&&t.accent!==deep?t.accent:'#943918'
 const [a,b]=namePair(head,v.noun),font='"Microsoft YaHei",sans-serif'
 if(side){
  const top=index===0?222:360
  write(g,a,76,top,132,392,accent,font)
  write(g,b,76,top+141,134,392,ink,font)
  g.fillStyle=accent;g.fillRect(81,top+246,91,10)
  parts(sub,6).forEach((s,j)=>write(g,s,80,top+327+j*77,64,394,ink,font,false))
 }else{
  const ty=bottom?997:wide?185:129
  g.textBaseline='middle';g.font='bold 152px '+font
  const px=Math.floor(Math.min(152,1082*152/g.measureText(head).width))
  g.font='bold '+px+'px '+font
  const left=wide?(N-g.measureText(head).width)/2:82
  g.fillStyle=accent;g.fillText(a,left,ty)
  g.fillStyle=ink;g.fillText(b,left+g.measureText(a).width,ty)
  if(wide)g.textAlign='center'
  write(g,sub,wide?627:88,ty+125,77,1074,ink,font,false)
  if(wide&&!guarded){
   // Show one continuous magnified strip, without implying extra pieces.
   const sw=Math.min(subject.width*.61,subject.height*4.1)
   const sh=Math.min(subject.height*.72,sw*.176)
   g.fillStyle=dark?from:base;g.fillRect(0,1010,N,244)
   g.drawImage(subject.img,(subject.width-sw)/2,(subject.height-sh)/2,sw,sh,0,1022,N,N*sh/sw)
  }
 }
 return g.canvas.toDataURL()
}

// Only an extra candidate: no repainted contours, no artificial thickening of thin rods.
export function visibilityCandidate(im,board,row){
 const s=extract(im,true)
 if(!s)return null
 const thin=s.coverage<.32,wide=s.aspect>2.15
 if(!(thin||wide||s.brightness>166))return null
 const v=board.campaign.visual,t=theme(board.sales),g=canvas()
 const pale=s.brightness>166
 const bg=g.createLinearGradient(0,0,1050,N)
 const dark=contrast(t.ink,'#ffffff')>7?t.ink:'#193F3C'
 const light=pale?'#CBD4CE':'#F9F5EC',shade=pale?'#859D99':'#E6D2B5'
 bg.addColorStop(0,light);bg.addColorStop(1,shade)
 g.fillStyle=bg;g.fillRect(0,0,N,N)
 g.save();g.translate(N/2,N/2);g.rotate(v.light==='right'?.55:-.55)
 for(const x of [-670,-469,353,565]){
  g.globalAlpha=.18
  const beam=g.createLinearGradient(x,0,x+156,0)
  beam.addColorStop(0,'#FFFFFF00');beam.addColorStop(.35,'#FFFFFF')
  beam.addColorStop(.78,'#FFFFFF');beam.addColorStop(1,'#FFFFFF00')
  g.fillStyle=beam;g.fillRect(x,-950,156,1900)
 }
 g.restore()
 const side=s.aspect<.79
 const frame=placement(s,side?[465,60,739,1110]:[42,wide?409:309,1170,wide?665:861])
 shadow(g,s,frame,v,v.light,false)
 const [a,b]=namePair(row.head,v.noun)
 const font='"Microsoft YaHei",sans-serif'
 const key=pale?'#772E13':'#963715'
 if(side){
  write(g,a,68,208,144,412,key,font)
  write(g,b,68,358,131,411,dark,font)
  parts(row.sub,6).forEach((line,k)=>write(g,line,74,513+k*84,68,372,dark,font,false))
 }else{
  const ty=wide?207:128
  write(g,row.head,90,ty,wide?163:151,1075,dark,font)
  write(g,row.sub,95,ty+140,75,1065,key,font,false)
 }
 return g.canvas.toDataURL()
}

// Compare a warm or cool window-lit original with the current commercial cover.
export function windowCover(im,board,row){
 const s=extract(im)
 if(!s)return null
 const v=board.campaign.visual,g=canvas(),t=theme(board.sales)
 const side=s.aspect<.78,bright=s.brightness>169
 const warm=/木|餐|厨房|茶|烤|锅|收纳|洗衣|纸巾/.test(row.head+v.noun)
 const wash=g.createLinearGradient(0,0,N*.75,N)
 const tones=bright?(warm?['#F6ECDD','#DBC1A3','#C5A98D']:['#E7EFF3','#ACC2CA','#8199A7']):(warm?['#FFF8E9','#F3E9D8','#DFD0BD']:['#F6F7F9','#E3E7E9','#C2CED1'])
 tones.forEach((c,n)=>wash.addColorStop(n/2,c))
 g.fillStyle=wash;g.fillRect(0,0,N,N)
 g.save()
 g.translate(627,627);g.rotate(v.light==='right'?.64:-.64)
 g.filter='blur(27px)';g.fillStyle='#FFFFFF45'
 for(let i=-2;i<3;i++)g.fillRect(i*372,-1170,242,2340)
 g.restore()
 const frame=placement(s,side?[482,68,721,1081]:[46,344,1162,823])
 shadow(g,s,frame,v,v.light,true)
 const font='"Microsoft YaHei",sans-serif',ink=contrast(t.ink,tones[1])>7?t.ink:'#122829'
 const key=warm?'#83300D':'#7A2916'
 const [a,b]=namePair(row.head,v.noun)
 if(side){
  write(g,a,68,246,141,407,key,font);write(g,b,68,386,141,407,ink,font)
  g.fillStyle=key;g.fillRect(75,485,88,10)
  const lines=parts(row.sub,6)
  for(let i=1;i<lines.length;i++)if(/^[，。？！、]/.test(lines[i])){lines[i-1]+=lines[i][0];lines[i]=lines[i].slice(1)}
  lines.forEach((line,k)=>write(g,line,73,596+k*84,69,391,ink,font,false))
 }else{
  g.font='bold 156px '+font
  const px=Math.floor(Math.min(156,1090*156/Math.max(g.measureText(row.head).width,1)))
  g.font='bold '+px+'px '+font
  g.fillStyle=key;g.textBaseline='middle';g.fillText(a,75,138)
  g.fillStyle=ink;g.fillText(b,75+g.measureText(a).width,138)
  write(g,row.sub,81,272,78,1080,ink,font,false)
 }
 return g.canvas.toDataURL()
}
