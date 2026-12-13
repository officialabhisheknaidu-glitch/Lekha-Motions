import sys,os,math,glob,time,subprocess as sp
sys.path.insert(0,'vendor')
from functools import lru_cache as cache
import cv2 as cv,numpy as np, freetype as ft, uharfbuzz as hb
cv.setNumThreads(3)
I='F8F5EF';K='101012';A='D98A27';R='FF594D';L='C7B9FF';G='F5A623';W='FFFFFF'
def col(s):return tuple(bytes.fromhex(s)[::-1])
def clip(x):return max(0,min(1,x))
def ramp(t,a,b):return clip((t-a)/(b-a))
def ease(t,a,b):
 x=ramp(t,a,b);return x*x*x*(10+x*(-15+6*x))
def out(t,a,b):return 1-(1-ramp(t,a,b))**4
def lerp(a,b,p):return a+(b-a)*p
def rnd(*a):return tuple(round(x) for x in a)
def solid(w,h,c):
 im=np.empty((round(h),round(w),3),np.uint8);im[:]=col(c);return im
def blend(dst,src,mask,x,y,alpha=1):
 x,y=rnd(x,y);h,w=mask.shape;u=max(0,-x);v=max(0,-y);a=min(w,dst.shape[1]-x);b=min(h,dst.shape[0]-y)
 if a<=u or b<=v or alpha<=0:return
 m=mask[v:b,u:a].astype(np.float32)*(alpha/255)
 roi=dst[y+v:y+b,x+u:x+a]
 if isinstance(src,str):src=solid(a-u,b-v,src)
 else:src=src[v:b,u:a]
 cv.blendLinear(src,roi,m,1-m,dst=roi)
def paste(dst,src,x,y):
 x,y=rnd(x,y);h,w=src.shape[:2];u=max(0,-x);v=max(0,-y);a=min(w,dst.shape[1]-x);b=min(h,dst.shape[0]-y)
 if a>u and b>v:dst[y+v:y+b,x+u:x+a]=src[v:b,u:a]
@cache(None)
def fontdata(f):
 names={'b':'../caption-studio-publish-main/fonts/Inter.ttf','reg':'../caption-studio-publish-main/fonts/Inter.ttf','a':'Anton.ttf','s':glob.glob('Fraunces*')[0],'d':glob.glob('Bric*')[0],'mono':glob.glob('Jet*')[0],'hi':'../caption-studio-publish-main/fonts/NotoSansDevanagari.ttf','te':'C:/Windows/Fonts/NirmalaB.ttf'}
 path=names[f];face=ft.Face(path);font=hb.Font(hb.Face(open(path,'rb').read()))
 if face.has_multiple_masters:
  axes=face.get_variation_info().axes;values={a.tag:({'wght':530 if f=='reg' else 790 if f=='hi' else 830,'opsz':32}.get(a.tag,a.default)) for a in axes}
  face.set_var_design_coords(tuple(values.values()));font.set_variations(values)
 return font,face
@cache(550)
def mask(txt,f,px,tracking=0):
 font,face=fontdata(f);face.set_pixel_sizes(0,px);font.scale=(px*64,px*64)
 b=hb.Buffer();b.add_str(txt);b.guess_segment_properties();hb.shape(font,b)
 items=[];x=0
 for info,p in zip(b.glyph_infos,b.glyph_positions):
  assert info.codepoint, (txt,f)
  face.load_glyph(info.codepoint,ft.FT_LOAD_RENDER|ft.FT_LOAD_NO_HINTING)
  g=face.glyph;bm=g.bitmap
  if bm.width:
   img=np.asarray(bm.buffer,dtype=np.uint8).reshape(bm.rows,bm.pitch)[:,:bm.width]
   items.append((round(x+p.x_offset/64)+g.bitmap_left,-g.bitmap_top-round(p.y_offset/64),img))
  x+=p.x_advance/64+tracking*px
 l=min(x for x,y,z in items);t=min(y for x,y,z in items)
 r=max(x+z.shape[1] for x,y,z in items);bot=max(y+z.shape[0] for x,y,z in items)
 m=np.zeros((bot-t,r-l),np.uint8)
 for x,y,z in items:
  roi=m[y-t:y-t+z.shape[0],x-l:x-l+z.shape[1]]
  np.maximum(roi,z,out=roi)
 return m,t
class Canvas:
 def __init__(self,im,s=1):
  self.im=im;self.s=s;self.h,self.w=np.array(im.shape[:2])/s
 def text(self,txt,x,y,size,f='b',c=I,width=9999,alpha=1,align=.5,shadow=0,tracking=0,base=False,scale=1,reveal=1):
  px=max(10,round(size*self.s));m,top=mask(txt,f,px,tracking)
  fac=min(size*self.s/px,width*self.s/m.shape[1])*scale
  w,h=rnd(m.shape[1]*fac,m.shape[0]*fac)
  if min(w,h)<1:return 0,0
  if abs(fac-1)>.0001:m=cv.resize(m,(w,h),interpolation=cv.INTER_AREA if fac<1 else cv.INTER_CUBIC)
  xx=x*self.s-align*w;yy=y*self.s+(top*fac if base else -h/2)
  if reveal<1:m=m[:,:max(1,round(w*reveal))]
  if shadow and alpha>0:
   d=max(2,round(min(12,size*.07)*self.s));k=cv.copyMakeBorder(m,d*2,d*2,d*2,d*2,0)
   k=cv.blur(cv.blur(k,(d*2,d*2)),(d,d))
   blend(self.im,'080709',k,xx-2*d,yy-d*1.4,shadow*alpha)
  blend(self.im,c,m,xx,yy,alpha)
  return w/self.s,h/self.s
 def rect(self,x,y,w,h,c,th=-1):
  s=self.s;cv.rectangle(self.im,rnd(x*s,y*s),rnd((x+w)*s,(y+h)*s),col(c),-1 if th<0 else max(1,round(th*s)),cv.LINE_AA)
 def circle(self,x,y,r,c,th=-1):
  s=self.s;cv.circle(self.im,rnd(x*s,y*s),max(1,round(r*s)),col(c),-1 if th<0 else max(1,round(th*s)),cv.LINE_AA)
 def line(self,x,y,u,v,c,th=2):
  s=self.s;cv.line(self.im,rnd(x*s,y*s),rnd(u*s,v*s),col(c),max(1,round(th*s)),cv.LINE_AA)
 def select(self,x,y,w,h,c=G,d=1):
  self.rect(x-w/2,y-h/2,w,h,c,1.6*d)
  for i in [-1,1]:
   for j in [-1,1]:
    self.rect(x+i*w/2-3*d,y+j*h/2-3*d,6*d,6*d,W)
 def cursor(self,x,y,age=1,z=1):
  if 0<=age<.29:self.circle(x,y,(5+17*out(age,0,.29))*z,G,max(.4,2*(1-age/.29))*z)
  a=np.array([[0,0],[1,21],[6,16],[10,24],[14,22],[10,14],[18,14]],float)
  p=np.rint((a*z*(1-.15*math.exp(-(age/.067)**2))+[x,y])*self.s).astype(np.int32)
  cv.polylines(self.im,[p],True,col('18171A'),max(2,round(3*self.s*z)),cv.LINE_AA);cv.fillPoly(self.im,[p],col(W),cv.LINE_AA)
 def dim(self,alpha):
  cv.convertScaleAbs(self.im,dst=self.im,alpha=1-alpha)
 def art(self,src,x,y,width,alpha=1):
  w=round(width*self.s);h=round(src.shape[0]*w/src.shape[1])
  pic=cv.resize(src,(w,h),interpolation=cv.INTER_AREA)
  blend(self.im,pic[:,:,:3],pic[:,:,3],x*self.s-w/2,y*self.s-h/2,alpha)
@cache(4)
def camera(n):
 cap=cv.VideoCapture(str(n)+'.mp4',cv.CAP_FFMPEG)
 if not cap.isOpened():raise RuntimeError(n)
 return [cap,-10000,None,cap.get(5),int(cap.get(7))]
def raw(n,t):
 state=camera(n);cap,i,img,fps,total=state
 j=max(0,min(round(t*fps),total-1))
 if i==j:return img
 if i>j or i+20<j:cap.set(1,j)
 else:
  for _ in range(j-i-1):cap.grab()
 ok,img=cap.read()
 if not ok:raise ValueError((n,t,j,total))
 state[1:3]=j,img
 return img
@cache(16)
def shade(h,w,strength):
 y=np.linspace(0,1,h);x=np.linspace(-1,1,w)
 a=1-strength*np.clip((y[:,None]-.38)/.53,0,1)**1.65-.095*x[None,:]**2-.08*(y[:,None]*2-1)**2
 return np.repeat(np.maximum(.09,a)[:,:,None].astype(np.float32),3,2)
@cache(20)
def grading(br):
 vals=np.array([0,28,72,128,190,236,255])
 return np.stack([np.interp(np.arange(256)*br,vals,d) for d in [[12,25,68,122,181,226,246],[10,25,73,132,194,234,249],[10,25,78,138,202,241,251]]],axis=-1).astype(np.uint8).reshape(256,1,3)
def photo(n,t,w,h,x=.5,y=.5,z=1,dark=.44,br=1):
 a=raw(n,t);ih,iw=a.shape[:2]
 ratio=min(iw/w,ih/h)/z
 cw,ch=rnd(w*ratio,h*ratio)
 l=max(0,min(iw-cw,round(x*iw-cw/2)));top=max(0,min(ih-ch,round(y*ih-ch/2)))
 im=cv.resize(a[top:top+ch,l:l+cw],(w,h))
 im=cv.LUT(im,grading(br))
 if dark:cv.multiply(im,shade(h,w,dark),dst=im,dtype=cv.CV_8U)
 return im
if __name__=='__main__':
 a=Canvas(solid(1200,600,K))
 for j,(txt,f) in enumerate([('अब मेरी बारी है। बड़े सपने देखो।','hi'),('పెద్ద కలలు కనండి.','te'),('unforgettable.','a'),('Even on mute.','s'),('Dream bigger.','b')]):a.text(txt,600,65+j*115,95,f,width=1150)
 cv.imwrite('test.png',a.im)

