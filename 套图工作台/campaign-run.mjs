// Run the same white-background workflow without an interactive desktop session.
// A replay regenerates the local layouts only. It never requests a new AI result.
import {studio} from './server.mjs'
import {defaultState} from './public/model.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'
const require=createRequire(import.meta.url)
const base=path.dirname(fileURLToPath(import.meta.url))
const runtime=path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')
const {chromium}=require(require.resolve('playwright',{paths:[base,runtime]}))
const write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2),{flag:'wx'})
const png=s=>Buffer.from(s.slice(s.indexOf(',')+1),'base64')
export async function commercialRun({photo,name='',dest,brief='',replay,run,getStatus}){
 const bytes=fs.readFileSync(photo)
 const mime={'.jpg':'jpeg','.jpeg':'jpeg','.png':'png','.webp':'webp'}[path.extname(photo).toLowerCase()]
 if(!mime)throw Error('请使用 JPG、PNG 或 WebP')
 const digest=createHash('sha256').update(bytes).digest('hex')
 const src='data:image/'+mime+';base64,'+bytes.toString('base64')
 if(replay&&(!replay.board||digest!==replay.sha256))throw Error('复排需完整方案与匹配的原片哈希')
 fs.mkdirSync(dest)
 const dir=path.resolve(dest)
 const cfg={...defaultState(),name,brief,sequence:'commercial'}
 const server=studio({dir,run,getStatus:replay?()=>({ready:false}):getStatus})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 let browser
 try{
  const origin='http://127.0.0.1:'+server.address().port
  const {csrf}=await (await fetch(origin+'/api/info')).json()
  async function api(route,data){
   const r=await fetch(origin+'/api/'+route,{method:'POST',headers:{origin,'x-studio':csrf,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(420000)})
   const j=await r.json()
   if(!r.ok||j.error)throw Error(j.error||r.status)
   return j
  }
  const result=replay||await api('pitch',{cfg,automatic:true,images:[src]})
  browser=await chromium.launch({channel:'chrome'})
  const page=await browser.newPage()
  await page.goto(origin+'/api/info')
  await page.exposeFunction('judge',(review,variants)=>replay?{board:replay.board}:api('choose',{cfg:review,images:[src],variants}))
  const {next,locked,regions,variants}=await page.evaluate(async({src,cfg,result})=>{
   const {prepareSet}=await import('/decision.mjs')
   return prepareSet(src,cfg,result,window.judge)
  },{src,cfg,result})
  await browser.close();browser=null
  write(path.join(dir,'campaign.json'),{...result,board:next.board,sha256:digest})
  if(replay){
   for(const [i,data] of (variants||[]).entries())fs.writeFileSync(path.join(dir,'choice-'+(i+1)+'.png'),png(data))
   for(const [i,data] of Object.entries(locked))fs.writeFileSync(path.join(dir,'0'+(+i+1)+'.png'),png(data))
   return {replay:true,regions}
  }
  let job=await api('generate',{automatic:true,cfg:next,images:[src],locked,regions,variants,preserveWhite:result.cleanWhite,padPhoto:result.padPhoto})
  while(job.state==='running'){
   await new Promise(r=>setTimeout(r,1800))
   job=JSON.parse(fs.readFileSync(path.join(dir,job.id,'任务.json'),'utf8'))
  }
  if(job.state!=='done')throw Error(job.note)
  return {directory:path.join(dir,job.id),files:job.items.map(r=>r.file),note:job.note}
 }finally{if(browser)await browser.close();server.close()}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [photo,name,dest,brief='',record]=process.argv.slice(2)
 if(!dest)throw Error('node campaign-run.mjs 原图 商品名 新目录 [资料] [复排记录.json]')
 console.log(await commercialRun({photo,name,dest,brief,replay:record?JSON.parse(fs.readFileSync(record,'utf8')):undefined}))
}
