import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import os from 'node:os'
const root=path.dirname(fileURLToPath(import.meta.url))
const bench=process.env.E52_WORKBENCH||path.resolve(root,'../../套图工作台')
const sibling=(...a)=>path.join(path.dirname(root),...a)
const base=sibling('十款七图-V5.2-完整复测')
const {studio}=await import(pathToFileURL(path.join(bench,'server.mjs')))
const {status}=await import(pathToFileURL(path.join(bench,'codex.mjs')))
const keys=Array.from({length:10},(_,i)=>String(i+1).padStart(2,'0'))
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const original=k=>{const p=path.join(base,k);const id=fs.readFileSync(path.join(p,'latest.txt'),'utf8').trim();const dir=path.join(p,id);return {dir,j:read(path.join(dir,'任务.json'))}}
const old=new Map(keys.map(k=>[k,original(k)]))
const health=status()
if(!health.ready||!health.skill)throw Error('本机 Codex 或 ecom-five 未就绪。')
const packageRoot=path.join(os.homedir(),'.codex','skills','ecom-five')
const provenance=Object.fromEntries([...['server.mjs','codex.mjs','public/model.mjs','white-layout.cjs'].map(f=>['工作台/'+f,path.join(bench,f)]),...['SKILL.md','references/pixpix.md','references/review.md','scripts/check_image.py'].map(f=>['技能/'+f,path.join(packageRoot,f)])].map(([n,p])=>[n,sha(p)]))
const oldInfo=Object.fromEntries([...old].map(([k,{j,dir}])=>{if(j.items.length!==7||!j.items.every(i=>i.file)||j.refs.length!==1)throw Error('基线不完整 '+k);const ref=path.join(dir,j.refs[0]);const orig=path.join(path.dirname(base),'十款实测','原始样本',k+'.webp');if(sha(ref)!==sha(orig))throw Error('原图不一致 '+k);return [k,{name:j.cfg.name,baseline:j.id,referenceSHA256:sha(ref)}]}))
const token=fs.openSync(path.join(root,'运行锁'),'wx')
const write=(p,o)=>{const f=path.join(root,p),tmp=f+'.tmp';fs.writeFileSync(tmp,JSON.stringify(o,null,2));fs.renameSync(tmp,f)}
const q=keys.slice();let stop=false;const active={}, failures=[]
const flagged=i=>!!(i?.file&&(i.problems?.length||i.unknown||/待核|需重做|需要重做/.test(i.review||'')))
const redo=i=>!!(i?.file&&/需重做|需要重做/.test(i.review||''))
const white=i=>!!(i?.file&&i.size&&!i.problems?.length)
const current=k=>{const p=path.join(root,k),latest=path.join(p,'latest.txt');if(!fs.existsSync(latest))return {};const id=fs.readFileSync(latest,'utf8').trim(),dir=path.join(p,id);return {dir,j:read(path.join(dir,'任务.json'))}}
const rowsNow=()=>keys.flatMap(key=>{const v=old.get(key),n=current(key);return v.j.items.map((i,index)=>({key,name:v.j.cfg.name,slot:index+1,title:i.title,old:i,now:n.j?.items[index],oldDir:v.dir,newDir:n.dir,newState:n.j?.state||'queued'}))})
const stats=rows=>{const n=side=>({成图:rows.filter(r=>r[side]?.file).length,复核:rows.filter(r=>flagged(r[side])).length,明确重做:rows.filter(r=>redo(r[side])).length,首图白边通过:rows.filter(r=>r.slot===1&&white(r[side])).length});return {V52:n('old'),V53:n('now'),已生成首图:rows.filter(r=>r.slot===1&&r.now?.file).length}}
const started=new Date().toISOString()
const tracker=(state='running')=>{const rows=rowsNow();const s=stats(rows);write('进度.json',{state,started,checked:new Date().toISOString(),pid:process.pid,...s,active,failures,未启动:q});console.log(JSON.stringify({state,...s,active,failures}));return {rows,s}}
async function one(k){
 const v=old.get(k),dir=path.join(root,k)
 const app=studio({dir});app.listen(0,'127.0.0.1');await once(app,'listening')
 const url='http://127.0.0.1:'+app.address().port
 const get=async p=>{const r=await fetch(url+'/api/'+p);const j=await r.json();if(!r.ok||j.error)throw Error(j.error||r.status);return j}
 try{
  const exists=current(k)
  if(exists.j?.items.every(x=>x.file))return
  const h=await get('info');if(!h.ready)throw Error(h.note)
  const original=fs.readFileSync(path.join(v.dir,v.j.refs[0]))
  const data=exists.j?{parent:exists.j.id,index:-1}:{cfg:v.j.cfg,whiteLayout:true,images:['data:image/webp;base64,'+original.toString('base64')]}
  const http=await fetch(url+'/api/generate',{method:'POST',headers:{Origin:url,'X-Studio':h.csrf,'Content-Type':'application/json'},body:JSON.stringify(data)})
  let j=await http.json();if(!http.ok||!j.id)throw Error(j.error||'没有任务编号')
  fs.writeFileSync(path.join(dir,'latest.txt'),j.id);active[k]={图位:j.step+1,任务:j.id};tracker()
  while(j.state==='running'){
   if(fs.existsSync(path.join(root,'停止继续排队.txt')))stop=true
   await delay(12000)
   j=await get('job?id='+encodeURIComponent(j.id));active[k]={图位:j.step+1,任务:j.id};tracker()
  }
  if(j.state!=='done')throw Error(j.note||j.state)
  if(sha(path.join(dir,j.id,j.refs[0]))!==oldInfo[k].referenceSHA256)throw Error('新旧参考图指纹不一致')
 }finally{delete active[k];app.close()}
}
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const img=(dir,i)=>dir&&i?.file?path.relative(root,path.join(dir,i.file)).split(path.sep).map(encodeURIComponent).join('/'):''
function report(rows,s){
 const fileRows=[['样本','商品','图位','用途','V5.2复核','V5.2重做','V5.2记录','V5.2检查项','V5.3已成图','V5.3复核','V5.3重做','V5.3记录','V5.3检查项']].concat(rows.map(r=>[r.key,r.name,r.slot,r.title,flagged(r.old),redo(r.old),r.old.review,r.old.problems?.join('；'),!!r.now?.file,flagged(r.now),redo(r.now),r.now?.review,r.now?.problems?.join('；')]))
 fs.writeFileSync(path.join(root,'逐图复测.csv'),'\uFEFF'+fileRows.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'))
 const cell=(dir,i)=>{const f=img(dir,i);return f?'<a href="'+f+'"><img loading="lazy" src="'+f+'"></a><p>'+(redo(i)?'明确重做 · ':flagged(i)?'需复核 · ':'未触发复核 · ')+esc([i.review,...(i.problems||[])].filter(Boolean).join('；'))+'</p>':'<p>尚未产出</p>'}
 const table=Object.entries({成图:'已生成',复核:'触发复核（含重做）',明确重做:'明确重做',首图白边通过:'首图白边通过'}).map(([k,t])=>'<tr><th>'+t+'</th><td>'+s.V52[k]+'</td><td>'+s.V53[k]+'</td></tr>').join('')
 const cards=rows.map(r=>'<section><h2>'+r.key+' '+esc(r.name)+' · 图 '+r.slot+' '+esc(r.title)+'</h2><div class="pair"><div><b>V5.2</b>'+cell(r.oldDir,r.old)+'</div><div><b>V5.3</b>'+cell(r.newDir,r.now)+'</div></div></section>').join('')
 fs.writeFileSync(path.join(root,'复测对照.html'),'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>V5.3 十款七图完整复测</title><style>body{max-width:1050px;margin:40px auto;padding:0 14px;font:16px/1.6 Microsoft YaHei,sans-serif;color:#223431}img{width:100%;max-width:440px;display:block;border-radius:6px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:15px}section{border-top:1px solid #c7d0cd;margin-top:25px}th,td{border:1px solid #c7d0cd;padding:4px 14px}p{overflow-wrap:anywhere}</style><h1>V5.3 十款七图完整复测</h1><p>同原图、同商品配置、相同七图位置。工作台自动标记，不等同于人工验收。新版独立复测为10张透明原图铺白底和60张新生成图；旧版保真候选及V5.3已有选片不计入本次。未产出的图不能记为通过。</p><table><tr><th>指标</th><th>V5.2</th><th>V5.3</th></tr>'+table+'</table><p><a href="逐图复测.csv">逐图数据</a></p>'+cards+'</html>')
}
try{
 write('测试依据.json',{started,并行:3,样本:oldInfo,版本指纹:provenance})
 tracker()
 await Promise.all(Array.from({length:3},async()=>{while(!stop&&q.length&&!fs.existsSync(path.join(root,'停止继续排队.txt'))){const k=q.shift();try{await one(k)}catch(e){failures.push({样本:k,原因:String(e.message).slice(0,300)});stop=true;tracker()}}}))
 const rows=rowsNow(), s=stats(rows)
 report(rows,s)
 tracker(s.V53.成图===70?'complete':failures.length?'blocked':'paused')
 if(s.V53.成图!==70)process.exitCode=1
}finally{fs.closeSync(token);fs.unlinkSync(path.join(root,'运行锁'))}
