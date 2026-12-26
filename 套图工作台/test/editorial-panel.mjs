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
 const visual={editorial:26,contact:'dispense',beat:'晨光下的洗手台',lock:'露出盒身织标和图案',decision:'习惯往前抽纸，选正面开口',touch:'一手扶住盒身'}
 const cfg={...defaultState(),sequence:'commercial',board:{campaign:{visual,concepts:[]},sales:{},rows:Array.from({length:6},()=>({}))}}
 if(whiteFirst)cfg.platform='亚马逊'
 const items=shots(cfg).map((v,i)=>({title:v.title,file:(i+1)+'-v1.png',problems:[],copy:'成图文案 '+(i+1)}))
 const start=Number(whiteFirst),i=start+3
 const draft={i,slot:3,file:'editorial26-3.png',copy:'前方抽取'}
 items[i].file=draft.file
 const hashes=['source',...items.map(t=>t.file)]
 const close={rows:items.map((_,n)=>({risk:0,reason:'实物依据 '+(n+1)})),hashes,single:true,touch:false,result:false,evidence:'旧图未接触'}
 const after={...close,rows:close.rows.map((r,n)=>n===start+1?{risk:1,reason:'侧标笔画需确认'}:r),touch:true,result:true,evidence:'手扶盒身、纸张连续抽出'}
 return {id:'sample',state:'done',automatic:true,cfg,items,refs:[],
  claims25:{used:true,after:close},card21:{hashes,total:80,points:Array(7).fill(4),action:2},
  editorial26:{used:true,slots:[3],close,after,drafts:[draft],rows:[{slot:i+1,why:'纸张从横口抽出'}],reason:'标题清晰，已采用'}}
}

test('V5.26 商业摄影面板区分策划和实物，采用当前复验，兼容白底顺序和旧版',async t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'editorial-panel-'))
 const server=studio({dir,getStatus:()=>({ready:true}),run:()=>assert.fail('回放禁止出图')})
 t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const browser=await chromium.launch({channel:'chrome'})
 t.after(()=>browser.close())
 const page=await browser.newPage()
 const errors=[]
 page.setDefaultTimeout(8000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.method()!=='GET')errors.push(r.method())})
 let job
 await page.route('**/api/info',r=>r.fulfill({json:{ready:true,active:'sample'}}))
 await page.route('**/api/job?*',r=>r.fulfill({json:job}))
 await page.route('**/api/file?*',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"/>'}))
 const open=async data=>{
  job=data
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForSelector('.viewer [data-item]')
 }
 const panel=page.locator('.editorial26'),audit=page.locator('.evidence23')
 for(const whiteFirst of [false,true]){
  const data=fixture(whiteFirst)
  data.cfg.board.campaign.visual.lock+='<img src=x>'
  await open(data)
  const start=Number(whiteFirst)
  await panel.locator(':scope > summary').click()
  assert.match(await panel.innerText(),/晨光下的洗手台.*露出盒身织标和图案<img src=x>.*侧标笔画需确认.*一手扶住盒身.*手扶盒身、纸张连续抽出.*习惯往前抽纸，选正面开口/s)
  assert.match(await audit.textContent(),/需核对 1 张.*手扶盒身、纸张连续抽出.*侧标笔画需确认/)
  assert.doesNotMatch(await audit.textContent(),/旧图未接触/)
  const images=panel.locator('.editorialRow img')
  assert.deepEqual(await images.evaluateAll(nodes=>nodes.map(el=>new URL(el.src).searchParams.get('name'))),data.items.slice(start,start+5).map(t=>t.file))
  await panel.locator('details summary').click()
  assert.match(await panel.locator('.adopted').innerText(),/图 \d · 已采用.*纸张从横口抽出/s)
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:960})
   assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
   await images.nth(3).click()
   assert.equal(await page.locator('#modal h2').innerText(),'图 '+(start+4)+' · 本次成图')
   await page.click('#close')
  }
  await page.locator('.viewer [data-item="2"]').click()
  assert(await panel.evaluate(el=>el.open))
 }
 const risk=fixture()
 risk.editorial26.after.rows[3]={risk:2,reason:'纸口形状偏差'}
 await open(risk)
 assert.match(await panel.textContent(),/疑似偏差.*手扶盒身、纸张连续抽出.*纸口形状偏差/)
 const pending=fixture()
 pending.editorial26.after.hashes=[]
 await open(pending)
 assert.match(await audit.textContent(),/待核/)
 assert.doesNotMatch(await panel.textContent(),/旧图未接触|手扶盒身、纸张连续抽出/)
 const earlier=fixture()
 delete earlier.editorial26
 await open(earlier)
 assert.match(await panel.textContent(),/未确认直接使用.*旧图未接触/)
 delete earlier.cfg.board.campaign.visual.editorial
 await open(earlier)
 assert.equal(await panel.count(),0)
 assert.deepEqual(errors,[])
})
