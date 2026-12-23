import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {splitProof} from '../server.mjs'
const sharp=createRequire(import.meta.url)('sharp')
async function sizes(image){
 const cells=await splitProof(image)
 return Promise.all(cells.map(async cell=>{const {width,height}=await sharp(cell).metadata();return [width,height]}))
}
test('V5.5 榨汁器实图偏移白缝与外框不带入下一格',async()=>{
 const proof=new URL('../../电商出图/V5.5实图对比/proof.png',import.meta.url)
 const {fileURLToPath}=await import('node:url')
 assert.deepEqual(await sizes(fileURLToPath(proof)),[494,479,511].flatMap(h=>[[491,h],[493,h]]))
})
test('无缝与大块纯白保留等分，比例异常拒绝切分',async()=>{
 const sample=(background,height=300)=>sharp({create:{width:200,height,channels:3,background}}).png().toBuffer()
 for(const color of ['white','orange'])assert.deepEqual(await sizes(await sample(color)),Array(6).fill([100,100]))
 await assert.rejects(splitProof(await sample('white',200)),/比例异常/)
})
