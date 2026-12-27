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
function fixture(whiteFirst=false){
 const visual={editorial:26,rebuild:27,location27:'窗边早茶',anchor27:'横口两侧不遮挡',usage27:'一手稳住纸巾盒',contact:'dispense'}
 const cfg={...defaultState(),sequence:'commercial',board:{campaign:{visual,concepts:[]},sales:{},rows:Array.from({length:6},()=>({}))}}
 if(whiteFirst)cfg.platform='亚马逊'
 const items=shots(cfg).map((s,i)=>({title:s.title,file:'0'+(i+1)+'-v1.png',problems:[],copy:'成图文案',final20:{sha:'original'+i}}))
 const beforeFiles=items.map(t=>t.file)
 const hashes=()=>['source',...items.map(t=>t.final20.sha)]
 const close={hashes:hashes(),rows:items.map((t,i)=>({risk:0,reason:'实物依据 '+(i+1)})),single:false,touch:false,result:false,evidence:'前稿没有直接使用'}
 const drafts=[3,0,4].map(slot=>({slot,i:slot+Number(whiteFirst),file:'rebuild27-'+slot+'.png',sha:'new'+slot,copy:'候选句'+slot,mode:slot===3?'story27':slot===4?'decision26':'room27'}))
 for(const d of drafts.filter(t=>t.slot!==4))Object.assign(items[d.i],{file:d.file,final20:{sha:d.sha}})
 const after={...close,hashes:hashes(),single:true,touch:true,result:true,evidence:'指尖扶住纸巾盒，纸巾已从横口抽出'}
 const rebuild27={prior:{total:73},used:true,slots:[0,3],beforeFiles,close,after,drafts,rows:drafts.map(t=>({slot:t.i+1,why:'依据'+t.slot})),
  reason:'更新首图和使用图',skips:['选购问答未能核实'],idea:{why:'旧图只有白底',scene:'靠窗早餐桌'}}
 return {id:'sample',state:'done',automatic:true,cfg,items,refs:['ref-1.jpg'],card21:{hashes:hashes(),total:81,points:Array(7).fill(4),action:2},
  editorial26:{used:false,close,reason:'上轮摄影记录'},rebuild27}
}

test('重建面板按实际图位核对前稿、采用稿和动作结果，保护历史与待核状态',async t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'rebuild-panel-'))
 const server=studio({dir,getStatus:()=>({ready:true}),run:()=>assert.fail('回放禁止出图')})
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const browser=await chromium.launch({channel:'chrome'})
 t.after(()=>browser.close())
 const page=await browser.newPage()
 const errors=[]
 page.setDefaultTimeout(10000)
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
 const panel=page.locator('.rebuild27'),audit=page.locator('.evidence23'),editorial=page.locator('.editorial26')
 const names=locator=>locator.evaluateAll(images=>images.map(el=>new URL(el.src).searchParams.get('name')))
 for(const whiteFirst of [false,true]){
  const data=fixture(whiteFirst),p=data.rebuild27
  p.idea.scene+='<img src=x>'
  p.drafts.push({i:2,slot:0,file:'rebuild27-0.png'},{i:4,slot:3,file:'../foreign.png'})
  await open(data)
  const h=Number(whiteFirst)
  await panel.locator(':scope > summary').click()
  const pairs=panel.locator('.rebuildPair')
  assert.equal(await pairs.count(),3)
  assert.match(await panel.innerText(),/靠窗早餐桌<img src=x>.*横口两侧不遮挡.*一手稳住纸巾盒.*73 → 81/s)
  assert.match(await pairs.nth(1).innerText(),/真人使用示意.*已采用.*依据3.*指尖扶住纸巾盒/s)
  assert.match(await pairs.nth(2).innerText(),/重建前 · 沿用.*重建稿 · 未采用.*依据4/s)
  assert.deepEqual(await names(panel.locator('img')),['ref-1.jpg',...[0,3,4].flatMap(slot=>[p.beforeFiles[slot+h],'rebuild27-'+slot+'.png'])])
  assert.equal(await panel.locator('figure.chosen').count(),2)
  for(const prior of [audit,editorial]){
   assert.match(await prior.textContent(),/指尖扶住纸巾盒/)
   assert.doesNotMatch(await prior.textContent(),/前稿没有直接使用/)
  }
  await panel.locator('details summary').click()
  assert.match(await panel.innerText(),/选购问答未能核实/)
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:960})
   assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
   for(const button of await pairs.nth(1).locator('button').all()){
    await button.click()
    assert.deepEqual(await names(page.locator('#modal img')),await names(button.locator('img')))
    await page.click('#close')
   }
  }
  await page.locator('.viewer [data-item="2"]').click()
  assert(await panel.evaluate(el=>el.open&&el.querySelector('details').open))
 }
 const still=fixture()
 still.rebuild27.drafts[0].mode='room27'
 await open(still)
 for(const pane of [panel,audit,editorial]){
  assert.match(await pane.textContent(),/静态场景|原片静物入景/)
  assert.doesNotMatch(await pane.textContent(),/接触及用途结果可见|指尖扶住纸巾盒/)
 }
 for(const edit of [d=>d.rebuild27.after.hashes[2]='mismatch',d=>d.items[3].final20.sha='other',d=>d.rebuild27.drafts[0].sha='other']){
  const stale=fixture()
  edit(stale)
  await open(stale)
  assert.match(await panel.textContent(),/文件与复核记录不符/)
  assert.equal(await panel.locator('figure.chosen').count(),0)
  assert.match(await audit.textContent(),/待核/)
  assert.doesNotMatch(await editorial.textContent(),/指尖扶住纸巾盒|前稿没有直接使用/)
  assert.equal(await page.locator('.pending27').count(),6)
  assert.match(await page.locator('.alert27').innerText(),/缺少与当前文件匹配的大图复核/)
 }
 const held=fixture()
 held.rebuild27.after.rows[2]={risk:2,reason:'拉片方向发生变化'}
 held.rebuild27.after.rows[1]={risk:1,reason:'原标细节不清晰'}
 await open(held)
 assert.deepEqual(await page.locator('.pending27').allTextContents(),['待核','需重做'])
 await page.locator('.viewer [data-item="2"]').click()
 assert.match(await page.locator('.alert27').innerText(),/图 3 · 疑似偏差.*拉片方向发生变化/)
 const earlier=fixture()
 delete earlier.rebuild27
 delete earlier.cfg.board.campaign.visual.rebuild
 await open(earlier)
 assert.equal(await panel.count(),0)
 assert.equal(await editorial.count(),1)
 assert.deepEqual(errors,[])
})
