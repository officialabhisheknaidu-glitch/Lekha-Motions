"""Original landscape animation. World units are fractions of sensor height."""
from gfx import *
from math import pi,sin,cos
cv.setNumThreads(3)
def color(x):return np.float32(col(x))
def ramp3(a,b,v):return a+(b-a)*v[...,None]
def noise(rng,w,h,sx,sy):
 return cv.resize(rng.standard_normal((sy,sx),dtype=np.float32),(w,h),interpolation=cv.INTER_CUBIC)
palettes=[
'261E34 E67D40 FFD395 FFF7CA DA6E37 241A2C 090C16',
'081432 355797 AFE1FF E3FAFF 547AA8 141F47 081124',
'231B3C B84662 FF9B76 FFE7BC D84263 431844 100C21',
'021B25 176973 9CE5CC FFF9D7 367A79 0A343F 031726',
'251536 77458D E6A1CD FFDCAA 965F9C 32244D 140F1E',
'18151F 70605B F6DDC6 FFF8DC A87B6B 292531 0E1019']
class World:
 def __init__(self,aspect,h,variant):
  self.h=h;self.w=w=round(h*aspect);self.k=k=variant
  rng=np.random.default_rng(117+k*17)
  a,b,c,d,e,f,g=map(color,palettes[k].split())
  self.d=d
  y,x=np.mgrid[:h,:w].astype('f')/h
  x-=aspect/2
  self.sunx=sx=[.053,-.09,.10,-.05,.033,.09][k];self.sy=sy=[.346,.218,.32,.34,.24,.326][k]
  self.r=rad=[.067,.048,.098,.088,.082,.065][k]
  dist=np.sqrt((x-sx)**2+(y-sy)**2)
  haze=np.clip(1-dist*1.15,0,1)
  z=np.clip((y+.13)*1.93+.24*haze,0,1)
  sky=ramp3(a,b,z**2)
  sky=ramp3(sky,c,.88*haze**3.4)
  # Long lit cloud banks
  fbm=sum(noise(rng,w,h,max(3,int(aspect*i)),i*8)*i**(-.49) for i in [3,7,17,41,103,210])
  cloud=np.clip(fbm-.04,0,1)*.37*np.clip((.51-y)*4,0,1)
  sky=ramp3(sky,b*.53,cloud)
  sky=ramp3(sky,c,np.clip(-fbm-.06,0,1)*.32)
  sky=ramp3(sky,d,.51*np.exp(-dist**2/.029))
  if k in (1,4,3):
   for n in range(int(350*aspect)):
    u,v=rng.random(2)
    if v<.29:cv.circle(sky,(round(u*w),round(v*h)),round(rng.random()*.001*h),tuple((d*rng.uniform(.46,.96)).tolist()),-1)
  self.sky=np.clip(sky,0,255).astype('uint8')
  self.layers=[]
  for i in range(9):
   depth=(i/8)**1.53
   speed=(.015+.21*depth**2)
   pad=int(h*(speed*1.2+.04))
   size=w+pad*2
   # Fractal ridge silhouette, progressively resolved conifers
   xx=np.arange(size)/h-size/h*.5
   mid=.384+i*.046
   ridge=mid+(.046+.077*depth)*np.sin(xx*6.1+1.59*i+k*.8)+.046*np.cos(xx*10.8+1.17*i)
   if i<2:ridge+=.016
   for j in [5,11,23,56,137,353,781]:
    m=rng.normal(size=round(size/h*j))
    ridge+=np.interp(np.linspace(0,len(m)-1,size),np.arange(len(m)),m)*.089/j**.83
   ridge+=.037+.017*sin(i+1)
   ridge=(ridge*h).astype(np.int32)
   floor=ridge.copy()
   if i>3:
    for n in range(round(size/(.003*h*(1+depth*4)))):
     px=rng.integers(0,size)
     ht=round(.104*h*depth**4*rng.uniform(.32,1.16))
     if ht<3:continue
     span=round(ht*.23)
     ix=np.arange(max(0,px-span),min(size,px+span+1))
     canopy=floor[px]-ht*(1-np.abs(ix-px)/(span+1)*rng.uniform(.61,1.26,len(ix)))
     ridge[ix]=np.minimum(ridge[ix],canopy)
   top=max(0,ridge.min()-1);bot=min(h,round((mid+.38)*h))
   yy=np.arange(top,bot,dtype='f')[:,None]/h
   tone=(e+(f-e)*min(1,i/4.6)) if i<5 else (f+(g-f)*(i-4)/4)
   fog=.36*noise(rng,size,bot-top,10,33)+.14*noise(rng,size,bot-top,42,118)
   mist=np.clip(.36+2.9*(yy-mid)+.31*fog,0,1)
   tint=ramp3(tone,c if i<4 else e,mist*(.54-i*.065))
   beam=np.exp(-((xx-sx-(yy-sy)*.35)/(.25+.025*i))**2)
   tint=ramp3(tint,d if i<3 else e,beam*(.68*(1-depth)**3))
   # Layer RGB extends to the bottom so the camera can travel across deep valleys.
   pix=np.zeros((h-top,size,3),np.uint8);pix[:bot-top]=np.clip(tint,0,255);pix[bot-top:]=pix[bot-top-1]
   mask=(np.arange(top,h)[:,None]>=ridge[None,:]).astype('uint8')*255
   self.layers.append((top,pad,speed,pix,mask))
  self.grain=rng.normal(0,2.05,(h,w)).astype('int16')
 def draw(self,u):
  h,w=self.h,self.w
  img=self.sky.copy()
  dx=int((.5-u)*h*.014)
  x=round(w/2+self.sunx*h)+dx;y=round(h*(self.sy-.032*(u-.5)))
  cv.circle(img,(x,y),round(self.r*h),tuple(self.d.tolist()),-1,16)
  if self.k==1:cv.circle(img,(x-round(h*.018),y-round(h*.009)),round(self.r*h),col('384D7A'),-1,16)
  for i,(top,pad,speed,pix,m) in enumerate(self.layers):
   l=pad+round((u-.5)*h*speed*2)
   cv.copyTo(pix[:,l:l+w],m[:,l:l+w],img[top:])
  for i in range(7):
   # Independent banking and wing beats
   phase=15*u+i*1.31;size=h*(.007+.003*(i%4))
   x=(u*.54-.355+.061*i)*h+w/2;y=(.279-.07*u+.023*sin(i*4.8+u*3)+.008*(i-3))*h
   if -size<x<w+size:
    pts=[]
    for v in np.linspace(-1,1,15):
     dy=abs(v)*(.66*sin(phase)+.28)-v*v*.21+v*.24*cos(phase*.4)
     pts.append(rnd(x+v*size,y-dy*size))
    cv.polylines(img,[np.int32(pts)],False,col('241922'),max(1,round(size*.086)),16)
  for c in range(3):img[:,:,c]=cv.add(img[:,:,c],self.grain,dtype=cv.CV_8U)
  return img
def make(k):
 h=1920 if k==0 else 960;w=h*9//16
 world=World(9/16,h,k)
 name='Dream' if not k else 'view'+str(k)
 p=sp.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-s',f'{w}x{h}','-pix_fmt','bgr24','-r','30','-i','-','-an','-pix_fmt','yuv420p','-preset','veryfast','-crf','13','Assets/'+name+'.mp4'],stdin=sp.PIPE)
 count=330 if not k else 120
 for n in range(count):p.stdin.write(memoryview(world.draw(n/count)))
 p.stdin.close();assert p.wait()==0
 print(name,flush=True)
if __name__=='__main__':
 if len(sys.argv)>1:
  for k in sys.argv[1:]:make(int(k))
 else:cv.imwrite('Review/art.jpg',np.hstack([World(9/16,480,k).draw(.38) for k in range(6)]))


