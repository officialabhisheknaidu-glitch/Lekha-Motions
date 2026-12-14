from gfx import *
import json
from math import cos,sin,exp,pi
V=False
gold='E8A350'
logo=cv.imread('Assets/logo.png',-1)
def formatFilm(vertical,scale):
 global V,S,X,Y,H,D,C,J
 V=vertical;S=scale;X,Y=(1080,1920) if V else (1920,1080);H=round(Y*S);D=round(X*S);C=X/2;J=Y/2
formatFilm(False,1)
def spring(t,k=1):
 t=max(t*k,0)
 return 1-exp(-10*t)*(cos(13*t)+.55*sin(13*t))
def motion(t,*pts):
 for (a,*p),(b,*q) in zip(pts,pts[1:]):
  if t<=b:return [lerp(v,u,ease(t,a,b)) for v,u in zip(p,q)]
 return pts[-1][1:]
@cache(7)
def bg(w,h,light):
 # Grazing amber light, fixed dither in the shadows.
 y,x=np.mgrid[-1:1:260j,-1:1:360j]
 glow=np.exp(-((x-.65)**2+(y+1.45-.38*x)**2)*2.2)+.45*np.exp(-((x+1.25)**2+(y-.68)**2)*2)
 img=np.clip(np.array(col(I if light else K))+glow[:,:,None]*([-30,-17,-6] if light else [6,17,37]),0,255)
 z=cv.resize(img.astype('float32'),(w,h))
 n=np.random.default_rng(31).normal(0,1.65,(h,w)).astype('float32')
 for i in range(3):z[:,:,i]+=n
 return np.clip(z,0,255).astype('uint8')
def stage(light=False):return Canvas(bg(D,H,light).copy(),S)
def still(name):
 return read(name,1)
@cache(6)
def read(name,k):
 im=cv.imread('Assets/'+name+'.jpg')
 if im is None:raise ValueError(name)
 return im
def rectmask(w,h,r):
 m=np.zeros((h,w),np.uint8);r=max(1,min(round(r),w//2,h//2))
 cv.rectangle(m,(r,0),(w-r-1,h),255,-1);cv.rectangle(m,(0,r),(w,h-r-1),255,-1)
 for x in (r,w-r-1):
  for y in (r,h-r-1):cv.circle(m,(x,y),r,255,-1,cv.LINE_AA)
 return m
def plate(a,img,x,y,w,h,cx,cy,span,unit=2,r=0,ang=0,alpha=1):
 # Camera defined in the actual recording's logical pixels. Project the screen plane.
 l,t=rnd((x-w/2)*S,(y-h/2)*S);ww,hh=rnd(w*S,h*S)
 u,v=span*unit/2,span*unit*h/w/2
 p,q=cx*unit,cy*unit
 if ang:
  k=ang*.035
  src=np.float32([[p-u,q-v*(1+k)],[p+u,q-v*(1-k)],[p+u,q+v*(1-k)],[p-u,q+v*(1+k)]])
  mat=cv.getPerspectiveTransform(src,np.float32([[0,0],[ww,0],[ww,hh],[0,hh]]))
  tile=cv.warpPerspective(img,mat,(ww,hh),borderMode=cv.BORDER_REPLICATE)
 else:
  tile=cv.warpAffine(img,np.float32([[2*u/ww,0,p-u],[0,2*v/hh,q-v]]),(ww,hh),flags=cv.INTER_LINEAR|cv.WARP_INVERSE_MAP,borderMode=cv.BORDER_REPLICATE)
 if r or alpha<1:blend(a.im,tile,rectmask(ww,hh,r*S),l,t,alpha)
 else:paste(a.im,tile,l,t)
 return lambda i,j:(x+(i-cx)*w/span,y+(j-cy)*w/span/(1-ang*.035*(i-cx)*2/span))
def mark(a,t,y,w):
 u=out(t,0,.58);v=out(t,.13,.72)
 if u<=0:return
 # Exact outlined artwork, upper and lower blocks counter-slide.
 for pic,off,k,sign in [(logo[:300],-87.5,u,-1),(logo[300:],150,v,1)]:
  if k:a.art(pic,C+sign*(1-k)*w*.15,y+off*w/1500,w,k)
def wave(a,t,y,amp,width,hit=False):
 for i in range(-79,80):
  k=i/79;x=C+width*k*.5
  if hit:
   env=exp(-((abs(k)-t*1.8)/.24)**2)*exp(-t*4)
  else:
   env=(.15+.85*cos(5*k-4*t)**4)*(1-abs(k)**2)
  h=amp*env*(.17+.45*sin(i*3.3+7*t)**2+.38*cos(i*.57+t*8)**2)
  if h>1:a.line(x,y-h,x,y+h,gold if abs(k)<.33 else A,3.4 if V else 5.3)
def title(a,text,t,y,width,f='d',size=140,c=I):
 q=out(t,0,.54)
 if q:a.text(text,C,y+60*(1-q),size,f,c,width,alpha=q,scale=.96+.04*q,tracking=-.035 if f=='d' else 0)
def hook(t):
 a=stage(1.8<=t<3.4)
 if t<1.8:
  a.dim(1-ease(t,.06,.65))
  title(a,'Read this quietly.',t-.16,J,790,'s',77 if V else 61)
 elif t<3.4:
  u=t-1.8
  for j,(s,y,h,w) in enumerate(([('NOW',405,379,910),('READ',771,379,910),('THIS',1124,379,910),('LOUD.',1493,379,910)] if V else [('NOW READ',244,423,1710),('THIS LOUD.',752,520,1750)])):
   b=u-.042*j
   if b<0:continue
   z=1+.36*exp(-22*b)-.038*sin(24*b)*exp(-7*b)+.034*u
   a.text(s,C,y,h,'a',A if V and j==3 else K,w,scale=z,tracking=-.012)
  if not V:
   a.line(102,477,1818,477,A,6)
   k=out(u,0,.44);a.circle(102+1716*k,477,11,A)
 else:
  u=t-3.4;q=ease(t,4.56,5.18)
  if V:
   title(a,'Words have',u,J-92+92*q,895,'d',166)
   title(a,'a voice.',u-.2,J+81-81*q,790,'s',188,gold)
  else:
   a.text('Words have a',C-207,J+55*(1-out(u,0,.49)),148,'d',I,990,alpha=out(u,0,.44),tracking=-.04)
   a.text('voice.',C+428,J+52*(1-out(u,.16,.7)),166,'s',gold,465,alpha=out(u,.16,.65))
  if q:
   half=max(1,round(H*.25*(1-q)))
   strip=cv.resize(a.im[H//4:3*H//4],(D,half*2))
   a=stage();paste(a.im,strip,0,H//2-half)
 return a
def reveal(t):
 a=hook(t) if t<5.18 else stage()
 q=ease(t,5.27,5.98)
 y=J+q*Y*.28
 if t<6.8:
  wave(a,t,y,(145 if V else 127)*ease(t,4.77,5.21)*(1-q),X*(.65+.31*q))
  if q:
   hh=round((270 if V else 290)*q)
   if hh>3:plate(a,still('timeline'),C,y+Y*.43*ease(t,6.12,6.83),X,hh,705+200*q,885,530 if V else 1030,alpha=q,r=12)
 if t>5.72:
  dz=Y*.56*ease(t,8.48,9.22)
  title(a,'Introducing',t-5.72,J-(298 if V else 289)-dz,630,'s',77,gold)
  mark(a,t-5.89,J-46-dz,824 if V else 925)
  title(a,'Your voice. Made visible.',t-6.58,J+219-dz,932,'d',76 if V else 83)
 return a
def end(t):
 a=stage()
 mark(a,t,Y*(.197 if V else .156),550 if V else 495)
 y=Y*(.352 if V else .347)
 for j,(s,x) in enumerate(zip(['Make','every','word'],[-270,-2,264])):
  u=out(t,.29+j*.25,.69+j*.25)
  if u:a.text(s,C+x,y+(1-u)*48,100,'s' if j==1 else 'd',gold if j==1 else I,248,alpha=u,tracking=-.03)
 y2=Y*(.607 if V else .734)
 k=ease(t,.5,1.25)
 if k:a.line(C-k*X*.406,y2,C+k*X*.406,y2,A,6)
 b=t-1.50
 if b>-.34:
  z=ramp(b,-.34,0);bounce=0 if b<0 else 34*exp(-8*b)*abs(sin(b*17))
  cut=int((y+50)*S);prev=a.im[:cut].copy()
  a.text('LAND.',C,y2-3-bounce-(1-z*z)*134,388 if V else 328,'a',I,851,base=True,alpha=ease(z,.3,.99),tracking=-.016,scale=.92+.08*z)
  a.im[:cut]=prev
  if b>=0:wave(a,b,y2,156,X*.80,True)
 bottom=Y*(.696 if V else .828)
 title(a,'Start creating today.',t-1.94,bottom,850,'s',69 if V else 50)
 title(a,'lekhacaptions.com',t-2.16,bottom+(100 if V else 78),920,'d',79 if V else 63,gold)
 return a


def pointer(a,xy,t,size=2.1):
 x,y=xy
 if 0<x<X and 0<y<Y:a.cursor(x,y,t,size)
def trace(a,cam,key,u):
 ev=events(key)
 pos=[e for e in ev if e['kind']=='cursor' and e['t']<=u]
 if pos:
  b=pos[-1]
  age=u-max([-10]+[e['t'] for e in ev if e['kind']=='click' and e['t']<=u])
  pointer(a,cam(b['x'],b['y']),age,2.3)
@cache(None)
def events(key):return json.load(open('Assets/'+key+'.json'))['log']
def headline(a,t,first,second,light=False):
 if V:
  title(a,first,t,242,900,'d',123,K if light else I)
  title(a,second,t-.14,378,900,'s',134,A if light else gold)
 else:
  for j,(s,y,f,c) in enumerate([(first,439,'d',K if light else I),(second,620,'s',A if light else gold)]):
   q=out(t,.12*j,.59+.12*j)
   a.text(s,146,y+56*(1-q),164,f,c,683,alpha=q,align=0,tracking=-.036 if f=='d' else 0)
def magic(t):
 a=stage();u=t-9
 if t<12.4:
  st=1.66+1.70*u
  b=raw('upload',st)
  k=out(u,0,.58)
  cx,cy,zoom=motion(st,(1.65,907,480,650),(2.57,907,561,507),(3.1,907,512,620),(4.6,907,512,620),(5.95,907,606,632),(6.48,907,482,775),(7.8,907,456,755))
  w=980 if V else 937
  cam=plate(a,b,C if V else 1322,(1070 if V else 540)+(1-k)*450,w,1030 if V else 920,cx,cy,zoom,1.5,38,1-k*.86,k)
  trace(a,cam,'upload',st)
  headline(a,u if st<5.95 else st-5.95,*(['You','speak.'] if st<5.95 else ['AI','captions.']))
 elif t<13.43:
  k=out(t,12.4,13.73)
  w=933 if V else 855
  plate(a,still('timeline'),C if V else 1318,1090 if V else J,w,1210 if V else 978,220,304+65*k,355-42*k,2,33,-.72+.43*k)
  headline(a,1,'AI','captions.')
 else:
  # Sample spoken line. Same recording and palette as the edit.
  u=t-13.43;vx=C if V else 1322;w=830 if V else 559;h=w*16/9
  if not V:headline(a,1,'AI','captions.')
  else:title(a,'AI captions.',1,148,820,'d',110)
  hero(a,vx,J,w,h,u*.76,False,u-.10)
 return a
def hero(a,x,y,w,h,t,styled,age):
 img=raw('Dream',t)
 plate(a,img,x,y,w,h,360,640,720,1,28)
 r=w/408
 def word(txt,xp,yp,size,f,delay):
  q=age-delay
  if q<0:return
  z=spring(q,1.6)
  if f!='geo':
   a.text(txt,x+xp*r,y+(yp+8*(1-z))*r,size*r,f,I,w*.86,alpha=clip(z*2),scale=.79+.21*z,shadow=.64)
  else:gradient(a,x+xp*r,y+(yp+12*(1-z))*r,r*size,txt,z)
 if styled:
  word('Dream',-54,94,27,'b',0)
  word('BIGGER.',-46,161,47,'geo',.37)
 else:
  word('Dream',-58,94,27,'b',0)
  word('BIGGER.',47,94,27,'b',.37)
def gradient(a,x,y,sz,txt,z):
 m,_=mask(txt,'geo',round(sz*S))
 m=cv.resize(m,None,fx=.66+.34*z,fy=.66+.34*z,interpolation=cv.INTER_CUBIC)
 h,w=m.shape
 clr=cv.resize(np.uint8([[col('FFDE23'),col('F99524'),col('F14C3B')]]),(w,h))
 blend(a.im,clr,m,x*S-w/2,y*S-h/2,clip(z*2))
def edit(t):
 a=stage();u=t-15
 k=motion(u,(0,0),(.68,0),(1.46,1))[0]
 sh=round(k*20)
 step=round(ease(u,2.72,3.50)*16)
 pic='base' if u<.68 else 'drag'+str(max(1,sh)) if u<1.5 else 'moved' if u<1.91 else 'panel' if not step else 'size'+str(step) if u<4.04 else 'fonts' if u<4.8 else 'applied' if u<5.45 else 'palette' if u<6.22 else 'color' if u<6.97 else 'done'
 src=still(pic)
 if u<1.91:
  # Push to the on-video word. The selection and alignment guides are native.
  z=out(u,0,.85)
  ww=965 if V else 935
  cam=plate(a,src,C if V else 1311,1072 if V else J,ww,1085 if V else 927,936-17*k,556+40*z+21*k,467-132*z,2,37,-.49+.47*z)
  xy=motion(u,(0,1082,495),(.68,983,585),(1.46,880,652),(1.91,890,652))
  pointer(a,cam(*xy),u-.68,2.6)
  headline(a,u,'Move','it.')
 elif u<6.97:
  # Two optical crops of one full editor frame.
  z=out(u,1.91,2.46)
  if V:
   ww=948;hh=534;ax=C;ay=468;bx=C;by=1266;pw=808;ph=944
  else:
   ww=1028;hh=651;ax=585;ay=622;bx=1457;by=551;pw=624;ph=945
  cam1=plate(a,src,ax,ay,ww,hh,922,637,354-20*ease(u,2.7,3.5),2,29)
  if not V:
   titlex=out(u,1.91,2.56)
   a.text('Style it.',ax,162+50*(1-titlex),155,'s',gold,888,alpha=titlex)
  else:title(a,'Style it.',u-1.91,103,773,'s',115,gold)
  cy,span=motion(u,(1.91,377,349),(2.69,330,322),(3.87,330,322),(4.4,532 if V else 456,335 if V else 339),(4.84,532 if V else 456,335 if V else 339),(5.38,336,326),(6.9,380,319))
  cam=plate(a,src,bx+(1-z)*342,by,pw,ph,1321,cy,span,2,27,.65*(1-z),z)
  xy=motion(u,(1.91,890,652),(2.72,1256,325),(3.5,1368,325),(4.04,1214,268),(4.8,1315,668),(5.45,1321,196),(6.22,1286,421),(6.93,1374,508))
  age=u-max(i for i in [1.91,2.72,4.04,4.8,5.45,6.22] if u>=i)
  if u<2.72:
   start=cam1(890,652);stop=cam(1256,325);p=ease(u,1.91,2.72)
   dest=(lerp(start[0],stop[0],p),lerp(start[1],stop[1],p)-sin(pi*p)*106)
  else:dest=cam(*xy)
  pointer(a,dest,age,2.35)
 else:
  a=stage(True)
  q=u-6.97
  headline(a,q,'Make it','yours.',True)
  w=(744 if V else 525)*(1+q*.031)
  hero(a,C if V else 1318,1156 if V else J,w,w*16/9,1.24+q,True,q-.1)
 return a
def frame(t):
 if t<4.77:return hook(t)
 if t<9:return reveal(t)
 if t<15:return magic(t)
 if t<24:return edit(t)
 if t<30:return styles(t)
 if t<35:return language(t)
 if t<40:return finish(t)
 return end(t-40)

