from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter
import os,sys
N=1254
out=Path(__file__).resolve().parent
base=out.parent/'十款七图-V5.1'
def source(key):
 p=base/key
 return Image.open(p/(p/'latest.txt').read_text(encoding='utf-8-sig').strip()/'ref-1.webp').convert('RGBA')
fonts=Path(os.environ.get('WINDIR',r'C:\Windows'))/'Fonts'
def font(n,bold=False):
 return ImageFont.truetype(str(fonts/('msyhbd.ttc' if bold else 'msyh.ttc')),n)
def backdrop(top,bottom):
 im=Image.new('RGBA',(N,N));d=ImageDraw.Draw(im)
 for y in range(N):
  c=tuple(round(a+(b-a)*y/(N-1)) for a,b in zip(top,bottom))
  d.line((0,y,N,y),fill=c)
 return im
def save(im,name):
 file=out/name
 with file.open('xb') as f: im.convert('RGB').save(f,format='PNG')
 with Image.open(file) as test:
  assert test.size==(N,N) and test.mode=='RGB'
def fitted(src,w,h):
 return ImageOps.contain(src,(w,h),Image.Resampling.LANCZOS)
def ear():
 im=backdrop((32,38,50),(13,17,25));d=ImageDraw.Draw(im)
 d.text((627,125),'看清两侧连接处',font=font(70,True),fill='#f8f9fc',anchor='mm')
 d.text((627,211),'正面对照 · 保留参考原图比例',font=font(32),fill='#becadb',anchor='mm')
 d.rounded_rectangle((94,285,1160,1150),radius=46,outline='#424b5c',width=3)
 part=fitted(source('06').crop((188,150,810,840)),740,797)
 x=(N-part.width)//2;y=315
 im.alpha_composite(part,(x,y))
 d=ImageDraw.Draw(im)
 scale=part.width/622
 for srcx,srcy,edge in [(228,499,115),(770,499,1139)]:
  px=round(x+(srcx-188)*scale);py=round(y+(srcy-150)*scale)
  tail=px-18 if px<627 else px+18
  d.line((edge,py,tail,py),fill='#acccf5',width=3)
  d.ellipse((tail-4,py-4,tail+4,py+4),fill='#d3e8ff')
 save(im,'06-07-双侧连接.png')
def label():
 im=backdrop((251,245,234),(232,213,191));d=ImageDraw.Draw(im)
 d.text((82,105),'选购时认准红杯图案',font=font(65,True),fill='#321e18')
 d.text((84,210),'瓶身全貌与原包装局部对照',font=font(35),fill='#684e41')
 jar=source('07')
 full=fitted(jar.crop((280,86,722,927)),405,805)
 im.alpha_composite(full,(88+(418-full.width)//2,310))
 d=ImageDraw.Draw(im)
 d.rounded_rectangle((560,295,1172,1115),radius=35,fill='#fdf9f3',outline='#c9aa93',width=3)
 d.text((866,356),'原包装局部',font=font(38,True),fill='#633727',anchor='mm')
 zoom=fitted(jar.crop((327,418,683,846)),528,660)
 im.alpha_composite(zoom,(866-zoom.width//2,415))
 save(im,'07-07-原包装对照.png')
def scene():
 bg=out/'背景.jpg'
 if not bg.exists(): return
 im=ImageOps.fit(Image.open(bg).convert('RGBA'),(N,N),Image.Resampling.LANCZOS)
 part=fitted(source('07').crop((142,92,865,1000)),740,805)
 x=729-part.width//2
 y=200
 im.alpha_composite(part,(x,y))
 save(im,'07-02-咖啡桌场景.png')
if len(sys.argv)>1 and sys.argv[1]=='scene':
 scene()
else:
 ear();label();scene()
