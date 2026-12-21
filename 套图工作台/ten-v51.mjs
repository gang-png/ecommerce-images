import {studio} from './server.mjs'
import {defaultState} from './public/model.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../电商出图/十款七图-V5.1/',import.meta.url))
fs.mkdirSync(root,{recursive:true})
const products=[
['棕榈树台灯','琥珀色灯罩、树形支柱及装饰底座。床头阅读与手扶底座摆放。看灯罩纹理、照明位置和底座造型，不画开关和电线，不推断光效。'],
['手动柑橘榨汁器','黄色锥头与滤盘、透明接汁碗及右侧倒口。早餐台与半橙接触锥头。看锥面棱纹、滤盘孔和倒口，操作展示手转橙子，不添手柄。'],
['银色提梁饭盒','保留原叠层数、方形提梁、侧压条和连接点。午餐桌与提起动作。看接缝、侧扣和提梁，展示放稳，始终盖好，不画内部分格，不承诺密封或保温。'],
['蓝黑格纹衬衫','蓝黑白格纹，领口、长袖及门襟按原图，勿加胸袋。通勤与整理衣领。看格纹交点、门襟扣和袖口，演示理平袖口，无尺码面料承诺。'],
['拼色运动鞋','一双，保留鞋舌字标、白鞋带黄边与蓝色鞋头。街头上脚和系带动作，近拍鞋面拼接、交叉鞋带和双鞋配色。不展示未拍摄的鞋底与侧标。'],
['银灰头戴式耳机','网状头梁、银色双耳罩和侧杆按原图，勿补接口。桌边听歌与拿起耳机。看头梁网面、耳垫及双侧连接，演示双手戴好，不写降噪和续航。'],
['瓶装咖啡','金盖、棕瓶、原标和杯图不变。早餐咖啡角与拿取瓶子。局部看瓶盖、收腰握持及包装识别。手握瓶身放回桌面，不补重量数字、不写剂量、配方、产地。'],
['泵装洗手液','白瓶、黑泵嘴向画面右侧、绿叶柠檬原标。洗手台与按泵接取。聚焦泵头、按压及瓶身识别。不得补标签文字或容量，不承诺功效成分。'],
['深蓝手提包','拱形提把、两条纵向包带、深蓝色。通勤手提与从桌面提起。看包带连接、提把和包形，展示拎放，不添肩带、金属件、拉链和内部结构。'],
['红色会议椅','红色弧形靠背、透空腰部、五爪脚轮。会议室与手扶椅背移位。看弧面边缘、脚轮、靠背开口，展示推入桌侧。不要添加调节杆或宣称人体工学。']
]
let stop=false
const queue=products.map(([name,t],i)=>({key:String(i+1).padStart(2,'0'),name,t}))
async function one({key,name,t}){
 const dir=path.join(root,key),idfile=path.join(dir,'latest.txt')
 const prior=fs.existsSync(idfile)?fs.readFileSync(idfile,'utf8'):null
 if(prior&&JSON.parse(fs.readFileSync(path.join(dir,prior,'任务.json'))).items.every(i=>i.file))return
 const app=studio({dir})
 app.listen(0,'127.0.0.1');await once(app,'listening')
 try{
 const origin='http://127.0.0.1:'+app.address().port
 const get=async p=>await(await fetch(origin+'/api/'+p)).json()
 const info=await get('info')
 if(!info.ready)throw Error(info.note)
 const cfg={...defaultState(),platform:'抖音电商',sequence:'pixpix',name,brief:t+' 前三张无新增文字。后四张各一句具体简体中文短标题，必要时只加一个部位标注。用同一黑体字族，四边留足空白。仅参考本款原图，未知信息不承诺。'}
 const src=fs.readFileSync(path.join(root,'../十款实测/原始样本',key+'.webp'))
 const payload=prior?{parent:prior,index:-1}:{cfg,images:['data:image/webp;base64,'+src.toString('base64')]}
 let j=await(await fetch(origin+'/api/generate',{method:'POST',headers:{Origin:origin,'X-Studio':info.csrf,'Content-Type':'application/json'},body:JSON.stringify(payload)})).json()
 if(!j.id)throw Error(j.error)
 fs.writeFileSync(idfile,j.id)
 while(j.state==='running'){await delay(6000);j=await get('job?id='+j.id)}
 console.log(key,j.state,j.note)
 if(j.state!=='done')stop=true
 }finally{app.close()}
}
await Promise.all(Array.from({length:3},async()=>{while(!stop&&queue.length){try{await one(queue.shift())}catch(e){console.error(e);stop=true}}}))
