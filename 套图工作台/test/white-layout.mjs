import {studio} from '../server.mjs'
import {defaultState} from '../public/model.mjs'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../电商出图/',import.meta.url))
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'layout-smoke-'))
const app=studio({dir,getStatus:()=>({ready:true}),run:()=>{throw Error('禁止生成')}})
app.listen(0,'127.0.0.1');await once(app,'listening')
try{
 const origin='http://127.0.0.1:'+app.address().port
 const {csrf}=await(await fetch(origin+'/api/info')).json()
 const cfg={...defaultState(),smart:false,counts:[0,0,0,0,0,1,0,0]}
 const post=async data=>await(await fetch(origin+'/api/generate',{method:'POST',headers:{Origin:origin,'X-Studio':csrf,'Content-Type':'application/json'},body:JSON.stringify(data)})).json()
 const dest=path.join(root,'十款七图-V5.3','原图白底')
 if(process.argv.includes('--export'))fs.mkdirSync(dest,{recursive:true})
 for(let i=1;i<=10;i++){
  const key=String(i).padStart(2,'0')
  const src=fs.readFileSync(path.join(root,'十款实测','原始样本',key+'.webp'))
  const d={cfg,images:['data:image/webp;base64,'+src.toString('base64')],whiteLayout:true}
  const j=await post(d)
  assert.equal(j.state,'done',j.error||j.note)
  assert.ok(j.items[0].layout&&!j.items[0].problems.length)
  const output=fs.readFileSync(path.join(dir,j.id,j.items[0].file))
  assert.ok(src.equals(fs.readFileSync(path.join(dir,j.id,j.refs[0]))))
  if(process.argv.includes('--export'))fs.writeFileSync(path.join(dest,key+'.png'),output)
  if(i===1){
   const child=await post({parent:j.id,index:0,whiteLayout:true})
   assert.equal(child.state,'done')
   assert.ok((await post({...d,preserveWhite:true})).error)
   assert.ok((await post({...d,images:['data:image/png;base64,'+output.toString('base64')]})).error)
   assert.equal((await post({...d,cfg:{...cfg,ratio:'3:4'}})).state,'done')
  }
  console.log(key,j.items[0].size)
 }
}finally{app.close();fs.rmSync(dir,{recursive:true,force:true})}
