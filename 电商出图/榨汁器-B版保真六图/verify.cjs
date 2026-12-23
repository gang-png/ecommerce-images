const fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert/strict')
const hash=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex')
process.chdir(__dirname)
const ref='../十款七图-V5.4/Dot基准复核/refs/02.webp'
const original='../V5.5实图对比/revision.png'
const views=[null,[640,554,1.36],[627,420,2.82],[627,-105,2.05],[74,-64,2.94],[627,231,1.8]]
const notes=['原样沿用B版生成首图','切面朝下未接触，手与橙为场景素材','原片纵棱特写，不推断滤孔数','碗内液面示意，不代表容量或出汁量','原片右侧倒口，引线指向黑色转角','透明原片等比居中铺白，含原有阴影']
async function check(){
 assert.equal(hash(ref),'61f76c926de8bec97952733fa174bc06d4409a95873e56bdf0d0a3d0945e3d89')
 assert.equal(hash(original),'81a2a7fbb5566a15f0432aef2f00b9ede25b9a76594765672aa2be1646b3b6c3')
 assert.equal(hash(original),hash('images/01.png'))
 const src=await sharp(ref).ensureAlpha().raw().toBuffer()
 const ids=new Set(),rows=['文件,宽,高,复核,原片不透明区域抽样点数,RGB平均绝对差,SHA256']
 for(const [i,view] of views.entries()){
  const p='images/0'+(i+1)+'.png'
  const {data,info}=await sharp(p).removeAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height,info.channels],[1254,1254,3])
  ids.add(hash(p))
  let n=0,diff=0
  if(view){
   const [cx,cy,k]=view
   for(let y=340;y<615;y+=4)for(let x=240;x<780;x+=4){
    const si=(1000*y+x)*4
    if(src[si+3]!==255)continue
    const u=Math.floor(cx+(x+.5-506)*k),v=Math.floor(cy+(y+.5-326)*k)
    if(u<0||v<0||u>=1254||v>=1254)continue
    for(let j=0;j<3;j++)diff+=Math.abs(data[3*(1254*v+u)+j]-src[si+j])
    n++
   }
   assert(n>1000&&diff/(3*n)<5,p+' source mismatch '+n+' '+diff/(3*n))
  }
  if(i===5)for(const j of [0,1253,1254*1253,1254*1254-1])assert(data.subarray(j*3,j*3+3).every(x=>x===255))
  rows.push([p,1254,1254,notes[i],n,n?(diff/(3*n)).toFixed(3):'',hash(p)].join(','))
 }
 assert.equal(ids.size,6)
 const csv='\ufeff'+rows.join('\n')+'\n'
 if(process.argv.includes('--record'))fs.writeFileSync('复核.csv',csv)
 assert.equal(fs.readFileSync('复核.csv','utf8'),csv)
 console.log(csv)
}
check().catch(e=>{console.error(e);process.exitCode=1})
