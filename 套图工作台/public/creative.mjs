import {heroArt,extract} from './studio-light.mjs'
import {purchaseCard} from './fidelity.mjs'
import {decode} from './layers.mjs'
import {parts,photoBounds} from './covers.mjs'
import {theme} from './selling.mjs'
import {poster} from './poster.mjs'
import {sourceWindow} from './evidence.mjs'
import {canCompare} from './campaign.mjs'

// Three distinct compositions. Keep original RGB and aspect ratio inside the photo field.
export function composition(c,i){
 if(c.edition!==2&&c.edition!==3)return i
 // Rotate the three designs across products instead of always giving one pitch a dark banner.
 const offset=Array.from(c.facts).reduce((n,s)=>(n+s.codePointAt(0))%3,0)
 return (i+offset)%3
}
export async function creativeSet(src,board,plan,cfg){
 const result={locked:{},regions:{},variants:[]}
 const c=board.campaign
 if(!c||board.wear||!canCompare(cfg))return result
 const im=await decode(src),w=im.naturalWidth,h=im.naturalHeight
 if(Math.min(w,h)<300||w*h>24000000)return result
 const cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true})
 cv.width=w;cv.height=h;g.drawImage(im,0,0)
 let rect
 try{rect=photoBounds(g.getImageData(0,0,w,h).data,w,h)}catch{return result}
 const {paper,ink,accent,type}=theme(board.sales)
 const font='"Microsoft YaHei",sans-serif',title=type==='宋体'?'"SimSun",serif':font
 cv.width=cv.height=1254
 g.imageSmoothingQuality='high'
 function fill(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function text(value,x,y,px,max,color,bold=false){
  g.fillStyle=color;g.textBaseline='middle'
  g.font=(bold?'bold ':'')+px+'px '+(bold?title:font)
  g.fillText(value,x,y,max)
 }
 const hero=plan.findIndex(s=>!s.white)
 if(hero<0||plan[hero].silent)return result
 const subject=c.visual?extract(im):null
 for(const [position,idea] of c.concepts.entries()){
  const i=composition(c,position)
  if(subject){result.variants.push(heroArt(subject,idea,i,board));continue}
  const [head,sub]=idea.plan[0]
  const tall=rect.w/rect.h<.82
  const rail=tall&&(i!==1||c.edition>=2&&rect.w/rect.h<.61)
  const side=rail&&i===2
  const dark=i===0,foreground=dark?paper:ink
  const top=i===1,band=top?342:354
  const area=rail?[side?0:486,0,768,1254]:[0,top?band:0,1254,1254-band]
  fill('#fff',0,0,1254,1254)
  const z=Math.min((area[2]-84)/rect.w,(area[3]-84)/rect.h,2.5)
  const sw=Math.round(rect.w*z),sh=Math.round(rect.h*z)
  g.drawImage(im,rect.x,rect.y,rect.w,rect.h,area[0]+Math.round((area[2]-sw)/2),area[1]+Math.round((area[3]-sh)/2),sw,sh)
  if(rail){
   const x=side?768:0,t=x+(side?36:102)
   fill(dark?ink:paper,x,0,486,1254)
   fill(dark?paper:accent,t,i===1?270:295,i===1?185:84,10)
   const lines=parts(head,Math.max(Math.ceil(head.length/2),head.length>=7?5:4))
   const size=Math.min(110,Math.floor(352/Math.max(...lines.map(s=>s.length))))
   lines.forEach((s,j)=>text(s,t,412+j*113,size,350,foreground,true))
   parts(sub,Math.max(7,Math.ceil(sub.length/2))).forEach((s,j)=>text(s,t,678+64*j,49,350,foreground))
  }else{
   const y=top?0:1254-band
   fill(dark?ink:paper,0,y,1254,band)
   const x=top?141:103
   if(top)fill(accent,102,103,10,179)
   const line=y+(top?152:102)
   text(head,x,line,112,1118-x,foreground,true)
   if(!top)fill(dark?paper:accent,x,line+98,70,9)
   text(sub,x+(top?0:94),line+103,c.edition>=2?64:57,top?995:947,foreground)
  }
  result.variants.push(cv.toDataURL())
 }
 const selected=result.variants[c.winner]
 if(selected.length<=9*1024*1024){
  result.locked[hero]=selected
  result.regions[hero]={x:rect.x,y:rect.y,width:rect.w,height:rect.h,cover:true}
 }
 const decision=hero+4
 if(c.edition===3&&plan[decision]&&!plan[decision].silent&&!board.rows[decision].tag){
  const png=purchaseCard(im,rect,board,board.rows[decision])
  if(png.length<=9*1024*1024){
   result.locked[decision]=png
   result.regions[decision]={x:rect.x,y:rect.y,width:rect.w,height:rect.h,purchase:true}
  }
 }
 const detail=hero+2,crop=sourceWindow(c.focus,w,h,null)
 if(crop&&!plan[detail].silent){
  const row=board.rows[detail]
  const png=c.edition>=2&&!row.tag?detailMap(im,rect,crop,row,board.sales):poster(im,crop,row,board.sales,'结构细节')
  if(png.length<=9*1024*1024){result.locked[detail]=png;result.regions[detail]=crop}
 }
 return result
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

// Two-end usage diagram. Preserve the paired connectors and their original markings.
export async function endpoints(src,row,sales){
 const im=await decode(src),w=im.naturalWidth,h=im.naturalHeight
 if(w*h>24000000)return
 const cv=document.createElement('canvas'),g=cv.getContext('2d')
 cv.width=w;cv.height=h
 g.drawImage(im,0,0)
 const pixels=g.getImageData(0,0,w,h).data
 photoBounds(pixels,w,h)
 // Light compression noise around the product should not shift the two end windows.
 let l=w,t=h,r=0,b=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4
  if(Math.min(pixels[k],pixels[k+1],pixels[k+2])>204)continue
  l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
 }
 const rect={x:Math.max(0,l-12),y:Math.max(0,t-12),w:Math.min(w,r+13)-Math.max(0,l-12),h:Math.min(h,b+13)-Math.max(0,t-12)}
 if(rect.w<rect.h*1.85||rect.w<600)return
 cv.width=cv.height=1254;g.imageSmoothingQuality='high'
 const {paper,ink,accent}=theme(sales)
 g.fillStyle=paper;g.fillRect(0,0,1254,1254)
 g.fillStyle='white';g.fillRect(0,0,1254,567)
 const z=Math.min(1080/rect.w,520/rect.h)
 g.drawImage(im,rect.x,rect.y,rect.w,rect.h,(1254-rect.w*z)/2,(567-rect.h*z)/2,rect.w*z,rect.h*z)
 for(let n=0;n<2;n++){
  const left=n===0,px=left?104:649
  const sw=Math.min(rect.w*.45,rect.h*1.55)
  const x=left?rect.x:rect.x+rect.w-sw
  const scale=Math.min(461/sw,295/rect.h)
  g.fillStyle='white';g.fillRect(px,621,500,337)
  g.drawImage(im,x,rect.y,sw,rect.h,px+(500-sw*scale)/2,621+(337-rect.h*scale)/2,sw*scale,rect.h*scale)
  g.fillStyle=accent;g.fillRect(px,999,60,8)
  g.fillStyle=ink;g.textBaseline='middle';g.font='bold 58px "Microsoft YaHei",sans-serif'
  g.fillText(left?row.head:row.sub,px,1084,500)
 }
 return cv.toDataURL()
}
