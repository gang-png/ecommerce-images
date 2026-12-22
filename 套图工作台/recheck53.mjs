import {studio} from './server.mjs'
import fs from 'node:fs'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
const runs=[
['06',6,'以第一张原始实物为唯一几何参考，放弃上版外形，完整呈现银灰色耳机，严格复制原图两只耳垫的倾角、间距与细短金属侧杆，保留头梁。深浅灰渐变摄影棚，顶部只写「银灰色头戴款」，留出安全边距。'],
['07',1,'早餐桌场景改为从桌面高度拍摄，主体咖啡瓶直立，近处白色早餐盘自然挡住瓶标下方三分之一，保留原瓶身上半部原标与金盖，原标下部小字和净含量完全在盘后。无手、无新增文字，暖阳、浅色背景。'],
['07',6,'改成金色宽盖和收腰瓶肩的局部选款图。仅展示从瓶盖到标贴上缘之前，所有商标、瓶贴及重量都在画框外，深咖啡背景，右上方一点柔光，标题仅「金盖收腰瓶」，留足边距。保留原图轮廓，不添加小字。']
]
await Promise.all(runs.map(async ([key,index,revision])=>{
 const dir=fileURLToPath(new URL('../电商出图/十款七图-V5.1/'+key+'/',import.meta.url))
 const pointer=dir+'v53-'+index+'.txt'
 if(fs.existsSync(pointer))return
 const parent=fs.readFileSync(dir+'latest.txt','utf8')
 const app=studio({dir})
 app.listen(0,'127.0.0.1');await once(app,'listening')
 try{
 const origin='http://127.0.0.1:'+app.address().port
 const get=async p=>await(await fetch(origin+'/api/'+p)).json()
 const info=await get('info')
 let j=await(await fetch(origin+'/api/generate',{method:'POST',headers:{Origin:origin,'X-Studio':info.csrf,'Content-Type':'application/json'},body:JSON.stringify({parent,index,revision})})).json()
 if(!j.id)throw Error(j.error)
 fs.writeFileSync(pointer,j.id)
 while(j.state==='running'){await wait(5000);j=await get('job?id='+j.id)}
 console.log(key,index,j.state,j.note,j.items[index].review)
 }finally{app.close()}
}))
