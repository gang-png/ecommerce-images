// Standalone skill entry. Reads an independent apparel plan and the source only.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const here=path.dirname(fileURLToPath(import.meta.url))
const require=createRequire(import.meta.url)
const [photo,plan,dest]=process.argv.slice(2)
if(!dest)throw Error('node apparel-layout.mjs <原片> <策划.json> <新目录>')
const data=JSON.parse(fs.readFileSync(plan,'utf8'))
const board=data.board||data
const language=data.language||'简体中文'
if(board.wear!==true||board.rows?.length!==6||data.boxes?.length!==6||data.ratio&&data.ratio!=='1:1'||!['简体中文','繁體中文','无新增文字'].includes(language))throw Error('仅支持服装方形六图，请核对计划与定位框。')
const base=[here,path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]
const dependency=name=>require(require.resolve(name,{paths:base}))
const {chromium}=dependency('playwright')
const src=fs.readFileSync(photo)
const mime={'.jpg':'jpeg','.jpeg':'jpeg','.png':'png','.webp':'webp'}[path.extname(photo).toLowerCase()]
if(!mime)throw Error('使用 JPG、PNG 或 WebP 原片。')
const b=await chromium.launch({channel:'chrome'})
try{
 fs.mkdirSync(dest)
 const p=await b.newPage()
 await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!=='http://localhost')return r.abort()
  if(u.pathname==='/')return r.fulfill({body:'<!doctype html>',contentType:'text/html'})
  if(!['/creative.mjs','/campaign.mjs','/covers.mjs','/poster.mjs','/selling.mjs','/auto.mjs','/layers.mjs','/evidence.mjs'].includes(u.pathname))return r.abort()
  return r.fulfill({path:here+'/public'+u.pathname,contentType:'text/javascript'})
 })
 await p.goto('http://localhost/')
 let padded=false
 const whiteIndex=data.whiteFirst===true||data.platform==='亚马逊'?'01.png':'06.png'
 const white=path.join(dest,whiteIndex)
 if(board.neutral===true&&(data.cleanWhite===true||data.padPhoto===true)){
  const task=spawnSync(process.execPath,[path.join(here,'white-layout.cjs'),white,'1:1','--flat'],{input:src,windowsHide:true,timeout:25000})
  padded=task.status===0
  if(!padded)console.warn('非方形白底补边未采用，请另行检查白底。')
 }
 const out=await p.evaluate(async({data,board,language,source,padded})=>{
  const {autoDetails}=await import('/auto.mjs')
  const titles=[board.neutral?'实物主图':'上身主图','穿着细节','分区结构','日常动作','开合细节','白底全貌']
  if(data.whiteFirst===true||data.platform==='亚马逊')titles.unshift(titles.pop())
  const plan=titles.map(title=>({title,silent:language==='无新增文字'}))
  return autoDetails(source,plan,board,data.boxes,{ratio:'1:1',language},data.face,padded)
 },{data,board,language,source:'data:image/'+mime+';base64,'+src.toString('base64'),padded})
 const files=padded?[whiteIndex]:[]
 for(const [i,png] of Object.entries(out.locked)){
  const name=String(+i+1).padStart(2,'0')+'.png'
  fs.writeFileSync(path.join(dest,name),Buffer.from(png.split(',')[1],'base64'),{flag:'wx'})
  files.push(name)
 }
 const manifest={files:files.sort(),padded,regions:out.regions}
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2))
 console.log(JSON.stringify(manifest))
}finally{await b.close()}
