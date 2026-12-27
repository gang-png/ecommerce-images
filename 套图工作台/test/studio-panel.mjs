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
function example({whiteFirst=false,accepted=[3,4],still=false}={}){
 const visual={editorial:26,rebuild:27,lifestyle:28,location27:'茶几',occasion:'厨房备餐',daylight:'左侧窗光',boundary:'原标不遮挡',doubt:'纸从哪边取'}
 const cfg={...defaultState(),sequence:'commercial',board:{campaign:{visual,concepts:[]},sales:{},rows:Array.from({length:6},()=>({}))}}
 if(whiteFirst)cfg.platform='亚马逊'
 const items=shots(cfg).map((s,i)=>({title:s.title,file:'0'+(i+1)+'-v1.png',problems:[],copy:'成图文案',final20:{sha:'old'+i}}))
 const hashes=()=>['source',...items.map(t=>t.final20.sha)]
 const card=total=>({total,points:Array(7).fill(4),hashes:hashes(),action:2})
 const review=evidence=>({hashes:hashes(),single:true,touch:true,result:true,evidence,rows:items.map((_,i)=>({risk:0,reason:'对应实物'+i}))})
 function round(key,modes,slots,total){
  const beforeFiles=items.map(t=>t.file),prior=card(total),close=review('前稿记录')
  const drafts=Object.entries(modes).map(([k,mode])=>({mode,slot:+k,i:+k+Number(whiteFirst),file:key+'-'+k+'.png',copy:'说明 '+k,sha:key+'-'+k}))
  for(const d of drafts)if(slots.includes(d.slot))Object.assign(items[d.i],{file:d.file,final20:{sha:d.sha}})
  const rows=drafts.map(d=>({slot:d.i+1,identity:d.slot!==0,visible:d.slot!==2,why:'单图依据'+d.slot}))
  const after=slots.length?review(key==='studio28'?'手指捏住纸巾，纸巾已抽出':'重建阶段静物'):null
  return {beforeFiles,prior,close,after,drafts,used:!!slots.length,slots,rows,reason:'保留原标和开口'}
 }
 const rebuild27=round('rebuild27',{0:'room27',3:'room27'},[0,3],68)
 const studio28=round('studio28',{0:'light28',2:'detail28',3:still?'light28':'touch28',4:'answer28'},accepted,73)
 Object.assign(studio28,{issues:[{slot:3,reason:'增加取用证据<img src=x>'}],list:{pass:false},idea:{why:'餐前备纸'},skips:['操作图无需替换'],rounds:[{slots:[2],reason:'未形成新视角'}]})
 return {id:'sample',state:'done',automatic:true,cfg,items,refs:['ref-1.jpg'],card21:card(accepted.length?81:73),rebuild27,studio28}
}

test('V5.28 采用率只计实景，按实际图位显示保留原因及上一轮换片结果',async t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'studio-panel-'))
 const server=studio({dir,getStatus:()=>({ready:true}),run:()=>assert.fail('只读回放禁止出图')})
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const browser=await chromium.launch({channel:'chrome'})
 t.after(()=>browser.close())
 const page=await browser.newPage()
 page.setDefaultTimeout(10000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.method()!=='GET')errors.push(r.method())})
 let job
 await page.route('**/api/info',r=>r.fulfill({json:{ready:true,active:'sample'}}))
 await page.route('**/api/job?*',r=>r.fulfill({json:job}))
 const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+i1CYAAAAASUVORK5CYII=','base64')
 await page.route('**/api/file?*',r=>r.fulfill({contentType:'image/png',body:pixel}))
 const open=async data=>{
  job=data
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForSelector('.viewer [data-item]')
 }
 const panel=page.locator('.studio28'),past=page.locator('.rebuild27')
 const names=locator=>locator.evaluateAll(images=>images.map(el=>new URL(el.src).searchParams.get('name')))
 for(const whiteFirst of [false,true]){
  const data=example({whiteFirst}),p=data.studio28,h=Number(whiteFirst)
  p.drafts.push({...p.drafts[0]}, {i:h+1,slot:1,file:'../unsafe.png'})
  await open(data)
  assert.match(await page.title(),/V5\.28/)
  await panel.locator(':scope > summary').click()
  const rows=panel.locator('.rebuildPair')
  assert.equal(await rows.count(),4)
  assert.match(await panel.innerText(),/两轮实景合计.*终稿保留 2 \/ 4 张，工坊复核无疑点 2 张/s)
  assert.match(await panel.innerText(),/实景采用 1 \/ 2（50%）.*厨房备餐.*左侧窗光.*原标不遮挡.*纸从哪边取.*餐前备纸.*采用 2 张新稿.*图 [45].*增加取用证据<img src=x>.*73 → 81/s)
  assert.match(await rows.first().innerText(),/保留前稿的原因.*商品一致性.*首图换序未胜出.*单图依据0/s)
  assert.match(await rows.nth(1).innerText(),/卖点证据.*未形成新视角/s)
  assert.match(await rows.nth(2).innerText(),/接触及用途结果可见.*纸巾已抽出/s)
  assert.deepEqual(await names(panel.locator('.layout28 img')),data.items.slice(h,h+5).map(t=>t.file))
  assert.deepEqual(await names(rows.locator('img')),[0,2,3,4].flatMap(k=>[p.beforeFiles[k+h],'studio28-'+k+'.png']))
  assert.equal(await panel.locator('figure.chosen').count(),2)
  assert.equal(await panel.locator('figure.retained').count(),2)
  assert.equal(await past.locator('figure.chosen').count(),2)
  assert.match(await past.textContent(),/前一轮.*68 → 73.*原片静物入景/s)
  assert.doesNotMatch(await past.textContent(),/纸巾已抽出|复核记录不符/)
  for(const pane of ['.evidence23','.editorial26']){
   assert.doesNotMatch(await page.locator(pane).textContent(),/静态场景|原片静物入景/)
  }
  assert.match(await page.locator('.art21').textContent(),/四案首图 · 原片静物入景.*营销第四格 · 核心用途可见/s)
  await panel.locator('details summary').click()
  assert.match(await panel.innerText(),/操作图无需替换/)
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:940})
   assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
   for(const image of await rows.nth(2).locator('img').all()){
    await image.click()
    assert.deepEqual(await names(page.locator('#modal img')),await names(image))
    await page.click('#close')
   }
  }
  await page.locator('.viewer [data-item="2"]').click()
  assert(await panel.evaluate(el=>el.open&&el.querySelector('details').open))
 }
 for(const options of [{still:true},{accepted:[]},{accepted:[4]}]){
  await open(example(options))
  for(const pane of [panel,page.locator('.evidence23'),page.locator('.editorial26')]){
   assert.match(await pane.textContent(),/静态场景|原片静物入景/)
   assert.doesNotMatch(await pane.textContent(),/纸巾已抽出/)
  }
  if(options.accepted)assert.match(await panel.textContent(),/实景采用 0 \/ 2/)
 }
 for(const change of [j=>j.studio28.drafts[2].sha='x',j=>j.studio28.after.hashes[3]='x',j=>j.items[3].final20.sha='x']){
  const stale=example()
  change(stale)
  await open(stale)
  assert.match(await panel.textContent(),/复核记录不符/)
  assert.doesNotMatch(await panel.textContent(),/实景采用 1|纸巾已抽出/)
  assert.equal(await panel.locator('figure.chosen').count(),0)
  assert.equal(await page.locator('.pending27').count(),6)
  assert.equal(await past.locator('figure.chosen').count(),2)
 }
 const earlier=example({accepted:[]})
 delete earlier.studio28
 delete earlier.cfg.board.campaign.visual.lifestyle
 await open(earlier)
 assert.equal(await panel.count(),0)
 assert.equal(await past.locator('figure.chosen').count(),2)
 assert.deepEqual(errors,[])
})
