// 透明商品原图按原尺寸排入白色画布，不裁、不缩放、不重绘。
const path=require('node:path')
const fs=require('node:fs')
const os=require('node:os')
const sharp=require(require.resolve('sharp',{paths:[__dirname,path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
async function render(){
 const src=sharp(fs.readFileSync(0),{limitInputPixels:24000000})
 const {width,height,hasAlpha,pages,orientation}=await src.metadata()
 const flat=process.argv[4]==='--flat'
 if((!flat&&!hasAlpha)||pages>1||orientation>1)throw Error('请使用方向正常的静态透明 PNG 或 WebP。')
 const {data,info}=await src.ensureAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
 let visible=0,clear=0
 for(let i=3;i<data.length;i+=4){
  if(data[i]>127)visible++
  if(!data[i])clear++
 }
 if(flat){
  if(clear||visible!==width*height||width===height||process.argv[3]!=='1:1')throw Error('只给完整不透明非方图补白')
  let subject=0
  for(let k=0;k<width*height;k++){
   const i=k*4,x=k%width,y=Math.floor(k/width)
   if(data[i+3]!==255)throw Error('不支持透明原图')
   if(Math.min(x,y,width-1-x,height-1-y)<2&&Math.min(data[i],data[i+1],data[i+2])!==255)throw Error('白底边缘不完整')
   if(Math.min(data[i],data[i+1],data[i+2])<230)subject++
  }
  if(subject<width*height*.02)throw Error('未识别到完整主体')
 }else if(!visible||clear<width*height*.01||info.channels!==4)throw Error('未检测到清晰主体或足够的透明背景。')
 const [x,y]=process.argv[3].split(':').map(Number)
 const unit=Math.ceil(Math.max(width/x,height/y)*(flat?1:1.08))
 const w=x*unit,h=y*unit
 if(w*h>32000000)throw Error('画布过大，请更换尺寸接近目标画幅的原图。')
 const left=Math.floor((w-width)/2),top=Math.floor((h-height)/2)
 await sharp(data,{raw:{width,height,channels:4}}).flatten({background:'#ffffff'}).extend({top,left,right:w-width-left,bottom:h-height-top,background:'#ffffff'}).png().toFile(process.argv[2])
}
render().catch(e=>{console.error(e.message);process.exitCode=1})
