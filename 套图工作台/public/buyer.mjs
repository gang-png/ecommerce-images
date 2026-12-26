import {reviewPoints} from './market.mjs'
import {theme,salesNotes} from './selling.mjs'

export function buyerPanel(b,safe,edit=false,images=[]){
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
  (b.campaign?.edition===3&&!b.wear?'<details class="check12" open><summary>场景与实物核验</summary><p><b>生活场景</b>　'+safe(b.campaign.context||'无独立环境镜头')+'</p><p><b>待核资料</b>　'+safe(b.campaign.unknown||'请核对原标和实售清单')+'</p><small>合格白底商品可用实拍制作选购图。保留自动检查时，额外核对接触、结构和文案，必要时复拍。场景仅作示意。</small></details>':'')+
  campaignPanel(b.campaign,safe,images)+'<details class="check12" '+(b.item?.uncertain?'open':'')+'><summary>'+(b.item?.uncertain?'品类待核 · ':'')+'商品保真与四项卖货检查</summary><p>以下是核对要点，需对照实物与成图。没有店铺效果数据。</p>'+reviewPoints(b).map(([k,q,h])=>'<div><b>'+k+'</b><span>'+safe(q)+'<small>'+safe(h)+'</small></span></div>').join('')+'</details>'+
  (edit?'':'<ol class="steps11">'+b.rows.map((r,i)=>'<li><b>0'+(i+1)+'　'+safe(r.head||'无字')+'</b>　'+safe(r.sub)+'　'+safe(r.tag)+'<div>'+safe(r.question)+'　'+safe(r.proof||r.scene)+'</div></li>').join('')+'</ol>'+(risks.length?'<p>'+safe(risks.join(' · '))+'</p>':''))
}

export function campaignPanel(c,safe,images=[]){
 if(!c)return ''
 const cards=c.concepts.map((idea,i)=>{
  const review=c.reviews?.[i],img=images[i],winner=c.winner===i
  const head=idea.plan[0]
  return '<section class="'+(winner?'best14':'')+'">'+
   (img?'<a href="'+safe(img)+'" download="首图-'+(i+1)+'.png"><img src="'+safe(img)+'" alt="首图 '+(i+1)+'"></a>':'')+
   '<small>'+safe(idea.route)+(winner?(review?' · 自动选用':' · 初选'):'')+'</small>'+
   '<b>'+safe(head[0])+'</b>'+safe(head[1])+'<p>'+safe(idea.motive)+'</p>'+
   (review?'<strong>'+(review.score<0?'风险排除':review.score+' / 100')+'</strong><small>点击 '+review.metrics[0]+'　理解 '+review.metrics[1]+'　信任 '+review.metrics[2]+'　决策 '+review.metrics[3]+'</small><p>'+safe(review.risk||review.reason)+'</p>':'')+
   '<details><summary>五格策划</summary>'+idea.plan.map(([h,s,q,proof])=>'<p><b>'+safe(h)+'</b>'+safe(s)+'<small>'+safe(q)+' · '+safe(proof)+'</small></p>').join('')+'</details></section>'
 }).join('')
 return '<details class="compare14" open><summary>商品分析与三案对照</summary><p><b>可核实</b>　'+safe(c.facts)+'<br><b>待核实</b>　'+safe(c.unknown)+(c.visual?'<br><b>拍摄与承托</b>　'+safe([c.visual.angle,c.visual.surface].filter(Boolean).join(' · ')):'')+(c.visual?.story===17?'<br><b>使用时刻</b>　'+safe(c.visual.moment)+'<br><b>手部接触</b>　'+safe(c.visual.touch)+'<br><b>动作结果</b>　'+safe(c.visual.result)+'<br><b>保真重点</b>　'+safe(c.visual.avoid||c.checkFocus):'')+(c.visual?.retail===18?'<br><b>买前判断</b>　'+safe(c.visual.choice)+'<br><b>'+(c.visual.place===24?'原片入景环境':'备用动作')+'</b>　'+safe(c.visual.backup||'沿用原片核对')+(c.visual.place===24&&c.visual.alternate?'<br><b>备用动作</b>　'+safe(c.visual.alternate):''):'')+'</p><div>'+cards+'</div><small>'+
  (c.reviews?'仅首图为实图评审，后四张按策划估计。评分不能代替店铺数据。':'当前为初始策划。全自动模式对合格白底原片的三版首图另做实图评审。')+' 此处保留初稿，后续编辑以各格为准。</small></details>'
}
