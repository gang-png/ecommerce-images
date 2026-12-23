// The photo area is never overpainted. All coordinates refer to the first input.
export function validRect(a){
 return Array.isArray(a)&&a.length===4&&a.every(n=>Number.isFinite(n)&&n>=0&&n<=1000)&&a[2]>a[0]&&a[3]>a[1]
}
export function sourceWindow(box,w,h,face,used=[]){
 if(!validRect(box))return
 const [l,t,r,b]=box.map((v,i)=>v*(i%2?h:w)/1000)
 const width=r-l,height=b-t
 if(Math.min(width,height)<18||Math.max(width,height)<36)return
 const rail=height>width*1.12
 const scale=rail?844/1254:1254/894
 const xMin=0,xMax=w
 let yMin=0
 if(validRect(face)&&face[0]*w/1000<r+w*.1&&face[2]*w/1000>l-w*.1&&face[1]*h/1000<b){
  yMin=Math.ceil(face[3]*h/1000)
  if(yMin>t)return
 }
 const maxHeight=Math.min(h-yMin,w/scale)
 const wanted=Math.max(height*1.22,width*1.22/scale,(rail?1254:894)/3.4)
 const sh=Math.floor(Math.min(wanted,maxHeight)),sw=Math.floor(sh*scale)
 if(sh<height||sw<width||sh<(rail?1254:894)/4)return
 const x=Math.min(xMax-sw,Math.max(xMin,Math.round((l+r-sw)/2)))
 const y=Math.min(h-sh,Math.max(yMin,Math.round((t+b-sh)/2)))
 if(l<x||t<y||r>x+sw||b>y+sh)return
 if(validRect(face)&&x<face[2]*w/1000&&x+sw>face[0]*w/1000&&y<face[3]*h/1000&&y+sh>face[1]*h/1000)return
 for(const p of used){
  const pw=p.width??p.span,ph=p.height??p.span
  const area=Math.max(0,Math.min(x+sw,p.x+pw)-Math.max(x,p.x))*Math.max(0,Math.min(y+sh,p.y+ph)-Math.max(y,p.y))
  if(area>.76*Math.max(pw*ph,sw*sh))return
 }
 return {x,y,width:sw,height:sh,rail,box}
}

// A single confirmed white-background product can carry the hero without repainting the label.
export function flatCover(im,row){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1254
 const c=cv.getContext('2d')
 const z=Math.min(834/im.width,1170/im.height)
 const w=Math.round(z*im.width),h=Math.round(z*im.height)
 if(w<560||h<600||row.head.length>8||row.sub.length>14||row.tag)return
 c.fillStyle='#fff';c.fillRect(0,0,1254,1254)
 c.imageSmoothingQuality='high';c.drawImage(im,401+Math.floor((834-w)/2),Math.floor((1254-h)/2),w,h)
 function wrap(s,n){
  if(s.length<=n)return [s]
  const suffix=s.match(/(?:开衫|開衫|外套|夹克|衬衫|襯衫|长裤|马甲|短袖|长袖|上衣|背心|卫衣|连衣裙|针织衫)$/)
  const cut=n===5&&suffix&&s.length-suffix[0].length<=5?s.length-suffix[0].length:Math.ceil(s.length/2)
  return [s.slice(0,cut),s.slice(cut)]
 }
 const headlines=wrap(row.head,5),subs=wrap(row.sub,7)
 c.textBaseline='top'
 let top=245
 c.font='bold 66px "Microsoft YaHei",sans-serif';c.fillStyle='#262623'
 for(const s of headlines){c.fillText(s,102,top,290);top+=90}
 c.fillStyle='#996036';c.fillRect(103,top+6,88,9)
 top+=55
 c.font='42px "Microsoft YaHei",sans-serif';c.fillStyle='#413e3b'
 for(const s of subs){c.fillText(s,102,top,288);top+=60}
 return cv.toDataURL()
}

export function paintEvidence(im,rect,row,silent){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1254
 const c=cv.getContext('2d'),{x,y,width,height,rail}=rect
 c.imageSmoothingQuality='high'
 c.fillStyle='#f6f2eb';c.fillRect(0,0,1254,1254)
 c.drawImage(im,x,y,width,height,rail?410:0,rail?0:360,rail?844:1254,rail?1254:894)
 if(!silent){
  c.textBaseline='middle'
  function line(text,px,py,size,max,bold=false){
   if(!text)return
   c.font=(bold?'bold ':'')+size+'px "Microsoft YaHei",sans-serif'
   c.fillStyle='#24211e'
   const w=c.measureText(text).width
   if(w>max)c.font=(bold?'bold ':'')+Math.floor(size*max/w)+'px "Microsoft YaHei",sans-serif'
   c.fillText(text,px,py)
  }
  const head=row.head||'',sub=row.sub||'',tag=row.tag||''
  const lines=(s,n)=>s.length<=n?[s]:[s.slice(0,Math.ceil(s.length/2)),s.slice(Math.ceil(s.length/2))]
  let top=rail?264:148
  for(const s of lines(head,rail?5:8)){line(s,102,top,rail?74:94,rail?290:1020,true);top+=rail?92:103}
  c.fillStyle='#ad5e33';c.fillRect(102,top-32,94,8)
  for(const s of lines(sub,rail?7:14)){line(s,102,top+22,rail?43:49,rail?286:700);top+=61}
  if(tag)line(tag,rail?102:846,rail?top+84:270,39,290,true)
 }
 return cv.toDataURL()
}