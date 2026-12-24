import {guard} from './codex.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url)),require=createRequire(import.meta.url)
export function layerPrompt(b){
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
   if(!/^\/(fidelity|layers|covers|selling|evidence)\.mjs$/.test(u.pathname))return route.abort()
   return route.fulfill({path:here+'/public'+u.pathname,contentType:'text/javascript'})
  })
  await page.goto('http://localhost/')
  const data=file=>'data:image/'+({'.png':'png','.webp':'webp'}[path.extname(file).toLowerCase()]||'jpeg')+';base64,'+fs.readFileSync(file).toString('base64')
  const result=await page.evaluate(async args=>(await import('/fidelity.mjs')).renderPhoto(...args),[data(photo),plate?data(plate):null,board,i,mode])
  return Buffer.from(result.split(',')[1],'base64')
 }finally{await browser.close()}
}