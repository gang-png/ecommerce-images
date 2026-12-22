// 同一渲染器用于工作台预览和批量排版。坐标按原图宽高千分比指定。
export async function compose(canvas,url,{title='',theme='ink',x=500,y=500,zoom=1,bg='',position=[627,627,1000],anchor=[80,78],bottom=false}={}){
 const read=async src=>{const a=new Image();a.src=src;await a.decode();return a}
 const img=await read(url)
 const [paper,ink]=({sage:['#eff5ee','#15392a'],coffee:['#f7efe5','#482915'],ink:['#edf1f6','#132c4a'],red:['#f6f3f2','#2c2020']})[theme]
 const w=1254
 canvas.width=canvas.height=w
 const c=canvas.getContext('2d')
 c.imageSmoothingQuality='high'
 const grad=c.createLinearGradient(0,0,300,w)
 grad.addColorStop(0,'#fff');grad.addColorStop(1,paper)
 c.fillStyle=grad;c.fillRect(0,0,w,w)
 if(bg){
  const plate=await read(bg)
  if(plate.width!==plate.height)throw Error('请使用正方形场景底图')
  c.drawImage(plate,0,0,w,w)
  const [cx,cy,size]=position,scale=size/Math.max(img.width,img.height)
  const dw=Math.round(img.width*scale),dh=Math.round(img.height*scale)
  c.drawImage(img,Math.round(cx-dw/2),Math.round(cy-dh/2),dw,dh)
 }else{
  const top=title&&!bottom?205:0,height=title?w-205:w
  c.save();c.beginPath();c.rect(0,top,w,height);c.clip()
  const scale=zoom*Math.min(w/img.width,height/img.height)
  const dw=scale*img.width,dh=scale*img.height
  c.drawImage(img,w/2-dw*x/1000,top+height/2-dh*y/1000,dw,dh)
  c.restore()
 }
 if(title){
  c.fillStyle=ink;c.font='bold 84px "Microsoft YaHei",sans-serif';c.textBaseline='middle'
  const [tx,ty]=bg?anchor:[627,bottom?1147:106]
  c.textAlign=bg?'left':'center'
  if(c.measureText(title).width>(bg?w-tx-44:w-124))throw Error('标题过长，请缩短')
  c.fillText(title,tx,ty+(bg?42:0))
 }
}