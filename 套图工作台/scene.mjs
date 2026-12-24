import {guard} from './codex.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url)),require=createRequire(import.meta.url)
export function layerPrompt(b){
 const v=b.campaign?.visual
 if(v){
  const flat=v.view==='overhead'||v.support==='flat'
  const angle=flat?'严格正俯拍，俯视所有物件，只有手从左侧进入，桌面铺满，不出现地平线和人脸':v.view==='high'?'镜头从约35度斜上俯拍，清楚看到大面积承托平面':'平视略向下，镜头对准前景的承托平面，视点与实物图一致'
  return guard+'只调用一次内置image_gen，生成一张3:2横幅无字生活摄影背景。使用原片仅判断摄影角度、光线和排除对象。不要出现商品本身、同类产品、类似替身或任何包装。只拍相关的真实生活时刻与必要配景，避免千篇一律的摆拍。'+angle+'。画面左侧1/3有人在忙或手部在做准备动作，右侧60%尤其右下留出完整的空白承托面以供稍后合成，远离其他物品。下方40%从左到右连续的自然平面，不能有边线、桌沿、布褶、装饰与道具。光线从'+({left:'左上',right:'右上',soft:'正上方柔和漫射'}[v.light])+'照来，物理投影方向一致。无文字、图标、水印或拼贴。亮度与原片反差清楚，商业广告自然摄影。'+JSON.stringify({排除商品:b.item?.category,任务:b.campaign.context,承托面:v.surface,视角:v.angle,色彩:b.sales?.accent})+'。环境描述与构图冲突时以预留空位、避免本商品为先。出图后简短核实，不合格回复需重做。'
 }
 return guard+'只调用一次内置 image_gen，生成一个独立的横构图 3:2 生活摄影背景。此图是杂志广告的环境层，商品将另从实拍分层排入，禁止画待售商品、相同品类、类似替身和产品包装，禁止文字、标识、白框、拼贴或海报设计。以自然光拍摄真实的生活片刻，成人在做准备动作，动作完整有支撑。人和动作放中偏左的中景，主体避开右下角，画面下缘为干净的前景。只拍相关的生活环境和必要的辅助道具，手中不拿本品。自然、明亮、有层次，商业生活方式摄影。附件仅用于辨认要排除的商品。生成后检查有无错误地出现商品、畸形手或可读文字，有明显错误首句需重做，否则首句已检查。以下是场景资料，若与上面冲突优先排除本商品。'+JSON.stringify({排除:b.item?.category,生活时刻:b.campaign.context,主色:b.sales?.paper,点缀:b.sales?.accent})
}
export async function makePlate({run,cwd,photo,board,signal}){
 const result=await run({cwd,files:[photo],signal,prompt:layerPrompt(board)})
 return {image:result.image,answer:(result.answer||'').slice(0,360)}
}
// Render offline with the same fonts, coordinate space and source bounds as the browser.
export async function renderLayer(photo,plate,board,i,mode='scene'){
 const {chromium}=require(require.resolve('playwright',{paths:[here,path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin!=='http://localhost')return route.abort()
   if(u.pathname==='/')return route.fulfill({body:'<!doctype html>',contentType:'text/html'})
   if(!/^\/(fidelity|studio-light|layers|covers|selling|evidence)\.mjs$/.test(u.pathname))return route.abort()
   return route.fulfill({path:here+'/public'+u.pathname,contentType:'text/javascript'})
  })
  await page.goto('http://localhost/')
  const data=file=>'data:image/'+({'.png':'png','.webp':'webp'}[path.extname(file).toLowerCase()]||'jpeg')+';base64,'+fs.readFileSync(file).toString('base64')
  const result=await page.evaluate(async args=>(await import('/fidelity.mjs')).renderPhoto(...args),[data(photo),plate?data(plate):null,board,i,mode])
  if(['visibility','window','room','label','counter'].includes(mode)&&!result)return null
  return Buffer.from(result.split(',')[1],'base64')
 }finally{await browser.close()}
}