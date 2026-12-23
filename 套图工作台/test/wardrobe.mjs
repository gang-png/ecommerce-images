import test from 'node:test'
import assert from 'node:assert/strict'
import {avoidFace} from '../public/auto.mjs'
import {cleanField} from '../white-field.mjs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
const sharp=createRequire(import.meta.url)('sharp')
test('避开人脸需要保留衣领，还要有安全排字空间',()=>{
 const c={x:200,y:60,span:500,rail:false}
 const box=[300,260,600,490],face=[320,10,540,230]
 const out=avoidFace(c,box,face,1000,1000)
 assert.ok(out.bottom&&out.y>230&&out.y<=260)
 assert.equal(avoidFace(c,box,[300,0,560,300],1000,1000),undefined)
 assert.equal(avoidFace(c,box,null,1000,1000),c)
 assert.equal(avoidFace(c,box,[0,0,110,200],1000,1000),c)
})
test('近白场校正只处理连通背景，保留衣内近白、深色边缘和原件',async()=>{
 const dir=fs.mkdtempSync(path.join(tmpdir(),'apparel-'))
 const input=path.join(dir,'white.png')
 try{
  const img=Buffer.alloc(400*400*3,251)
  for(let y=60;y<340;y++)img.fill(24,(y*400+70)*3,(y*400+330)*3)
  img.fill(249,(200*400+180)*3,(200*400+220)*3)
  const write=()=>sharp(img,{raw:{width:400,height:400,channels:3}}).png().toFile(input)
  await write()
  const before=fs.readFileSync(input)
  const raw=await sharp(await cleanField(input)).removeAlpha().raw().toBuffer()
  assert.equal(raw[0],255)
  assert.equal(raw[(100*400+70)*3],24)
  assert.equal(raw[(200*400+190)*3],249)
  assert.ok(before.equals(fs.readFileSync(input)))
  img[0]=160;await write()
  assert.equal(await cleanField(input),undefined)
  img.fill(252);await write()
  assert.equal(await cleanField(input),undefined)
 }finally{fs.unlinkSync(input);fs.rmdirSync(dir)}
})