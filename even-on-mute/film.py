from visual import *
from editor import product
logo=cv.imread('logo.png',-1)
def setup(vertical,ratio):
 global V,S,w,h,X,Y,pw,ph
 V=vertical; S=ratio;w,h=(1080,1920) if V else (1920,1080);X=w/2;Y=h/2;pw,ph=rnd(w*S,h*S)
def blank(c=K):return Canvas(solid(pw,ph,c),S)
def shot(n,t,x=.5,y=.5,z=1,d=.48,b=1):
 return Canvas(cv.resize(photo(n,t,min(pw,w),min(ph,h),x,y,z,d,b),(pw,ph)) if S>1 else photo(n,t,pw,ph,x,y,z,d,b),S)
def mute(a,x,y,z):
 p=np.array([[-25,-7],[-16,-7],[-5,-16],[-5,16],[-16,7],[-25,7]],float)
 cv.fillPoly(a.im,[np.int32((p*z+[x,y])*S)],col(I),cv.LINE_AA)
 for i in [-1,1]:a.line(x+5*z,y+7*i*z,x+19*z,y-7*i*z,I,3*z)
def enter(a,txt,x,y,size,f,c,t,at,dur=.27,dy=27,**kw):
 if t<at:return
 p=out(t,at,at+dur);a.text(txt,x,y+dy*(1-p),size,f,c,alpha=min(p*1.45,1),**kw)
def sentence(a,txt,at,u,f,size,cy,colors,wide=.86,space=.23):
 ws=txt.split();widths=[mask(k,f,round(size))[0].shape[1] for k in ws];gap=space*size;total=sum(widths)+gap*(len(ws)-1);ratio=min(1,w*wide/total);x=X-total*ratio/2
 for i,k in enumerate(ws):
  p=out(u,at[i],at[i]+.24)
  if p>0:a.text(k,x,cy+(1-p)*24,size*ratio,f,colors[i],align=0,shadow=.94,alpha=min(1,2*p),base=True)
  x+=(widths[i]+gap)*ratio
def hero(u,close=False):
 x=.552-.038*ease(u,.5,1.51)
 return shot(34468,.13+u,x,.317 if close else .414,(1.66 if V else 2.9)-.15*u if close else (1.04 if V else 1.28)+.045*u,.18 if close else .46,1.05)
def comic(u):
 return shot('comedy-hd' if os.path.isfile('comedy.ok') else 52196,3.55+u,.59 if V else .54,.415,1.04+.055*u,.51,1.09)
def fit(u,close=False):
 return shot(52317,1.1+u*1.36,.749 if V else (.727 if close else .5),.367 if close else .50,(1.73 if close else 1.04)+u*.052,.24,1.24)
def first(t):
 if t<.9:a=hero(t,True)
 elif t<1.67:a=comic(t-.9)
 elif t<2.7:a=fit(t-1.67,True)
 else:
  a=blank()
  if t<2.83:mute(a,X,Y,1.5)
  if V:
   enter(a,'Did you',X,Y-83,132,'b',I,t,2.77)
   enter(a,'catch that?',X,Y+62,145,'s',I,t,2.86,width=927)
  else:
   enter(a,'Did you',X-329,Y,123,'b',I,t,2.77)
   enter(a,'catch that?',X+221,Y,137,'s',I,t,2.86,width=610)
  return a
 if .34<=t<2.7:mute(a,w-85,134 if V else 77,1.15)
 return a
def reply(t):
 if t<5.5:
  u=t-4;a=fit(u)
  x,y=(X,1270) if V else (492,510)
  enter(a,'ONE',x,y-216,121,'a',I,u,0,.14,shadow=.72)
  if u>.22:a.text('MORE',x,y,337 if V else 319,'a',R,scale=.53+.47*out(u,.22,.52),shadow=.66)
  enter(a,'REP.',x,y+222,148,'a',I,u,.53,.18,shadow=.7)
  return a
 if t<7:
  u=t-5.5;a=comic(u)
  y=1275 if V else 766
  sentence(a,'That was the',[0,.2,.342],u,'b',89,y,[I]*3)
  enter(a,'plan.',X,y+125,199,'s',L,u,.53,.20,dy=13,shadow=.88)
  return a
 u=min(t-7,1.51);a=hero(u)
 if 8.53<=t<9.96:
  p=ease(t,8.53,8.75)*(1-ease(t,9.74,9.96))
  a.dim(.76*p)
  if t<8.66 or t>9.82:sentence(a,'अब मेरी बारी है।',[0,.205,.53,.89],u,'hi',125,.76*h,[I,G,I,I])
  if 8.63<=t<=9.86:
   enter(a,'Feel every',X,Y-93,138 if V else 154,'b',I,t,8.63)
   enter(a,'word.',X,Y+106,263,'s',G,t,8.79)
 else:sentence(a,'अब मेरी बारी है।',[0,.205,.53,.89],u,'hi',125,.76*h,[I,G,I,I])
 return a
def statement(t):
 a=blank(A)
 enter(a,'Your words.',X,Y-110,171 if V else 186,'b',K,t,21.53,width=w*.88)
 enter(a,'Your rules.',X,Y+100,206 if V else 230,'s',K,t,21.75,width=w*.88)
 return a
def montage(t):
 if t<24.75:
  u=t-23.63;a=shot(43161,.04+u*1.5,.63 if V else .555,.5,1.07,.32,1.24)
  enter(a,'Go a little',X,h*.635,86,'reg',I,u,.01,shadow=.63)
  enter(a,'further.',X,h*.635+140,157,'b','00F4AD',u,.18,shadow=.85)
 elif t<25.75:
  u=t-24.75;a=shot(4855,4.37+u*1.4,.47,.46,1.06+.055*u,.35,1.06)
  x=X if V else 432;y=1250 if V else 518
  enter(a,'OWN',x,y-79,211,'a',I,u,0,.21,shadow=.69)
  enter(a,'THE WALK.',x,y+93,163,'a',L,u,.18,.24,shadow=.75)
  if u>.79:
   j=ease(u,.79,1)
   b=shot(2960,1.32+(u-1)*1.14,.565 if V else .508,.44,1.06+(u-1)*.075,.55,1.02)
   x=round((1.23*j-.22)*pw);edge=round(.19*pw)
   m=np.zeros((ph,pw),np.uint8);cv.fillConvexPoly(m,np.array([[0,0],[x+edge,0],[x,ph],[0,ph]],np.int32),255)
   m=cv.blur(m,(max(3,round(pw*.025)),3));blend(a.im,b.im,m,0,0)
 elif t<26.75:
  u=t-25.75;a=shot(2960,1.32+u*1.14,.565 if V else .508,.44,1.06+u*.075,.55,1.02)
  sentence(a,'Say it out loud.',[0,.125,.25,.37],u,'b',120,h*(.853 if V else .884),[I,I,I,G],space=.2)
  if u>.78:
   p=ease(u,.78,1.1)
   r=lerp(32,math.hypot(X,Y)*1.32,p)
   cx=lerp(X+240,X,p);cy=lerp(h*(.853 if V else .884)-33,Y,p)
   a.circle(cx,cy,r,G)
   b=shot(2433,3.5+(u-1)*1.42,.51,.46,1.13-(u-1)*.1,.46)
   m=np.zeros((ph,pw),np.uint8);cv.circle(m,rnd(cx*S,cy*S),round(r*S*.88),255,-1,cv.LINE_AA);cv.copyTo(b.im,m,a.im)
 elif t<27.75:
  u=t-26.75;a=shot(2433,3.5+u*1.42,.51,.46,1.13-u*.1,.46)
  if u<.1:a.circle(X,Y,lerp(1.02,1.25,out(u,0,.10))*math.hypot(X,Y),G,66*(1-u/.1))
  sentence(a,'One more bite.',[0,.14,.31],u,'s',149,h*.775,[I,I,I],space=.2)
 elif t<28.84:
  u=t-27.75;a=shot(40248,1.11+u*1.65,.503,.51,1.12-u*.085,.17,1.14)
  x=X;y=h*.67
  enter(a,'LAST',x,y-78,144,'a',I,u,0,.19)
  p=out(u,.18,.41)
  if p>0:
   a.rect(x-260,y+1,p*520,169,R)
   a.text('ONE.',x,y+87,174,'a',K,alpha=p)
  if u>.89:
   b=ease(u,.89,1.09);a.rect(x-260-(X-260)*b,(y+1)*(1-b),520+(w-520)*b,169+(h-169)*b,R)
 else:
  a=blank(R)
  enter(a,'Find your',X,Y-105,154,'b',K,t,28.84,.23)
  enter(a,'signature.',X,Y+90,205,'s',K,t,28.94,.27,width=w*.88)
 return a
def languages(t):
 y=h*.765
 if t<31:
  u=t-30;a=shot(10443,2.26+u,.512,.414,1.1+.05*u,.59)
  sentence(a,'Dream bigger.',[0,.31],u,'b',126,y,[I,G])
 elif t<32.25:
  u=t-31;a=shot(34469,6.08+u,(.38-.066*ease(u,.05,1.2)) if V else .424,.455,1.05+.08*u,.6)
  sentence(a,'बड़े सपने देखो।',[0,.28,.68],u,'hi',138,y,[G,I,I])
 elif t<33.5:
  u=t-32.25;a=shot(2957,1.25+u,.43,.46,1.06+.06*u,.57,1.06)
  sentence(a,'పెద్ద కలలు కనండి.',[0,.255,.61],u,'te',123,y,[G,I,I])
 elif t<34.75:
  u=t-33.5;a=shot(8745,7.58+u,.64,.428,1.065+.07*u,.61,1)
  sentence(a,'Sueña en grande.',[0,.49,.575],u,'b',120,y,[I,I,G])
 else:
  a=blank(I)
  enter(a,'Your voice.',X,Y-99,143,'b',K,t,34.75,.28,width=w*.89)
  enter(a,'In your language.',X,Y+89,162,'s','AD5C0D',t,34.89,.3,width=w*.91)
 return a
def finish(t):
 if t<37.75:
  u=t-36.76;a=shot(44028,4.21+u*1.2,.61,.5,1.11-u*.09,.37,1.08)
  x=X if V else 492;y=h*.69
  enter(a,'Make something',x,y-88,71,'b',I,u,-.04,.2,shadow=.78)
  enter(a,'unforgettable.',x,y+52,173,'a',G,u,.06,.34,width=865,shadow=.86)
 elif t<38.75:
  u=t-37.75;a=shot(34400,4.75+u*1.58,.674,.48,1.02+.04*u,.4)
  x=X if V else 482;y=h*.692 if V else 455
  enter(a,'Take up',x,y-80,122,'b',I if V else K,u,0,.2,shadow=.72 if V else 0)
  enter(a,'space.',x,y+86,214,'s',L if V else K,u,.13,.27,shadow=.72 if V else 0)
 else:
  u=t-38.75;a=shot(40359,.23+u*1.45,.56,.49,1.095-u*.055,.53,1.1)
  enter(a,'FEEL THE',X,h*.582,128,'a',I,u,0,.16,shadow=.64)
  enter(a,'RHYTHM.',X,h*.582+171,222,'a',R,u,.23,.25,width=w*.88,shadow=.87)
 return a
def end(t):
 if t<42:
  u=t-40;a=shot(34487,7.18+.74*u,.51,.397 if not V else .48,1.075+.04*u,.59,1.08)
  y=h*.664 if V else h*.752
  sentence(a,'Can you hear me',[0,.16,.34,.58],u,'b',94,y,[I]*4)
  enter(a,'now?',X,y+139,208,'s',G,u,.84,.3,shadow=.86)
  return a
 a=blank();u=t-42
 x,y,b=(X,489,680) if V else (488,516,597)
 p=out(u,.02,.47)
 r=out(u,.24,.64)
 top=logo[:291];bottom=logo[291:]
 a.art(top,x-28*(1-p),y-(logo.shape[0]-291)*b/3000,b,p)
 a.art(bottom,x+33*(1-r),y+291*b/3000,b,r)
 left=103 if V else 928;mid=937 if V else 435
 enter(a,'Be heard.',left,mid-64,141 if V else 127,'b',I,u,.11,.32,align=0)
 enter(a,'Even on mute.',left,mid+100,140 if V else 126,'s',G,u,.27,.36,align=0,width=866)
 if V:
  enter(a,'Try it free',X,1405,53,'b',I,u,.45,.32)
  enter(a,'lekhacaptions.com',X,1502,57,'reg',I,u,.53,.3)
 else:
  enter(a,'Try it free',left,753,44,'b',I,u,.44,.32,align=0)
  enter(a,'lekhacaptions.com',left+283,753,43,'reg',I,u,.52,.31,align=0)
  if u>.5:a.circle(left+238,753,6*out(u,.5,.77),A)
 return a
def frame(t):
 if t<4:a=first(t)
 elif t<10:a=reply(t)
 elif t<21.54 or 23<=t<23.63 or 36<=t<36.76:a=product(t,V,S,reply(10) if t<11.9 else None)
 elif t<23:a=statement(t)
 elif t<30:a=montage(t)
 elif t<36:a=languages(t)
 elif t<40:a=finish(t)
 else:a=end(t)
 return a.im
if __name__=='__main__':
 vertical=sys.argv[1]=='v'; setup(vertical,float(sys.argv[2]))
 if sys.argv[3]=='proof':
  frames=[];cols=5 if V else 3;ww,hh=(212,377) if V else (420,236)
  for t in sys.argv[4:]:
   im=cv.resize(frame(float(t)),(ww,hh),interpolation=cv.INTER_AREA);cv.putText(im,t,(5,18),0,.45,(255,255,255),1,cv.LINE_AA);frames.append(im)
  while len(frames)%cols:frames.append(np.zeros_like(im))
  cv.imwrite('proof'+sys.argv[1]+'.jpg',np.vstack([np.hstack(frames[i:i+cols]) for i in range(0,len(frames),cols)]),[1,93])
 else:
  start,stop=map(int,sys.argv[3:5]);name=sys.argv[5]
  cmd=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',str(pw)+'x'+str(ph),'-r','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-threads','6','-preset','ultrafast' if S>=2 else 'veryfast','-crf','14' if S>=2 else '16','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-g','60',name]
  proc=sp.Popen(cmd,stdin=sp.PIPE);now=time.time()
  for j in range(start,stop):
   proc.stdin.write(frame(j/30).data)
   if j%30==29:print(j+1,round(time.time()-now,2),flush=True)
  proc.stdin.close();assert proc.wait()==0





