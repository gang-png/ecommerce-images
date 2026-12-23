// Run the same white-background title comparison in the workbench and the skill.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import os from 'node:os'
import {createHash} from 'node:crypto'
const here=path.dirname(fileURLToPath(import.meta.url)),require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[here,path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
export async function coverBatch(jobs){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  await page.route('**/*',r=>{
   const url=new URL(r.request().url())
   if(url.origin!=='http://localhost')return r.abort()
   if(url.pathname==='/')return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
   if(!['/covers.mjs','/layers.mjs','/selling.mjs'].includes(url.pathname))return r.abort()
   return r.fulfill({path:here+'/public'+url.pathname,contentType:'text/javascript'})
  })
  await page.goto('http://localhost/')
  for(const [photo,plan,dest] of jobs){
   if(!dest||fs.existsSync(dest))throw Error('请指定新目录，保留已有输出。')
   const a=JSON.parse(fs.readFileSync(plan,'utf8')),board=a.board||a
   const mime={'.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp','.png':'png'}[path.extname(photo).toLowerCase()]
   if(!mime)throw Error('请使用 JPG、PNG 或 WebP。')
   const raw=fs.readFileSync(photo)
   const answer=await page.evaluate(async({src,board,cfg})=>{
    const {renderCovers}=await import('/covers.mjs')
    return renderCovers(src,board,cfg)
   },{src:'data:image/'+mime+';base64,'+raw.toString('base64'),board,cfg:{ratio:'1:1',language:'简体中文',...a}})
   const files=['A.png','B.png']
   fs.mkdirSync(dest)
   for(const [i,name] of files.entries())fs.writeFileSync(path.join(dest,name),Buffer.from(answer.images[i].split(',')[1],'base64'),{flag:'wx'})
   const manifest={...answer.meta,files,sha256:createHash('sha256').update(raw).digest('hex')}
   fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2))
   console.log(dest,answer.meta.heads.join(' / '))
  }
 }finally{await browser.close()}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('node cover-ab.mjs 原图 策划.json 新目录')
 await coverBatch([process.argv.slice(2)])
}
