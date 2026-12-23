// Logical source coordinates use 1000 units along the longest side.
// Effects and callout targets live on the product, typography on the canvas.
export const side=1254
export async function decode(src){
 const image=new Image()
 image.src=src
 await image.decode()
 return image
}
export function inspect(image){
 const scale=1000/Math.max(image.width,image.height)
 const w=image.width*scale,h=image.height*scale
 const probe=document.createElement('canvas')
 probe.width=Math.ceil(w);probe.height=Math.ceil(h)
 const c=probe.getContext('2d',{willReadFrequently:true})
 c.drawImage(image,0,0,w,h)
 const pixels=c.getImageData(0,0,probe.width,probe.height).data
 let l=w,t=h,r=0,b=0,transparent=false
 for(let i=3;i<pixels.length;i+=4){
  if(pixels[i]<16)transparent=true
  if(pixels[i]<100)continue
  const x=(i>>2)%probe.width,y=Math.floor((i>>2)/probe.width)
  l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1)
 }
 if(l>=r||t>=b)throw Error('未找到可见商品，请检查透明通道')
 return {image,w,h,l,r,t,b,scale,transparent,alphaAt(x,y){
  return x>=0&&x<w&&y>=0&&y<h?pixels[4*(Math.floor(y)*probe.width+Math.floor(x))+3]:0
 }}
}
export function preset(product,mode='hero'){
 const {l,r,t,b}=product,white=mode==='white',detail=mode==='detail'
 const z=Math.min(4,(white?1020:detail?1760:845)/Math.max(r-l,b-t))
 return {accent:false,mode,x:627,y:white?627:detail?855:739,z:+z.toFixed(3),ax:(l+r)/2,ay:(t+b)/2,
  title:'',sub:'',tx:627,ty:166,size:94,small:46,align:'center',ink:'#352116',paper:'#f6ede1',
  fade:0,shadow:mode==='scene'?30:0,pin:false,px:(l+r)/2,py:(t+b)/2,
  effect:'none',ex:(l+r)/2,ey:(t+b)/2,ew:(r-l)*.6,eh:(b-t)*.25,alpha:85}
}
function cover(c,img,x,y,w,h){
 const s=Math.max(w/img.width,h/img.height)
 c.drawImage(img,(img.width-w/s)/2,(img.height-h/s)/2,w/s,h/s,x,y,w,h)
}
function shade(c,x,y,w,h,alpha){
 c.save();c.translate(x,y);c.scale(w,h)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,'rgba(68,33,10,'+alpha+')');g.addColorStop(1,'rgba(68,33,10,0)')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function overlay(c,img,o){
 c.save();c.globalAlpha=o.alpha/100
 const x=o.ex-o.ew/2,y=o.ey-o.eh/2
 c.beginPath()
 if(o.effect==='bowl'){
  // Retain the verified two-curve mask in local coordinates.
  c.translate(x,y);c.scale(o.ew/465,o.eh/128)
  c.translate(-273,-632);c.moveTo(273,670)
  c.bezierCurveTo(310,630,693,626,738,670)
  c.bezierCurveTo(670,788,342,788,273,670);c.clip()
  if(o.juice)c.drawImage(img,290,408,686,555,231,326,549,441)
  else cover(c,img,273,632,465,128)
 }else{
  if(o.effect==='ellipse')c.ellipse(o.ex,o.ey,o.ew/2,o.eh/2,0,0,Math.PI*2)
  else c.rect(x,y,o.ew,o.eh)
  c.clip();cover(c,img,x,y,o.ew,o.eh)
 }
 c.restore()
}
function lettering(c,o,notes,occupied){
 const lines=o.title.trim().split(/\n/).filter(Boolean)
 if(lines.length>2)throw Error('标题最多两行')
 const anchor=o.align==='left'?o.tx:o.align==='right'?side-o.tx:Math.min(o.tx,side-o.tx)
 const limit=o.align==='center'?2*(anchor-56):side-anchor-56
 function draw(str,y,size,bold){
  if(!str)return
  const font=()=>{c.font=(bold?'bold ':'')+size+'px "Microsoft YaHei", sans-serif'}
  font()
  const start=size
  while(c.measureText(str).width>limit&&size>32){size--;font()}
  if(c.measureText(str).width>limit||y-size<20||y>side-48)throw Error('文字超出安全区，请缩短或移动文案')
  if(size<start)notes.push('文字已缩至 '+size+' px')
  const pos=o.tx+(bold?0:o.subShift||0),width=c.measureText(str).width
  const left=pos-(o.align==='left'?0:o.align==='right'?width:width/2)
  if(occupied(left,y-size,width,size))notes.push(bold?'标题可能压住商品':'副句可能压住商品')
  // Sample the actual background under the text, even on opaque JPGs.
  const zone=c.getImageData(left,y-size,Math.ceil(width),size).data
  const rgb=o.ink.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16))
  const light=(r,g,b)=>.2126*r+.7152*g+.0722*b
  let low=0,total=0
  for(let i=0;i<zone.length;i+=52){
   if(Math.abs(light(...rgb)-light(zone[i],zone[i+1],zone[i+2]))<78)low++
   total++
  }
  if(low>total*.12)notes.push(bold?'标题与背景对比偏低':'副句与背景对比偏低')
  c.fillStyle=o.ink;c.textAlign=o.align;c.fillText(str,pos,y)
 }
 const gap=o.gap||Math.round(o.size*1.17)
 lines.forEach((s,i)=>draw(s,o.ty+i*gap,o.size,true))
 const last=o.ty+Math.max(0,lines.length-1)*gap
 if(o.accent&&lines.length){
  const w=Math.min(114,o.size)
  c.fillStyle='#cf6b24';c.fillRect(o.tx-(o.align==='center'?w/2:o.align==='right'?w:0),last+28,w,10)
 }
 draw(o.sub.trim(),last+(lines.length?o.accent?o.small+78:o.offset||o.small*1.8:0),o.small,false)
}
export function render(canvas,product,o,{background,foreground,silent=false}={}){
 const {image,w,h,l,r,t,b,scale,transparent}=product
 canvas.width=canvas.height=side
 const c=canvas.getContext('2d'),notes=[],white=o.mode==='white'
 c.imageSmoothingQuality='high'
 c.fillStyle=white?'#fff':o.paper;c.fillRect(0,0,side,side)
 if(!white&&background){
  if(o.stone)c.drawImage(background,0,530,1254,724,0,0,side,side)
  else cover(c,background,0,0,side,side)
  const g=c.createLinearGradient(0,0,side,side)
  g.addColorStop(0,'rgba(255,249,240,'+o.fade/100+')')
  g.addColorStop(1,'rgba(255,245,235,'+o.fade/200+')')
  c.fillStyle=g;c.fillRect(0,0,side,side)
  if(!transparent)notes.push('原图不透明，背景可能被遮挡')
 }
 const z=o.z,x=o.x-o.ax*z,y=o.y-o.ay*z
 if(x+r*z<=0||y+b*z<=0||x+l*z>=side||y+t*z>=side)throw Error('商品已移出画布')
 if(x+l*z<0||x+r*z>side||y+t*z<0||y+b*z>side){
  if(white)throw Error('白底图需保留完整商品，请缩小或居中')
  notes.push('局部裁切')
 }
 if(z*scale>2)notes.push('放大超过 2 倍，请核对清晰度')
 if(white&&!transparent)notes.push('不透明原图未抠底，请检查原背景')
 if(!white&&o.shadow){
  const cx=x+(l+r)*z/2,foot=y+b*z
  if(o.legacyShadow){
   shade(c,o.x+110*z,o.y+418*z,355*z,96*z,.32*o.shadow/100)
   shade(c,o.x,o.y+424*z,203*z,43*z,.62*o.shadow/100)
  }else shade(c,cx,foot-5,(r-l)*z*.68,Math.min(70,(r-l)*z*.13),o.shadow/100)
 }
 c.save();c.translate(x,y);c.scale(z,z);c.drawImage(image,0,0,w,h)
 if(!white&&o.effect!=='none'){
  if(!foreground)throw Error('请选择示意素材，或关闭示意层')
  overlay(c,foreground,o);notes.push('含示意层，请核对遮罩边缘')
 }
 c.restore()
 if(!white&&!silent){
  if(o.tag?.trim()){
   c.font='bold 42px "Microsoft YaHei"'
   const width=c.measureText(o.tag).width+54
   if(width>side-144)throw Error('短标过长')
   const top=o.ty>700?76:1096
   c.fillStyle=o.ink;c.beginPath();c.roundRect(72,top,width,78,14);c.fill()
   c.fillStyle='#ffffff';c.textAlign='left';c.fillText(o.tag,99,top+53)
  }
  if(o.pin){
   const X=Math.round(x+o.px*z),Y=Math.round(y+o.py*z)
   if(X<12||X>1242||Y<12||Y>1242)throw Error('标注点在画外，请重新点选')
   const end=o.align==='right'?o.tx-75:o.align==='left'?o.tx+75:o.tx
   const bottom=o.ty+(o.sub?174:55)+(o.title.includes('\n')?o.size*1.17:0)
   const endY=Y>o.ty?bottom:o.ty-o.size-25
   c.save();c.shadowColor='#fff';c.shadowBlur=5;c.strokeStyle=c.fillStyle=o.line||o.ink;c.lineWidth=4;c.beginPath()
   c.moveTo(X,Y);c.lineTo(end,o.elbow??(endY+Y)/2);c.lineTo(end,endY);c.stroke()
   c.beginPath();c.arc(X,Y,10,0,Math.PI*2);c.fill();c.restore()
  }
  lettering(c,o,notes,(left,top,width,height)=>{
   if(!transparent)return false
   for(let i=left;i<left+width;i+=5)for(let j=top;j<=top+height;j+=5){
    if(product.alphaAt((i-x)/z,(j-y)/z)>180)return true
   }
   return false
  })
 }
 return notes
}