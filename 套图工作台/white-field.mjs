import {createRequire} from 'node:module'
import os from 'node:os'
import path from 'node:path'
const require=createRequire(import.meta.url)

// Only new generated studio shots are eligible. Never mutate a reference file.
export async function cleanField(input){
 const sharp=require(require.resolve('sharp',{paths:[path.dirname(input),path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')]}))
 const {data,info}=await sharp(input,{limitInputPixels:16000000}).ensureAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h,channels}=info
 if(w!==h||w<300||channels!==4)return
 const n=w*h,mask=new Uint8Array(n),queue=new Uint32Array(n)
 let tail=0,ink=0
 for(let i=0;i<n;i++){
  const x=i%w,y=Math.floor(i/w),k=i*4
  if(data[k+3]!==255)return
  const lo=Math.min(data[k],data[k+1],data[k+2]),hi=Math.max(data[k],data[k+1],data[k+2])
  if(hi<210)ink++
  if(lo>=246&&hi-lo<=5)mask[i]=1
  if(Math.min(x,w-1-x,y,h-1-y)<w*.02&&!mask[i])return
 }
 if(ink<n*.08)return
 function push(i){if(mask[i]===1){mask[i]=2;queue[tail++]=i}}
 push(0)
 for(let head=0;head<tail;head++){
  const i=queue[head]
  if(i%w)push(i-1)
  if(i%w!==w-1)push(i+1)
  if(i>=w)push(i-w)
  if(i<n-w)push(i+w)
 }
 if(tail<n*.15||tail>n*.87)return
 // Preserve a buffer around every non-background pixel, including isolated fine details.
 const radius=Math.max(2,Math.ceil(w/400))
 for(let d=0;d<radius;d++){
  for(let j=0;j<tail;j++){
   const i=queue[j]
   if(mask[i]===2&&((i%w&&mask[i-1]===0)||(i%w!==w-1&&mask[i+1]===0)||mask[i-w]===0||mask[i+w]===0))mask[i]=3
  }
  for(let j=0;j<tail;j++)if(mask[queue[j]]===3)mask[queue[j]]=0
 }
 for(let j=0;j<tail;j++){
  const i=queue[j]
  if(mask[i]===2)data.fill(255,i*4,i*4+3)
 }
 return sharp(data,{raw:{width:w,height:h,channels}}).png().toBuffer()
}