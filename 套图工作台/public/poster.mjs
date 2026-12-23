import {theme} from './selling.mjs'

// Keep the original source rectangle. Type only occupies separate space.
export function split(s,n){
 if(s.length<=n)return [s]
 const mid=Math.ceil(s.length/2)
 // Keep short garment names and common two-character verbs on the same line.
 const cuts=[]
 const boundaries=new Set(Array.from(new Intl.Segmenter('zh',{granularity:'word'}).segment(s),part=>part.index))
 for(let i=s.length-n;i<=n;i++){
  if(i<2||s.length-i<2)continue
  const a=s.slice(0,i),b=s.slice(i)
  let score=-Math.abs(i-mid)
  if(boundaries.has(i))score+=3
  if(/[，。、！？,]$/.test(a))score+=12
  if(/门襟|袖口|领口|颜色|轻盈|同色|罗纹|打底|细节|开衫|钥匙|纸巾|浅色|深色|圆领|前摆|下摆|两侧|领边|内搭/.test(a.slice(-1)+b[0]))score-=15
  if(/(?:V领|圆领|袖口|领口|两边|口袋|同色扣|白扣|内搭|衣摆|格纹|出门前|上班|门襟|肩线|拉链)$/.test(a))score+=3
  if(/^(?:双袋|衬出|显出|更|也能|配|露出|各放|搭件|看得见|分开|开衫|露一|随手)/.test(b))score+=3
  if(/^(?:出|领|扣|头|到|边|口|来|起|衫|物|的|上|下|前|后|于|和|，|。)/.test(b)||/(?:更|也|的|把|着|比|搭|不|让|一)$/.test(a))score-=6
  if(/[a-zA-Z0-9]$/.test(a)&&/^[a-zA-Z0-9领恤]/.test(b))score-=8
  cuts.push({score,i})
 }
 if(cuts.length){
  const {i}=cuts.sort((a,b)=>b.score-a.score)[0]
  return [s.slice(0,i),s.slice(i)]
 }
 return [s.slice(0,mid),s.slice(mid)]
}
export function poster(im,rect,row,sales,role){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1254
 const c=cv.getContext('2d'),{paper,ink,accent,type}=theme(sales)
 const serif=type==='宋体',hero=rect.cover
 const rail=hero||rect.rail,end=role==='分区结构',last=role==='开合细节',right=rail&&!hero&&!last
 const sans='"Microsoft YaHei",sans-serif',title=serif?'"SimSun","Songti SC",serif':sans
 const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function line(s,x,y,w,size,bold=false,color=ink,right=false){
  if(!s)return
  const font=(bold?'bold ':'')+'SIZEpx '+(bold?title:sans)
  c.textBaseline='middle';c.textAlign=right?'right':'left'
  c.font=font.replace('SIZE',size)
  const fitted=Math.min(size,Math.floor(size*w/Math.max(1,c.measureText(s).width)))
  c.font=font.replace('SIZE',fitted);c.fillStyle=color
  c.fillText(s,x,y,w)
 }
 c.imageSmoothingQuality='high'
 fill(paper,0,0,1254,1254)
 if(hero){
  const z=Math.min(826/im.width,1170/im.height)
  const w=Math.round(im.width*z),h=Math.round(im.height*z)
  if(w<555||h<600)return
  // White continuous field behind the product. Only the copy rail is tinted.
  fill('#fff',414,0,840,1254)
  c.drawImage(im,421+Math.floor((826-w)/2),Math.floor((1254-h)/2),w,h)
 }else{
  const {x,y,width,height}=rect
  c.drawImage(im,x,y,width,height,rail&&!right?410:0,rail||end?0:360,rail?844:1254,rail?1254:894)
 }
 const {head,sub='',tag=''}=row
 if(rail){
  const x=right?870:103,w=right?280:283
  const heads=split(head,4),extra=split(sub,7)
  let top=hero?364:last?648:315
  if(!last)fill(accent,x,top-91,hero?113:75,10)
  for(const s of heads){line(s,x,top,w,hero?92:83,true);top+=99}
  if(last)fill(accent,x,top-31,76,8)
  top+=13
  for(const s of extra){line(s,x,top,w,43);top+=57}
  if(tag)line(tag,x,Math.max(960,top+65),w,42,true,ink)
 }else if(last){
  // Two reading columns for the closing detail, instead of another stacked band.
  const narrow=head.length>6
  if(narrow||tag){
   line(head,103,153,1040,98,true)
   fill(accent,104,232,84,9)
   line(sub,217,244,tag?630:923,48)
   if(tag)line(tag,1150,244,275,40,true,ink,true)
  }else{
   line(head,103,179,579,101,true)
   fill(accent,712,105,7,146)
   let top=178-(sub.length>8?30:0)-(tag?20:0)
   for(const s of split(sub,8)){line(s,755,top,390,48);top+=58}
   if(tag)line(tag,755,top,380,38,true)
  }
 }else{
  const y=end?1010:157
  line(head,103,y,1040,101,true)
  fill(accent,104,y+88,85,9)
  line(sub,218,y+94,tag?633:923,49)
  if(tag)line(tag,1150,y+94,275,40,true,ink,true)
 }
 return cv.toDataURL()
}
