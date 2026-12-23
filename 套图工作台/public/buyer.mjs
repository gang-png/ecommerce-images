import {reviewPoints} from './market.mjs'
import {theme,salesNotes} from './selling.mjs'

export function buyerPanel(b,safe,edit=false){
 const v=b.sales
 if(!v)return ''
 const {paper,ink,accent,type}=theme(v)
 const hero=b.rows.find(r=>r.head)
 const controls=edit?'<div class="colors11">'+[['paper','底色'],['ink','标题色'],['accent','强调色']].map(([k,label])=>'<label>'+label+'<input type="color" data-tone="'+k+'" value="'+theme(v)[k]+'"></label>').join('')+'<button type="button" id="font11">'+type+' ⇄</button></div>':''
 const decision=[['谁在选',v.buyer],['想解决',v.need],['还犹豫',v.doubt],['购买理由',v.reason]]
 const risks=salesNotes(b.rows)
 return '<div class="buyer11">'+
  '<div><b>消费者需求</b><small>根据本款资料推测，尚无转化验证</small><dl>'+decision.map(([label,s])=>s?'<dt>'+label+'</dt><dd>'+safe(s)+'</dd>':'').join('')+'</dl></div>'+
  '<div><div class="ad11" style="--paper:'+paper+';--ink:'+ink+';--accent:'+accent+'"><small>'+(hero?'首张营销图 · 字色预览':'无新增文字 · 配色参考')+'</small><strong style="font-family:'+(type==='宋体'?'SimSun,serif':'inherit')+'">'+safe(hero?.head||'')+'</strong><i></i>'+safe(hero?.sub||'')+'</div>'+controls+
  (hero&&v.alternate?'<div class="alt11">备选标题　'+safe(v.alternate)+(edit?' <button type="button" id="swap11">换用备选</button>':'')+'</div>':'')+'</div></div>'+
  '<details class="check12" '+(b.item?.uncertain?'open':'')+'><summary>'+(b.item?.uncertain?'品类待核 · ':'')+'商品保真与四项卖货检查</summary><p>以下是核对要点，需对照实物与成图。没有店铺效果数据。</p>'+reviewPoints(b).map(([k,q,h])=>'<div><b>'+k+'</b><span>'+safe(q)+'<small>'+safe(h)+'</small></span></div>').join('')+'</details>'+
  (edit?'':'<ol class="steps11">'+b.rows.map((r,i)=>'<li><b>0'+(i+1)+'　'+safe(r.head||'无字')+'</b>　'+safe(r.sub)+'　'+safe(r.tag)+'<div>'+safe(r.question)+'　'+safe(r.proof||r.scene)+'</div></li>').join('')+'</ol>'+(risks.length?'<p>'+safe(risks.join(' · '))+'</p>':''))
}
