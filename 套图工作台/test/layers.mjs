import {studio} from '../server.mjs'
import {examples} from '../public/recipes.mjs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const require=createRequire(import.meta.url),{chromium}=require('playwright'),sharp=require('sharp')
const root=fileURLToPath(new URL('../../电商出图/',import.meta.url))
const ref=id=>path.join(root,'十款七图-V5.4/Dot基准复核/refs/'+id+'.webp')
const out=process.env.STUDIO56_OUTPUT
const hash=data=>createHash('sha256').update(data).digest('hex')
const read=src=>sharp(src).removeAlpha().raw().toBuffer()
const dir=fs.mkdtempSync(path.join(tmpdir(),'studio56-'))
const server=studio({dir,getStatus:()=>({ready:true,skill:true}),run:()=>{throw Error('Unexpected AI call')}})
server.listen(0,'127.0.0.1');await once(server,'listening')
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1440,height:940}})
 p.setDefaultTimeout(6000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.click('#compose56')
 const ready=()=>p.waitForFunction(()=>!document.querySelector('[data-act=layersSave]').disabled)
 const png=async()=>Buffer.from(await p.locator('#lc').evaluate(c=>c.toDataURL().split(',')[1]),'base64')
 const rows=['文件,商品,主题,原片SHA256,成图SHA256,与B版RGB平均绝对差'],seen=new Set()
 if(out)fs.mkdirSync(out,{recursive:false})
 for(const [i,[id,title]] of examples.entries()){
  await p.selectOption('#lsrc','e'+i)
  await ready()
  assert.doesNotMatch(await p.innerText('#ltip'),/压住商品/)
  const data=await png(),meta=await sharp(data).metadata()
  assert.deepEqual([meta.width,meta.height,meta.format],[1254,1254,'png'])
  const name=id+'-'+(i<5?'0'+(i+2):'01')+'.png'
  let delta=''
  if(i<5){
   const a=await read(data),b=await read(path.join(root,'榨汁器-B版保真六图/images/0'+(i+2)+'.png'))
   let d=0
   for(let j=0;j<a.length;j++)d+=Math.abs(a[j]-b[j])
   delta=(d/a.length).toFixed(9)
   console.log(name,delta,'channel difference sum',d)
   assert.ok(+delta<1,'Check fonts, material and layer alignment')
  }
  if(out)fs.writeFileSync(path.join(out,name),data)
  seen.add(hash(data))
  rows.push([name,id,title,hash(fs.readFileSync(ref(id))),hash(data),delta].join(','))
 }
 assert.equal(seen.size,14)
 if(out){
  fs.writeFileSync(path.join(out,'复核.csv'),'\ufeff'+rows.join('\n')+'\n')
  await p.selectOption('#lsrc','e3');await ready()
  await p.screenshot({path:path.join(out,'工作台.png')})
  await p.setContent('<body style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;background:#eae9e6"></body>')
  for(const row of rows.slice(1)){
   const data=fs.readFileSync(path.join(out,row.split(',')[0]))
   await p.evaluate(async src=>{const img=new Image();img.src=src;img.style.width='100%';await img.decode();document.body.append(img)},'data:image/png;base64,'+data.toString('base64'))
  }
  await p.screenshot({path:path.join(out,'总览.jpg'),fullPage:true,quality:87})
  await p.goto('http://127.0.0.1:'+server.address().port)
 }else await p.click('#close')
 await p.setInputFiles('#files',ref('07'))
 await p.waitForSelector('.raw')
 await p.click('#compose56');await ready()
 await p.selectOption('#stock56','bg72');await ready()
 const preview=await png()
 const dl=p.waitForEvent('download')
 await p.click('[data-act=layersSave]')
 const file=await dl
 assert.equal(hash(fs.readFileSync(await file.path())),hash(preview))
 await p.fill('#lh','保真验证')
 await p.selectOption('[data-key=align]','left')
 await p.click('#store56')
 await p.selectOption('#lsrc','e5');await ready()
 await p.click('#apply56')
 assert.equal(await p.inputValue('#lh'),'床头一盏灯')
 assert.equal(await p.inputValue('[data-key=align]'),'left')
 await p.selectOption('#lsrc','0');await ready()
 assert.equal(await p.inputValue('#lh'),'')
 await p.selectOption('#mode56','white');await ready()
 assert.equal(await p.isVisible('#lh'),false)
 const white=await png()
 await p.setInputFiles('#lbg',ref('02'));await ready()
 assert.equal(hash(await png()),hash(white))
 await p.setViewportSize({width:390,height:844})
 assert.ok(await p.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+1))
 assert.deepEqual(errors,[])
 console.log('V5.6 real source renders, copy isolation, white lock, mobile layout OK')
}finally{
 await browser.close();server.close()
 fs.rmSync(dir,{recursive:true,force:true})
}