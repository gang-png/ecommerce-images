import path from 'node:path'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
const root=path.dirname(fileURLToPath(import.meta.url))
const url='http://127.0.0.1:5771/'
async function detect(){
 try{
  const r=await fetch(url+'api/info',{signal:AbortSignal.timeout(1200)})
  const d=await r.json()
  if(r.ok&&/^[a-f0-9]{48}$/.test(d.csrf)&&typeof d.ready==='boolean'&&'copying' in d)return d
 }catch{}
}
async function start(){
 let d=await detect()
 if(process.argv.includes('--stop')){
  if(!d)return console.log('套图工坊已关闭。')
  const response=await fetch(url+'api/close',{method:'POST',headers:{Origin:url.slice(0,-1),'X-Studio':d.csrf,'Content-Type':'application/json'},body:'{}'})
  if(!response.ok)throw Error((await response.json()).error)
  return console.log('已关闭套图工坊。')
 }
 if(!d){
   const proc=spawn(process.execPath,['server.mjs'],{cwd:root,detached:true,windowsHide:true,stdio:'ignore'})
   proc.unref()
   for(let i=0;i<30&&!d;i++){await wait(300);d=await detect()}
 }
 if(!d)throw Error('启动失败。请检查 5771 端口是否被其他应用占用，或在套图工作台目录运行 node server.mjs 查看原因。')
 console.log('套图工坊已启动  '+url)
 console.log(d.note)
}
start().catch(e=>{console.error(e.message);process.exitCode=1})
