// 方形选款图。以原始素材为独立图层，不生成或补写标签。
export async function labelCard(canvas,url,heading,sub,theme='sage'){
 const img=new Image()
 img.src=url
 await img.decode()
 const [bg,fg,line]=theme==='ink'?['#e9eff4','#122c46','#c2821b']:theme==='coffee'?['#f6ede3','#482317','#a2582e']:['#e8f1ea','#173e2d','#568259']
 const w=canvas.width=canvas.height=1254
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,w)
 const wide=theme==='ink'
 const box=wide?[77,88,1100,1100]:[342,127,1000,1000]
 const scale=Math.min(box[2]/img.width,box[3]/img.height,1)
 const dw=Math.round(scale*img.width),dh=Math.round(scale*img.height)
 const x=Math.round(box[0]+(box[2]-dw)/2),y=Math.round(box[1]+(box[3]-dh)/2)
 // 先量出不透明商品的实际边界，留出文字安全区。
 ctx.drawImage(img,x,y,dw,dh)
 const data=ctx.getImageData(0,0,w,w).data
 let first=w
 for(let i=0;i<data.length;i+=4){
   if(Math.abs(data[i]-data[0])+Math.abs(data[i+1]-data[1])+Math.abs(data[i+2]-data[2])>30)
    first=Math.min(first,wide?Math.floor(i/4/w):(i/4)%w)
 }
 if(first<(wide?282:338))throw Error('这张原图留白不足，请换用另一种排版。')
 const left=wide?Math.round(w/2):72,top=wide?50:438
 ctx.fillStyle=line
 ctx.fillRect(left-(wide?40:0),top,80,7)
 ctx.textAlign=wide?'center':'left'
 ctx.textBaseline='top'
 function write(value,size,weight,offset,color){
  ctx.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'
  ctx.fillStyle=color
  const limit=wide?w-140:first-left-36
  if(ctx.measureText(value).width>limit)throw Error('标题过长，请缩短文字或改用上方标题。')
  ctx.fillText(value,left,top+offset)
 }
 write(heading,wide?82:78,700,wide?32:56,fg)
 write(sub,wide?41:40,400,wide?142:178,fg)
}
