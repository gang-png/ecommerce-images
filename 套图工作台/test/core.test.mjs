import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {studio} from '../server.mjs'
import {defaultState,validate,shots,summary,mainLayout,noCopy,shotNotes,copyConflicts} from '../public/model.mjs'
import {promptFor,checkFile,readReview} from '../codex.mjs'
const sample=fileURLToPath(new URL('../../电商出图/十款实测',import.meta.url))
const fixture=path.join(sample,'生成测试','02a.png')
const ref='data:image/webp;base64,'+fs.readFileSync(path.join(sample,'原始样本','02.webp')).toString('base64')
test('按品类分配七图镜头，包装提醒不污染五图',async()=>{
 const {sevenCue,packagingRisk}=await import('../public/model.mjs')
 const cfg={...defaultState(),sequence:'pixpix'}
 for(const name of ['台灯','榨汁器','提梁饭盒','格纹衬衫','运动鞋','头戴式耳机','瓶装咖啡','泵装洗手液','手提包','会议椅']){
  const c={...cfg,name}
  const cues=shots(c).map(s=>sevenCue(c,s))
  assert.equal(cues[0],'')
  assert.equal(new Set(cues).size,7)
  assert.equal(packagingRisk(c),/瓶装|泵装/.test(name))
  assert.equal(sevenCue({...c,sequence:'standard'},shots(c)[1]),'')
 }
})
test('七图单独启用，白底、两张场景和四张说明各有用途',()=>{
 const base=validate({...defaultState(),name:'多口袋加绒马甲',sequence:'pixpix'})
 assert.throws(()=>validate({...defaultState('detail'),sequence:'pixpix'}))
 assert.throws(()=>validate({...base,smart:false}))
 assert.deepEqual(shots(base).map(s=>s.title),['白底全貌','日常场景','操作场景','材质细节','功能演示','使用方法','选购说明'])
 for(const c of [base,{...base,language:'无新增文字'},{...base,platform:'亚马逊',language:'英文'}]){
  const plan=shots(c)
  assert.equal(plan.filter(s=>s.white).length,1)
  assert.equal(plan.filter(s=>noCopy(c,s)).length,c.language==='无新增文字'?7:3)
  for(const [i,s] of plan.entries()){
    const prompt=promptFor(c,'generate',plan,i,false)
    assert.ok(summary(c).includes(shotNotes(c,s)))
    assert.equal(prompt.includes('严禁新增任何文字'),noCopy(c,s))
    assert.equal(prompt.includes('RGB(255,255,255)'),i===0)
    assert.equal(prompt.includes('## 画面与文字'),!noCopy(c,s))
    assert.ok(!prompt.includes('## 示例 ·'))
    if(!s.white)assert.ok(prompt.includes(shotNotes(c,s)))
    if(!noCopy(c,s))assert.ok(prompt.includes('## 跨图复核'))
  }
 }
 const five=summary({...base,sequence:'standard'})
 assert.match(shotNotes(base,shots(base)[1]),/头顶、下摆留空/)
 assert.match(shotNotes(base,shots(base)[4]),/引线落在对应的袋口/)
 assert.match(shotNotes(base,shots(base)[5]),/胸袋、腰线和下袋须等高/)
 assert.match(shotNotes(base,shots(base)[6]),/同人同尺度正背上身对照/)
 assert.match(five,/优先讲分开放/)
 assert.match(five,/背面确认版型/)
 assert.doesNotMatch(five,/真羊毛|澳洲进口/)
 const glove=summary({...base,name:'军绿色连指手套'})
 assert.match(glove,/拇指朝向/)
 assert.doesNotMatch(glove,/门襟|袋位分工/)
 for(const item of JSON.parse(fs.readFileSync(path.join(sample,'sources.json'),'utf8'))){
  const cfg={...base,name:item.title||item.name||''}
  assert.equal(new Set(shots(cfg).map((s,i)=>promptFor(cfg,'generate',shots(cfg),i,false))).size,7)
 }
})
test('只对照本款同一部件的相反陈述，旧回复可兼容',()=>{
 const c={...defaultState(),brief:'内胆可拆卸。外层可水洗。内胆不可水洗。'}
 assert.deepEqual(copyConflicts(c),[])
 assert.deepEqual(copyConflicts(c,[{copy:'内胆不可拆卸'}]),['内胆的拆卸说明前后冲突'])
 assert.deepEqual(copyConflicts(c,[{copy:'外层禁止水洗，挂绳可拆卸'}]),['外层的水洗说明前后冲突'])
 assert.deepEqual(copyConflicts({...c,brief:'内胆可机洗。内胆不能机洗。'}),['内胆的机洗说明前后冲突'])
 assert.deepEqual(readReview('待核，旧版。'),{review:'待核，旧版。'})
 assert.match(readReview('我会按要求生成，生成后会核对。').review,/待核，图像已保存/)
 assert.match(readReview('已完成。\n画面记录｜无字｜公园上身').frame,/公园上身/)
 assert.deepEqual(readReview('待核。\n画面记录｜前襟｜按扣｜近景'),{review:'待核。',copy:'前襟｜按扣',frame:'近景'})
})
test('七图任务复用读图记录，隔离带字参考，不追加生成轮次',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-seven-'))
 const seen=[]
 const s=studio({dir,getStatus:()=>({ready:true}),check:()=>({size:'1254 × 1254',problems:[]}),run:async({prompt,files})=>{
   const i=seen.length
   seen.push({prompt,style:files.slice(1).map(f=>path.basename(f))})
   return {image:fixture,answer:'待核。\n画面记录｜'+(i===3?'内胆可拆卸':i===6?'内胆不可拆卸':'无字')+'｜镜头记录'+i}
 }})
 s.listen(0,'127.0.0.1');await once(s,'listening')
 try{
   const origin='http://127.0.0.1:'+s.address().port
   const get=p=>fetch(origin+'/api/'+p).then(r=>r.json())
   const {csrf}=await get('info')
   const cfg={...defaultState(),sequence:'pixpix'}
   const res=await fetch(origin+'/api/generate',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Studio':csrf},body:JSON.stringify({cfg,images:[ref]})})
   const j=await get('job?id='+(await res.json()).id)
   assert.equal(j.state,'done')
   assert.equal(seen.length,7)
   assert.deepEqual(seen.map(r=>r.style),[[],[],['02-v1.png'],[],['04-v1.png'],['04-v1.png'],['04-v1.png']])
   assert.match(seen[2].prompt,/镜头记录1/)
   assert.match(seen[6].prompt,/内胆可拆卸/)
   assert.match(j.note,/拆卸说明前后冲突/)
   assert.match(fs.readFileSync(path.join(dir,j.id,'制作记录.md'),'utf8'),/镜头记录6/)
 }finally{
   s.close()
   if(path.dirname(dir)===os.tmpdir()&&path.basename(dir).startsWith('studio-seven-'))fs.rmSync(dir,{recursive:true,force:true})
 }
})
test('白底原片按次选用，检查失败时不发起生图。历史版本可换回，其他图保留',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-white-'))
 const calls=[]
 let accept=false
 const s=studio({dir,getStatus:()=>({ready:true}),check:(file,cfg,white)=>{
   assert.ok(fs.existsSync(file))
   return {size:'800 × 800',problems:white&&!accept?['外圈非全白']:[]}
 },run:async({files})=>{calls.push(files.length);return {image:fixture,answer:'待核。'}}})
 s.listen(0,'127.0.0.1');await once(s,'listening')
 try{
  const origin='http://127.0.0.1:'+s.address().port
  const get=p=>fetch(origin+'/api/'+p).then(r=>r.json())
  const {csrf,preserveWhite}=await get('info')
  assert.equal(preserveWhite,true)
  const post=async d=>{
   const res=await fetch(origin+'/api/generate',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Studio':csrf},body:JSON.stringify(d)})
   const j=await res.json()
   return res.ok?get('job?id='+j.id):j
  }
  const cfg={...defaultState(),sequence:'pixpix'}
  const batch={cfg,images:[ref],preserveWhite:true}
  assert.match((await post({...batch,cfg:defaultState()})).error,/仅白底首图/)
  assert.match((await post(batch)).error,/外圈非全白/)
  assert.equal(calls.length,0)
  assert.deepEqual(fs.readdirSync(dir),[])
  accept=true
  const orig=await post(batch)
  assert.equal(orig.state,'done')
  assert.equal(orig.items[0].original,true)
  assert.equal(orig.items[0].file,'ref-1.webp')
  const served=await fetch(origin+'/api/file?id='+orig.id+'&name='+orig.items[0].file)
  assert.equal(served.headers.get('content-type'),'image/webp')
  assert.deepEqual(Buffer.from(await served.arrayBuffer()),Buffer.from(ref.split(',')[1],'base64'))
  assert.equal(calls.length,6)
  const rendered=await post({parent:orig.id,index:0})
  assert.equal(calls.at(-1),1)
  assert.equal(rendered.items[0].file,'01-v1.png')
  const back=await post({parent:rendered.id,index:0,preserveWhite:true})
  assert.equal(back.items[0].original,true)
  assert.equal(back.items[0].priorFile,'01-v1.png')
  assert.equal(back.items[6].file,rendered.items[6].file)
  assert.equal(calls.length,7)
  const detail=await post({parent:back.id,index:3,revision:'修改近景'})
  assert.equal(detail.items[0].file,'ref-1.webp')
  assert.equal(calls.length,8)
  assert.equal((await get('job?id='+rendered.id)).items[0].file,'01-v1.png')
 }finally{
  s.close()
  if(path.dirname(dir)===os.tmpdir()&&path.basename(dir).startsWith('studio-white-'))fs.rmSync(dir,{recursive:true,force:true})
 }
})
test('所有主图编排共用单图优化，白底、无字和详情页单独处理',()=>{
 const normal=defaultState()
 const custom={...normal,smart:false,order:[5,3,2,0,1,4,6,7],counts:[0,0,0,2,0,1,0,0]}
 for(const cfg of [normal,{...normal,sequence:'xiaoxiao'},custom]){
  const order=shots(validate(cfg))
  const layout=mainLayout(cfg,order)
  assert.ok(layout&&summary(cfg).includes(layout))
  for(const [i,shot] of order.entries()){
   const prompt=promptFor(cfg,'generate',order,i,false)
   assert.ok(prompt.includes(mainLayout(cfg,[shot])))
   assert.equal(prompt.includes('## 先选信息，再排画面'),!shot.white)
   assert.ok(!prompt.includes('办公杯场景'))
  }
  const noText=validate({...cfg,language:'无新增文字'})
  const plain=shots(noText)
  assert.deepEqual(plain.map(p=>p.title),order.map(p=>p.title))
  for(const [i,shot] of plain.entries()){
   const prompt=promptFor(noText,'generate',plain,i,false)
   assert.ok(!prompt.includes('## 先选信息，再排画面'))
   assert.ok(prompt.includes('严禁新增任何文字'))
   assert.ok(prompt.includes(mainLayout(noText,[shot])))
  }
 }
 const detail=defaultState('detail')
 assert.equal(mainLayout(detail,shots(detail)),'')
 assert.ok(!promptFor(detail,'generate',shots(detail),0,false).includes('## 先选信息，再排画面'))
 assert.deepEqual(shots(custom).map(p=>p.title),['纯白底图','使用场景 1','使用场景 2'])
 assert.equal(shots(normal).length,5)
})
test('小晓五图与旧任务共存，明确白底与无字要求优先',()=>{
 const old={...defaultState(),name:'黑色V领多口袋加绒马甲'}
 delete old.sequence
 const legacy=validate(old)
 assert.deepEqual(shots(legacy).map(x=>x.title),['营销主图','核心卖点','细节特写','使用场景','规格选购'])
 const cfg=validate({...old,sequence:'xiaoxiao'})
 const plan=shots(cfg)
 assert.deepEqual(plan.map(x=>x.title),['点击图','场景图','细节图','信任图','促单图'])
 assert.equal(new Set(plan.map(x=>x.group)).size,5)
 assert.deepEqual(shots(validate(JSON.parse(JSON.stringify(cfg)))),plan)
 const instructions=plan.map((p,i)=>promptFor(cfg,'generate',plan,i,i>0))
 assert.equal(new Set(instructions).size,5)
 plan.forEach((p,i)=>{
   assert.ok(instructions[i].includes(p.purpose))
   assert.ok(summary(cfg).includes(p.purpose))
   assert.ok(!instructions[i].includes('三组口袋'))
 })
 assert.ok(!promptFor(legacy,'generate',shots(legacy),1,true).includes(plan[1].purpose))
 assert.throws(()=>validate({...defaultState('detail'),sequence:'xiaoxiao'}))
 assert.throws(()=>validate({...cfg,smart:false}))
 const plain=validate({...cfg,platform:'亚马逊',language:'无新增文字'})
 const shown=shots(plain)
 assert.deepEqual(shown.map(x=>x.white),[true,false,false,false,false])
 assert.notEqual(shown[4].purpose,plan[4].purpose)
 for(const i of shown.keys())assert.ok(promptFor(plain,'generate',shown,i,i>1).includes('严禁新增任何文字'))
 assert.ok(promptFor(plain,'generate',shown,0,false).includes('255,255,255'))
})
test('智能五图、详情页、无字首图及自定义图位',()=>{
 const cfg=defaultState()
 assert.equal(shots(cfg).length,5)
 assert.equal(shots(defaultState('detail')).length,6)
 cfg.platform='亚马逊'
 assert.equal(shots(cfg)[0].white,true)
 const prompt=promptFor(cfg,'generate',shots(cfg),0,false)
 assert.match(prompt,/严禁新增任何文字/)
 assert.match(prompt,/255,255,255/)
 assert.match(prompt,/ecom-five/)
 cfg.smart=false;cfg.order=[3,0,6,1,2,5,4,7];cfg.counts=[0,0,0,2,0,1,0,0]
 assert.deepEqual(shots(validate(cfg)).map(s=>s.title),['使用场景 1','使用场景 2','纯白底图'])
 assert.throws(()=>validate({...cfg,order:[1,1,2,3,4,5,6,7]}))
 assert.throws(()=>validate({...cfg,counts:Array(8).fill(0)}))
 assert.throws(()=>validate({...cfg,counts:Array(8).fill(3)}))
})
test('实测样本用真实脚本检查比例与白底外圈',()=>{
 const r=checkFile(fixture,defaultState(),false)
 assert.equal(r.size,'1254 × 1254')
 assert.equal(r.problems.length,0)
 assert.equal(checkFile(fixture,defaultState('detail'),true).problems.length,2)
 const shoe=checkFile(path.join(sample,'生成测试','05b.png'),defaultState(),true)
 assert.match(shoe.problems[0],/外圈非全白/)
})
test('本机请求限制、失败保留、部分改版、断点续做',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-core-'))
 let calls=0
 const s=studio({dir,getStatus:()=>({ready:true}),run:async({files,prompt})=>{
  calls++
  if(calls===2)throw Error('模拟服务中断')
  if(calls===3){
   assert.equal(files.length,4)
   assert.match(prompt,/此图上版/)
   assert.match(prompt,/调亮/)
  }
  return {image:fixture,answer:'待核。'}
 },check:()=>({size:'1254 × 1254',problems:[]})})
 s.listen(0,'127.0.0.1');await once(s,'listening')
 try{
  const origin='http://127.0.0.1:'+s.address().port
  const get=p=>fetch(origin+'/api/'+p).then(r=>r.json())
  const {csrf}=await get('info')
  const post=(p,data,headers={})=>fetch(origin+'/api/'+p,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Studio':csrf,...headers},body:JSON.stringify(data)})
  const cfg=defaultState(),batch={cfg,images:[ref,ref,ref]}
  assert.equal((await post('generate',batch,{Origin:'http://example.test'})).status,403)
  assert.equal((await post('generate',batch,{'X-Studio':'bad'})).status,403)
  assert.equal((await post('generate',{cfg,images:[ref,ref,ref,ref]})).status,400)
  assert.equal((await post('generate',{cfg,images:['data:image/png;base64,AAAA']})).status,400)
  assert.equal((await fetch(origin+'/api/file?id=xyz&name=foo')).status,400)
  assert.equal(calls,0)
  async function submit(payload){
   const j=await (await post('generate',payload)).json()
   return get('job?id='+j.id)
  }
  const interrupted=await submit(batch)
  assert.equal(interrupted.state,'error')
  assert.equal(interrupted.items.filter(r=>r.file).length,1)
  const redo=await submit({parent:interrupted.id,index:0,revision:'调亮'})
  assert.equal(redo.items.filter(r=>r.file).length,1)
  assert.equal(calls,3)
  const resume=await submit({parent:redo.id,index:-1})
  assert.equal(calls,7)
  assert.equal(resume.state,'done')
  assert.equal((await get('history')).length,3)
  for(const job of [interrupted,redo,resume])assert.ok(fs.existsSync(path.join(dir,job.id,'制作记录.md')))
  assert.equal((await get('job?id='+interrupted.id)).state,'error')
 }finally{
  s.close()
  if(path.dirname(dir)===os.tmpdir()&&path.basename(dir).startsWith('studio-core-'))fs.rmSync(dir,{recursive:true,force:true})
 }
})

test('V5.4 七图只对明确重复记录和无字违规报警',async()=>{
 const {frameIssues}=await import('../public/model.mjs')
 const c={...defaultState(),sequence:'pixpix'},plan=shots(c)
 const items=[{}, {file:'02.png',frame:'近景，双手拉紧鞋带'}]
 assert.equal(frameIssues(c,plan,items,2,'近景双手拉紧鞋带','新增标题').length,2)
 assert.deepEqual(frameIssues(c,plan,items,2,'待核','无字'),[])
 assert.deepEqual(frameIssues({...c,sequence:'standard'},plan,items,2,'近景双手拉紧鞋带','新增标题'),[])
})
