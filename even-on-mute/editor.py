from visual import *
def load(k):
 p=f'C:/Users/ADMIN/Pictures/Screenshots/Screenshot ({k}).png'
 a=cv.imread(p)[87:728].copy();a[590:637,0:51]=a[589,0]
 return cv.resize(a,None,fx=2,fy=2,interpolation=cv.INTER_CUBIC)
base=load(2838);lib=load(2782)
grey='9898A3';char='0B0B0D';stroke='343439';tab='18181B'
def popup(a,t):
 mode='style' if 18.29<=t<19.15 else 'anim' if t>=20.17 else 'font'
 size=round(18+11*ease(t,17.05,17.37));m=ease(t,19.42,19.88)
 a.rect(880,107,164,28,'232326')
 a.text('EDITING:',884,113,7,'reg',grey,align=0)
 a.text('unforgettable.',884,125,11,'b',W,align=0)
 a.rect(855,140,237,31,tab)
 for i,label in enumerate(['Font','Style','Animate']):
  active=mode==['font','style','anim'][i]
  a.text(label,894+i*79,155,11,'reg',W if active else grey)
  if active:a.line(855+i*79,171,933+i*79,171,W,1)
 if mode=='font':
  a.rect(869,203,133,20,'19191C')
  a.text('Anton' if t>=17.87 else 'Inter',878,214,10,'reg',W,align=0)
  a.rect(863,236,217,34,char);a.text('SIZE',865,247,9,'reg',grey,align=0)
  a.text(str(size)+'px',1078,247,10,'reg',W,align=1)
  pos=865+213*(size-12)/48
  a.line(865,260,1078,260,stroke,2);a.line(865,260,pos,260,W,2)
  a.circle(pos,260,7,tab);a.circle(pos,260,7,W,1.4)
  if m>0:
   a.rect(861,500,218,17,char);a.line(865,509,1078,509,stroke,2);a.line(865,509,972+m*14,509,W,1)
   a.circle(972+m*14,509,7,tab);a.circle(972+m*14,509,7,W,1.6)
   a.rect(1030,489,47,12,'27272A');a.text(str(round(39*m)),1054,496,9)
  if 17.54<=t<17.91:
   a.rect(865,228,214,103,'1B1B1F');a.rect(865,228,214,103,stroke,1)
   for i,(v,f) in enumerate([('Inter','reg'),('Anton','a'),('Poppins','reg')]):
    if i==1:a.rect(867,263,210,32,'3C3222')
    a.text(v,879,246+i*33,12,f,I,align=0)
 if mode=='style':
  a.rect(855,173,234,343,char)
  a.text('COLOR',865,189,10,'reg',grey,align=0)
  for j,c in enumerate([W,'000000','FACC15','EF4444','3B82F6',G,'EC4899','22C55E']):
   x=865+j*27.1;a.rect(x,202,21,21,c)
   if (j==5 and t>=18.62) or (j==0 and t<18.62):a.rect(x-1,201,23,23,W,1)
  a.rect(865,233,32,22,G if t>=18.62 else W)
  a.rect(905,233,173,22,tab);a.text('#F5A623' if t>=18.62 else '#FFFFFF',916,244,10,'mono',I,align=0)
  a.text('GRADIENTS',865,281,10,'reg',grey,align=0)
  for j,(c,d) in enumerate([('FACC15','EF4444'),(G,'3B82F6'),('06B6D4','2563EB'),('EC4899',G),('4ADE80','0D9488'),('FB923C','DB2777'),('60A5FA','4F46E5')]):
   x=865+j%4*55;y=295+j//4*29
   a.im[y*2:y*2+45,x*2:x*2+99]=np.linspace(col(c),col(d),99).astype('uint8')
  a.line(865,364,1078,364,stroke,1)
  a.text('BACKGROUND',865,386,10,'reg',grey,align=0);a.rect(865,400,213,23,tab);a.text('Background',874,412,10,'reg',I,align=0)
  a.line(865,444,1078,444,stroke,1);a.text('EFFECTS',865,463,10,'reg',grey,align=0)
 if mode=='anim':
  a.rect(855,173,234,343,char)
  a.text('ANIMATION',865,190,10,'reg',grey,align=0)
  for i,label in enumerate('None Rise Pan Fade Pop Wipe Blur Succession Breathe Baseline Drift Tectonic Tumble'.split()):
   x=865+i%3*73;y=204+i//3*34
   active=i==(1 if t>=20.48 else 0)
   a.rect(x,y,67,27,G if active else tab);a.rect(x,y,67,27,G if active else stroke,.75)
   a.text(label,x+33,y+13,10,'reg',W if active else 'B5B4BE',width=64)
  if t>=20.48:
   a.text('SPEED',865,398,10,'reg',grey,align=0);a.text('1.00x',1078,398,10,'reg',I,align=1)
   a.line(866,416,1076,416,stroke,2);a.line(866,416,956,416,W,2);a.circle(956,416,6,I)
  a.text('These animations apply to this specific word only.',971,466,8,'reg',grey,width=211)
def move(a,t,marks):
 if t<marks[0][0] or t>marks[-1][0]:return
 last=-1
 for i,(tm,x,y,b) in enumerate(marks):
  if tm<=t and b:last=tm
  if t<tm:
   pt,px,py,_=marks[i-1];u=ease(t,pt,tm)
   a.cursor(lerp(px,x,u),lerp(py,y,u),t-last,.79)
   return
def panel(t):
 template=23<=t<24; exp=t>=36
 a=Canvas((lib if template else base).copy(),2)
 if template:
  im=photo(43161,0,472,838,.59,.5,1.07,.38,1.2)
  paste(a.im,im,1170,194)
  if t>=23.42:
   a.rect(64,256,196,242,G,1.1)
   a.text('Go a little',704,347,20,'b',I);a.text('further.',704,375,31,'b','00F4AD')
  move(a,t,[(23,223,421,0),(23.42,169,372,1),(23.65,169,372,0)])
  return a.im
 if t<15:
  a.rect(853,96,243,429,'080808')
  im=photo(34468,1.64,454,808,.514,.5,1.103,.46,1.05);paste(a.im,im,1186,208)
  for i,(x,word) in enumerate([(630,'अब'),(678,'मेरी'),(729,'बारी'),(772,'है।')]):
   a.text(word,x,410,25,'hi',G if i==1 else I,shadow=.8,base=True)
  if t<13.55:a.select(678,399,45,33,G,.84)
 else:
  a.rect(853,96,243,429,'090909')
  if exp or t<16.28:
   a.rect(69,260,207,258,'09090B',1.5)
  a.rect(1124,140,225,98,'101010')
  a.text('TYPOGRAPHY',1131,150,8,'b',I,align=0,tracking=.1)
  a.text('Font Family',1131,187,8,'reg',I,align=0);a.rect(1131,197,207,27,tab);a.rect(1131,197,207,27,stroke,.75);a.text('Inter',1141,210,10,'reg',I,align=0)
  u=21 if exp else t; m=ease(u,19.42,19.88)
  im=photo(44028,2.45+min(1.72,u-15),454,808,.59,.45,1.04,.5,1.08);paste(a.im,im,1186,208)
  a.text('Make' if u<15.24 else 'Make something',707,353,17,'b',I,shadow=.88)
  if u>=15.52:
   p=out(u,15.52,15.8)
   if 20.48<=u<20.9:p=out(u,20.48,20.9)
   size=18+11*ease(u,17.05,17.37)
   x=707;y=383+m*39+(1-p)*19
   ww,hh=a.text('unforgettable.',x,y,size,'a' if u>=17.87 else 'b',G if u>=18.62 else W,width=206,shadow=.88,alpha=p)
   if 16.32<=u<20.48:a.select(x,y,ww+9,hh+9,G,.64)
  if 16.32<=t<21.18:
   a.im[192:1050,1706:2192]=base[192:1050,1706:2192]
   popup(a,t)
  move(a,t,[(16.02,762,427,0),(16.32,742,382,1),(16.49,742,382,0),(16.99,895,260,0),(17.05,895,260,1),(17.37,951,260,0),(17.54,1007,215,1),(17.82,924,277,0),(17.87,924,277,1),(18.29,978,155,1),(18.62,1011,212,1),(18.83,1011,212,0),(19.15,905,155,1),(19.36,956,353,0),(19.45,972,509,1),(19.88,986,509,0),(20.17,1052,154,1),(20.48,971,218,1),(20.67,971,218,0),(21.02,1054,316,0)])
 a.rect(603,114,40,16,'121213');a.circle(611,122,2,W);a.text('REC',628,122,7)
 a.rect(746,114,64,16,'121213');a.text('9:16 - 24FPS',778,122,7)
 if exp:
  if t>=36.66:a.rect(1262,10,84,22,G,1)
  move(a,t,[(36,1192,87,0),(36.36,1251,57,0),(36.67,1304,23,1),(36.8,1304,23,0)])
 return a.im
@cache(4)
def paper(w,h):
 x=np.linspace(-1,1,280);y=np.linspace(-1,1,280)[:,None]
 v=7-10*(x+.41)**2-6*(y+.52)**2-9*np.exp(-((y-.4*x-.75)/.38)**2)
 field=np.clip(np.array(col(I))+v[:,:,None],0,255).astype(np.uint8)
 return cv.resize(field,(w,h))
@cache(1)
def shadow():
 m=np.zeros((1642,3080),np.uint8);m[228:1510,180:2900]=107
 return cv.GaussianBlur(cv.resize(m,(770,411)),(0,0),13)
def product(t,V,S,cover):
 w,h=(1080,1920) if V else (1920,1080);X=w/2;Y=h/2;pw,ph=rnd(w*S,h*S)
 if t<10.55:
  if t>=10.19:
   p=out(t,10.19,10.43);cover.select(X-84,.76*h-54,212*p,144,G,2.15)
  return cover
 board=panel(t)
 if t<15:
  a=Canvas(paper(pw,ph).copy(),S)
  p=ease(t,10.55,12.46)
  z0=w/227;z1=(.717 if V else 1.16)+.026*ramp(t,12.3,15)
  z=math.exp(lerp(math.log(z0),math.log(z1),p))
  cx=lerp(706.5,680,p);cy=lerp(306,320,p)
  dy=lerp(Y,1058 if V else 633,p)
  Lft=X-cx*z;top=dy-cy*z
  if z<2.25:
   sw,sh=rnd(1540*z*S,821*z*S)
   blend(a.im,'3B2819',cv.resize(shadow(),(sw,sh)),(Lft-90*z)*S,(top-90*z)*S,.76)
  if p>.49:
   tilt=math.sin(p*math.pi)*.024
   dst=np.float32([[0,0],[1360,0],[1360,641],[0,641]])*z
   dst[:,1]+=np.array([1,-1,-.28,.28])*tilt*641*z
   dst[:,0]+=np.array([.8,-.2,.2,-.8])*tilt*641*z
   dst+=(Lft,top)
   mat=cv.getPerspectiveTransform(np.float32([[0,0],[2720,0],[2720,1282],[0,1282]]),dst*S)
   cv.warpPerspective(board,mat,(pw,ph),dst=a.im,borderMode=cv.BORDER_TRANSPARENT)
  else:
   M=np.array([[S*z/2,0,Lft*S],[0,S*z/2,top*S]])
   cv.warpAffine(board,M,(pw,ph),dst=a.im,borderMode=cv.BORDER_TRANSPARENT)
  if p<.49:
   ww,hh=rnd(227*z,min(h,404*z))
   x0=X+(706.5-cx)*z-ww/2;y0=dy+(306-cy)*z-hh/2
   j=ease(p,0,.49)
   pic=photo(34468,1.64,ww,hh,.514,lerp(.414,.50,j),lerp((1.04 if V else 1.28)+.045*1.51,1.103,j),.46,1.05)
   win=Canvas(pic)
   y=hh*.76;sz=lerp(125,z*25,j)
   for k,(xx,word) in enumerate([(630,'अब'),(678,'मेरी'),(729,'बारी'),(772,'है।')]):
    dx=lerp([-296,-84,141,333][k],(xx-706.5)*z,j)
    win.text(word,ww/2+dx,y,sz,'hi',G if k==1 else I,shadow=.8,base=True)
   win.select(ww/2+lerp(-84,-28.5*z,j),y-.44*sz,sz*1.76,sz*1.24,G,sz*.02)
   paste(a.im,cv.resize(pic,rnd(ww*S,hh*S)),x0*S,y0*S)
  q=out(t,12.13,12.72)
  if q>0:
   if V:
    a.text('Meet',X,484+25*(1-q),120,'s',A,alpha=q)
    a.text('Lekha Captions.',X,618+25*(1-q),128,'b',K,width=960,alpha=q)
   else:
    a.text('Meet',583,146+22*(1-q),98,'s',A,alpha=q)
    a.text('Lekha Captions.',1084,146+22*(1-q),99,'b',K,width=744,alpha=q)
  return a
 if t<23:
  m=ease(t,16.09,16.99);n=ease(t,20.58,21.35)
  zoom=lerp(4.36 if V else 2.08,2.0 if V else 2.32,m)
  zoom*=1+.025*ramp(t,17,20)
  zoom=lerp(zoom,4.1 if V else 3.25,n)
  cx=lerp(lerp(707,841,m),707,n);cy=lerp(lerp(314,309,m),354,n)
  if t>21.15:
   p=ease(t,21.15,21.54);zoom*=1+3.1*p
   cy=lerp(cy,422,p)
 elif t<36:
  p=ease(t,23.0,23.43);zoom=lerp(3.31,3.86,p) if V else lerp(2.1,2.47,p)
  cx=175 if V else 440;cy=320
 else:
  p=ease(t,36,36.58);zoom=lerp(1.98,3.98,p) if V else lerp(1.55,3.55,p)
  cx=1360-X/zoom+lerp(0,15,p);cy=Y/zoom-lerp(5,58 if V else 26,p)
 M=np.array([[S*zoom/2,0,(X-cx*zoom)*S],[0,S*zoom/2,(Y-cy*zoom)*S]])
 a=Canvas(cv.warpAffine(board,M,(pw,ph),borderValue=col('080808')),S)
 if 21.34<t<21.55:
  p=ease(t,21.34,21.55);cv.addWeighted(a.im,1-p,solid(pw,ph,A),p,0,dst=a.im)
 return a



