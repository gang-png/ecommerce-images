import test from 'node:test'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {studio} from '../server.mjs'
import {defaultState,shots} from '../public/model.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const cfg={...defaultState(),sequence:'commercial',board:{sales:{},rows:Array.from({length:6},()=>({}))}}
const previous='20261225-090000-aaaaaaaa',current='20261227-090000-bbbbbbbb'
const row=(id,version,score)=>({id,version,score,eligible:true,reason:'已核对六图',
 files:shots(cfg).map((_,i)=>'0'+(i+1)+(id===previous?'-v1.png':'-v2.png'))})
const old=row(previous,'V5.23',88),now=row(current,'V5.25',76)
const task=r=>({id:r.id,state:'done',cfg,refs:['ref-1.png'],
 items:shots(cfg).map((s,i)=>({title:s.title,file:r.files[i],problems:[]}))})
const src=(r,i)=>'/api/file?id='+r.id+'&name='+r.files[i]

test('跨版本整套选优按任务读取六图，保留本次预览和上一轮评分，支持待核与旧任务',async t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'series-panel-'))
 const server=studio({dir,getStatus:()=>({ready:true}),run:()=>assert.fail('回放禁止出图')})
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const browser=await chromium.launch({channel:'chrome'})
 t.after(()=>browser.close())
 const page=await browser.newPage()
 page.setDefaultTimeout(8000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/api/'))errors.push(r.url())})
 page.on('request',r=>{if(r.method()!=='GET')errors.push(r.method())})
 const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
 for(const r of [old,now]){
  mkdirSync(path.join(dir,r.id))
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
  writeFileSync(path.join(dir,r.id,'ref-1.png'),pixel)
  r.hashes=r.files.map((f,i)=>{
   const bytes=Buffer.concat([pixel,Buffer.from([i])])
   writeFileSync(path.join(dir,r.id,f),bytes)
   return hash(bytes)
  })
 }
 writeFileSync(path.join(dir,previous,'任务.json'),JSON.stringify(task(old)))
 await page.route('**/api/info',r=>r.fulfill({json:{ready:true,active:current}}))
 const panel=page.locator('.series25')
 const images=panel.locator('.seriesShots img')
 const audit=risk=>({single:true,touch:true,result:true,evidence:risk?'旧稿说明':'本轮实物接触',
  rows:now.files.map((_,i)=>({risk:i===3?risk:0,reason:'手部遮挡'}))})
 const open=async (selection25,retail25)=>{
  if(selection25)selection25.source=createHash('sha256').update(pixel).digest('hex')
  writeFileSync(path.join(dir,current,'任务.json'),JSON.stringify({...task(now),selection25,
   retail25,place24:{used:false,drafts:[],close:audit(1)},history24:{id:'上次任务',from:82,to:76,losses:[]}}))
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForSelector('.place24')
 }
 const verify=async r=>{
  const urls=await images.evaluateAll(xs=>Promise.all(xs.map(async x=>{await x.decode();return x.getAttribute('src')})))
  assert.deepEqual(urls,r.files.map((_,i)=>src(r,i)))
 }
 await open({winner:0,current:1,rows:[old,now],reason:'同一原片，整套选取'},
  {used:true,after:audit(0),reason:'已换成使用图 <svg onload=alert(1)>'})
 assert.match(await panel.locator(':scope > summary').innerText(),/历史 V5.23 入选/)
 assert.match(await page.locator('.place24').textContent(),/上次任务/)
 assert.match(await page.locator('.evidence23').textContent(),/采用新稿.*已换成使用图.*本轮实物接触/)
 assert.doesNotMatch(await page.locator('.evidence23').textContent(),/旧稿说明|手部遮挡/)
 assert.equal(await page.locator('.evidence23 svg').count(),0)
 assert.match(await page.locator('.viewer > .bar').innerText(),/本次出图/)
 await panel.locator('details summary').click()
 assert.match(await panel.innerText(),/本次 V5.25 · 入围 · 76 分/)
 await verify(old)
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:950})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
  await images.nth(3).click()
  assert.equal(await page.locator('#modal img').getAttribute('src'),new URL(src(old,3),page.url()).href)
  assert.match(await page.locator('#modal h2').innerText(),/历史 V5.23 · 图 4/)
  await page.click('#close')
 }
 await page.click('[data-item="2"]')
 assert.equal(await page.locator('.viewer a[download]').getAttribute('href'),src(now,2))
 await verify(old)
 await panel.locator('[data-series-job]').click()
 await page.waitForSelector('.series25',{state:'detached'})
 assert.equal(await page.locator('.viewer a[download]').getAttribute('href'),src(old,0))

 await open({winner:0,current:0,rows:[{...now,score:0,version:'V5.25"><img src=x>',reason:'<script>test()</script>'}],reason:'<svg onload=alert(1)>'})
 await verify(now)
 assert.match(await panel.textContent(),/暂无同原片/)
 assert.match(await panel.textContent(),/入选 · 0 分/)
 assert.equal(await panel.locator('img').count(),6)
 assert.equal(await panel.locator('svg,script,[data-series-job]').count(),0)
 await open({winner:null,current:0,rows:[{...now,eligible:false,score:null,files:[]}],reason:'需核实原标'},
  {used:false,after:audit(0),reason:'待确认接触位置'})
 assert.match(await page.locator('.evidence23').textContent(),/保留前稿.*待确认接触位置.*旧稿说明.*手部遮挡/)
 assert.match(await panel.textContent(),/待核.*需核实原标.*未入围 · 未评分/)
 assert.equal(await images.count(),0)
 for(const bad of [{eligible:false},{files:old.files.slice(1)},{files:[...old.files.slice(1),'../x.png']},{files:Array(6).fill('01-v1.png')},{id:'X:\\历史目录'}]){
  await open({winner:0,current:1,rows:[{...old,...bad},now]})
  assert.match(await panel.textContent(),/待核/)
  assert.equal(await panel.locator('img,button').count(),0)
 }
 await open(undefined)
 assert.equal(await panel.count(),0)
 assert.deepEqual(errors,[])
})
