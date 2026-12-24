// Return to the source when a generated decorative pattern keeps changing.
// No attempt to substitute a still for a use demonstration.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
const here=path.dirname(fileURLToPath(import.meta.url)),require=createRequire(import.meta.url)
export function eligibleStill(row,review){
 const words=(row.head||'')+(row.sub||'')
 if(/使用|开合|提起|挂上|穿|取出|拎|接触|装下|拿起|放入|拉开|手持|实测|扣上|扣合/.test(words))return false
 if(/原标|织标|刻字/.test(review)&&/偏差|不符|变化|变形/.test(review)&&/一头|两头|两端/.test(row.head)&&/另一头|另一端/.test(row.sub))return true
 if(/边距|留白/.test(review)&&/量|深度|够深/.test(words)&&/柜|摆放|占地/.test(words))return true
 return /浮雕|花纹|图案|刻字|格纹|织标|印花|原标/.test(review)&&
  /变化|差异|不符|偏差|不一致|变形|不准|错位/.test(review)&&
  /图案|印花|格纹|配色|浮雕|送礼|礼物|心意|收藏|纹路/.test(words)
}
export async function reserveStill(file,board,i){
 const {chromium}=require(require.resolve('playwright',{paths:[here,path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  await page.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='http://localhost')return r.abort()
   if(u.pathname==='/')return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
   if(!['/creative.mjs','/fidelity.mjs','/studio-light.mjs','/covers.mjs','/layers.mjs','/selling.mjs','/campaign.mjs','/poster.mjs','/evidence.mjs'].includes(u.pathname))return r.abort()
   return r.fulfill({path:here+'/public'+u.pathname,contentType:'text/javascript'})
  })
  await page.goto('http://localhost/')
  const mime=path.extname(file).toLowerCase()==='.png'?'png':path.extname(file).toLowerCase()==='.webp'?'webp':'jpeg'
  const src='data:image/'+mime+';base64,'+fs.readFileSync(file).toString('base64')
  const image=await page.evaluate(async({src,board,i})=>{
   const {creativeSet}=await import('/creative.mjs')
   const {head,sub,tag}=board.rows[i]
   if(tag||head.length>8||sub.length>14)return
   if(/一头|两头|两端/.test(head)&&/另一头|另一端/.test(sub)){
    const {endpoints}=await import('/creative.mjs')
    return endpoints(src,board.rows[i],board.sales)
   }
   const c=board.campaign
   // Use an alternate treatment, retaining the exact headline and subheading.
   const variant=c.concepts.map(v=>({...v,plan:[[head,sub]]}))
   const {composition}=await import('/creative.mjs')
   const selected=composition(c,c.winner)
   board.campaign={...c,edition:1,concepts:variant,winner:selected===0?1:0,focus:null}
   const result=await creativeSet(src,board,[{}, {}, {}],{ratio:'1:1',language:'简体中文'})
   return result.locked[0]
  },{src,board,i})
  if(image)return Buffer.from(image.split(',')[1],'base64')
 }finally{await browser.close()}
}
