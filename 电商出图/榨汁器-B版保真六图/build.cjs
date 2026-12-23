const {chromium}=require('playwright')
const sharp=require('sharp'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
process.chdir(__dirname)
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1320}})
 await page.goto(pathToFileURL(__dirname+'/layout.html').href)
 await page.evaluate(()=>window.ready)
 for(let i=2;i<=6;i++){
  const frame=page.locator('canvas').nth(i-2)
  await frame.evaluate(el=>{el.style='position:fixed;top:0;left:0;width:1254px'})
  await frame.screenshot({path:'images/0'+i+'.png'})
  await frame.evaluate(el=>{el.removeAttribute('style')})
 }
 const cells=await Promise.all(Array.from({length:6},async(_,i)=>({left:12+i%3*372,top:12+Math.floor(i/3)*372,input:await sharp('images/0'+(i+1)+'.png').resize(360).png().toBuffer()})))
 await sharp({create:{width:1128,height:756,channels:3,background:'#eee7df'}}).composite(cells).png().toFile('overview.png')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
