import test from 'node:test'
import assert from 'node:assert/strict'
import {sourceWindow} from '../public/evidence.mjs'
import {shots,defaultState,validate} from '../public/model.mjs'
import {promptFor} from '../codex.mjs'
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const sharp=createRequire(import.meta.url)('sharp')
test('靠边五金、背印可直接保留完整取景，人物与重复框不强裁',()=>{
 const top=sourceWindow([434,28,478,59],2400,3000)
 assert.ok(top&&top.y<=84&&top.y+top.height>=177)
 const box=[379,324,677,513],face=[377,83,486,240]
 const print=sourceWindow(box,3264,4096,face)
 assert.ok(print&&print.y>=4096*.24)
 assert.equal(sourceWindow(box,3264,4096,face,[print]),undefined)
 assert.equal(sourceWindow(box,3264,4096,[390,170,610,410]),undefined)
 for(const a of [null,[0,0,12,52],[400,20,230,820],[0,0,1002,300]])assert.equal(sourceWindow(a,1000,1000),undefined)
})
test('核对表保留在服饰策划中，白底也须核对，普通品类不继承',()=>{
 const c={...defaultState(),sequence:'commercial',board:{identity:'画面左侧单扣',wear:true,style:'亮色',rows:Array.from({length:6},()=>({head:'上衣',scene:'领口'}))}}
 const v=validate(c)
 for(const k of [0,5])assert.match(promptFor(v,'generate',shots(v),k,false),/画面左侧单扣/)
 c.board.wear=false
 assert.equal(validate(c).board.identity,undefined)
})
test('纯白非方形单件只补画布，不缩放也不改原像素，边界有色则拒绝',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'flat-photo-'))
 const dest=path.join(dir,'square.png')
 try{
 const buf=Buffer.alloc(300*400*3,255)
 for(let y=90;y<330;y++)buf.fill(47,(y*300+60)*3,(y*300+240)*3)
 const run=async()=>spawnSync(process.execPath,[fileURLToPath(new URL('../white-layout.cjs',import.meta.url)),dest,'1:1','--flat'],{input:await sharp(buf,{raw:{width:300,height:400,channels:3}}).png().toBuffer()})
 assert.equal((await run()).status,0)
 assert.ok(buf.equals(await sharp(dest).extract({left:50,top:0,width:300,height:400}).removeAlpha().raw().toBuffer()))
 buf[1]=0;assert.notEqual((await run()).status,0)
 }finally{fs.rmSync(dest,{force:true});fs.rmdirSync(dir)}
})