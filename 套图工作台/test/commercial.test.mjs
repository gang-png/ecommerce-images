import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultState,validate,shots,summary,frameIssues} from '../public/model.mjs'
import {promptFor} from '../codex.mjs'
const base={...defaultState(),sequence:'commercial'}
const board={style:'暖白底，深绿标题',rows:Array.from({length:6},(_,i)=>({scene:'镜头'+i,head:'主标题'+i,sub:'解释'+i,tag:'辅助'+i}))}

test('商业六图支持白底末位、首位与无字模式',()=>{
 for(const change of [{},{platform:'亚马逊'},{brief:'白底首图'},{language:'无新增文字'}]){
  const c=validate({...base,...change,board}),p=shots(c)
  assert.equal(p.length,6)
  assert.equal(p.findIndex(s=>s.white),change.platform||change.brief?0:5)
  for(const [i,s] of p.entries()){
   const prompt=promptFor(c,'generate',p,i,false)
   if(s.silent){
    assert.equal(c.board.rows[i].head,'')
    assert.doesNotMatch(prompt,/主标题\d|解释\d|辅助\d/)
   }else{
    assert.ok(prompt.includes(c.board.style))
    for(const k of ['head','sub','tag'])assert.ok(prompt.includes(board.rows[i][k]))
    assert.ok(!prompt.includes('主标题'+((i+1)%6)))
   }
  }
 }
})
test('结构校验、换模式和重复画面检查',()=>{
 assert.throws(()=>validate({...base,mode:'detail'}))
 assert.throws(()=>validate({...base,board:{...board,rows:[]}}))
 assert.throws(()=>validate({...base,board:{...board,style:' '}}))
 assert.equal(validate({...base,sequence:'standard',board}).board,undefined)
 assert.equal(frameIssues(base,shots(base),[],5,'白底','额外促销').length,1)
 assert.ok(summary(validate({...base,board})).includes('主标题0'))
 assert.equal(frameIssues(base,shots(base),[{file:'a',frame:'双手压住切面'}],1,'双手压住切面','').length,1)
})
