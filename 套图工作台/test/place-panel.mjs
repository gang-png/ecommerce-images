import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {studio} from '../server.mjs'
import {defaultState,shots} from '../public/model.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
function fixture(first=false){
 const cfg={...defaultState(),sequence:'commercial',board:{sales:{},rows:Array.from({length:6},()=>({}))}}
 if(first)Object.assign(cfg,{platform:'亚马逊',language:'无新增文字'})
 const items=shots(cfg).map((v,i)=>({title:v.title,file:i+'.png',problems:[]}))
 const start=first?1:0
 const drafts=[{i:start,slot:0,file:'front.png',mode:'place24',copy:'放在窗边'},{i:3+start,slot:3,file:'scene.png',mode:'spread24'},{i:3,file:'other.png',mode:'place24'}]
 items[start].previous=items[start].file
 items[start+3].previous=items[start+3].file
 items[start].file=drafts[0].file
 items[start+3].file=drafts[1].file
 const rows=items.map(()=>({risk:0}))
 const close={rows,single:true,touch:true,result:true,evidence:'手拿原物'}
 const after={...close,rows:rows.map((r,i)=>i===start+1?{risk:1,reason:'需确认原标'}:r)}
 const before={score:[3,4,4,4],light:1,variety:1}
 const rounds=[{slots:[0,3],reason:'原片复核通过',vote:{before,after:{score:[4,4,4,5],light:2,variety:2}}}]
 return {id:'review',state:'done',cfg,items,refs:[],card21:{total:82,points:Array(7).fill(4),action:2},
  choice23:{used:false,close},place24:{used:true,slots:[0,3],prior:{total:78},reason:'<svg onload=alert(1)>',drafts,after,rounds,list:{pass:true},
   rows:[{slot:start+1,why:'轮廓清楚'}]}}
}
test('原片入景只标记交付文件，兼容白底首位、无字、保留前稿和旧任务',async t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'place-panel-'))
 const server=studio({dir,getStatus:()=>({ready:true}),run:()=>assert.fail('界面复测不应出图')})
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const browser=await chromium.launch({channel:'chrome'})
 t.after(()=>browser.close())
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(8000)
 let job
 await page.route('**/api/info',r=>r.fulfill({json:{ready:true,active:'review'}}))
 await page.route('**/api/job?*',r=>r.fulfill({json:job}))
 await page.route('**/api/file?*',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"/>'}))
 const open=async j=>{
  job=j
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForSelector('.evidence23')
 }
 const content=s=>page.locator(s).textContent()
 for(const first of [false,true]){
  await page.setViewportSize({width:first?390:1440,height:950})
  await open(fixture(first))
  await page.click('.place24 > summary')
  assert.match(await content('.place24 > summary'),first?/采用图 2、5/:/采用图 1、4/)
  assert.match(await content('.place24'),/轮廓清楚/)
  await page.click('.place24 details summary')
  assert.match(await content('.place24 details'),/4 \/ 4 \/ 4 \/ 5/)
  assert.equal(await page.locator('.place24 .adopted').count(),2)
  assert.equal(await page.locator('.place24 .buyerShots').count(),2)
  assert.equal(await page.locator('.place24 img').count(),5)
  assert.equal(await page.locator('.place24 svg').count(),0)
  assert.equal((await content('.place24')).includes('放在窗边'),!first)
  assert.match(await content('.evidence23'),/需确认原标/)
  assert.doesNotMatch(await content('.evidence23'),/手拿原物/)
  assert.match(await content('.art21'),/静态场景/)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
  await page.locator('.place24 button').first().click()
  await page.waitForSelector('#modal img')
 }
 const retained=fixture()
 retained.place24.used=false
 await open(retained)
 assert.equal(await page.locator('.place24 .adopted').count(),0)
 assert.match(await content('.place24 > summary'),/保留前稿/)
 assert.match(await content('.evidence23'),/手拿原物/)
 delete retained.place24
 await open(retained)
 assert.equal(await page.locator('.place24').count(),0)
 assert.deepEqual(errors,[])
})
