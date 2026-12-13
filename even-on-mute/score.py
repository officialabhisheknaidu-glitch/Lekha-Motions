import sys
sys.path.insert(0,'vendor')
import numpy as np, subprocess as sp
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
R=48000
rng=np.random.default_rng(842)
pi=2*np.pi
def time(d):return np.arange(round(d*R))/R
T=time(45)
music=np.zeros((len(T),2))
vox=music.copy(); fx=music.copy()
def put(st,x,v=1,p=0,track=music):
 i=round(st*R); y=track[i:i+len(x)]
 y+=x[:len(y),None]*v*np.sqrt([1-p,1+p])
def noise(t,limits):
 return sosfilt(butter(2,limits,btype='bandpass',fs=R,output='sos'),rng.normal(size=len(t)))
def hz(n):return 440*2**((n-69)/12)
def env(t,a,r):return np.minimum(t/a,1)*np.minimum((len(t)/R-t)/r,1)
def key(st,n,v,d=1.6,pan=0,bell=False,track=music):
 t=time(d);f=hz(n);q=pi*f*t
 x=np.sin(q+(.9 if bell else .53)*np.sin(q*2.004)*np.exp(-9*t))+.23*np.sin(q*1.003)+.15*np.sin(q*2.006)*np.exp(-4*t)
 if bell:x+=.2*np.sin(q*3.981)*np.exp(-4*t)+.08*np.sin(q*6.02)*np.exp(-6*t)
 x*=env(t,.004,.19)*np.exp(-t*(2.5 if not bell else 1.9))
 put(st,x,v,pan,track)
 for i in range(1,4):put(st+i*.1875,x,v*.24**i,-pan if i%2 else pan,track)
def pad(st,ch,vol,d):
 t=time(d)
 for i,n in enumerate(ch):
  f=hz(n)
  for side in [-1,1]:
   q=pi*f*(1+.0018*side)*t+.07*np.sin(t*8+i)
   x=np.sin(q)+.17*np.sin(2*q)+.08*np.sin(3*q)
   put(st,x*env(t,.32,.55),vol,side*.82)
def bass(st,n,d,v):
 t=time(d); q=pi*hz(n)*t+.31*(1-np.exp(-t*70))
 x=np.tanh(1.3*np.sin(q)+.32*np.sin(2*q)+.1*np.sin(3*q))
 put(st,x*v*env(t,.012,.11)*np.exp(-t*1.4))
def kick(st,v):
 t=time(.42); x=np.sin(pi*(49*t+2.75*(1-np.exp(-t*43))))*np.exp(-10*t)
 put(st,(x+.25*noise(t,[750,4100])*np.exp(-300*t))*env(t,.001,.04),v)
def tap(st,v,p=0,bright=1,track=music):
 t=time(.14); x=noise(t,[800,8400])*np.exp(-95*t)+sum(np.sin(pi*f*bright*t)*a*np.exp(-b*t) for f,a,b in [(721,.78,90),(1217,.35,85),(2573,.29,150)])
 put(st,x*env(t,.00055,.015),v,p,track)
def clap(st,v):
 for j,p in enumerate([-.42,.4,0]):
  t=time(.28)
  x=(noise(t,[930,7800])+.45*noise(t,[350,1400]))*np.exp(-t*(64 if j<2 else 22))
  put(st+j*.009,x*env(t,.001,.07),v,p)
def hat(st,v,p):
 t=time(.12)
 put(st,noise(t,[6100,15400])*env(t,.006,.015)*np.exp(-t*rng.uniform(31,66)),v,p)
chords=[(38,[53,57,60,64]),(34,[53,57,60,62]),(41,[53,57,60,67]),(36,[52,55,62,65]),(34,[50,57,60,65]),(38,[53,57,60,64]),(33,[52,55,60,64]),(36,[52,55,62,67])]
for j in range(18):
 st=4+2*j
 n,c=chords[[0,1,2,3,4,5,6,7,4,3,0,1,2,3,4,5,1,3][j]]
 v=.64 if j<2 or 13<=j<=15 else .83 if j<5 or 5<=j<=8 else 1.05
 pad(st,c,.010*v,2.65)
 for k,m in enumerate(c):key(st+.018*k,m,.038*v,1.8,(-.6+.36*k))
 if j in (2,3,4,9,10,11,12,16,17):
  for k,idx in enumerate([2,1,3,2,0] if j%2==0 else [2,3,1,0,2]):
   key(st+[0,.375,.76,1.25,1.625][k],c[idx]+12,.049*v*(1-k*.09),.91,(-1)**k*.36,True)
 for b in ([0,.78,1.5] if j%2==0 else [0,.875,1.25,1.75]):
  if j in (3,13,15) and b>.9:continue
  bass(st+b,n+ (12 if b>1.4 else 0),.64 if b==0 else .28,.118*v)
  if j not in (3,14) or b==0:kick(st+b+(.04 if j==0 and b==0 else 0),.28*v)
 if j not in (3,13,14,15):
  for b in [.5,1.5]:clap(st+b,.094*v)
  for k in range(8):
   if k%2 or j>=9:hat(st+.25*k+rng.uniform(.001,.013),(.062 if k%2 else .025)*v,(-1)**k*.43)
  for b in [.381,1.129,1.87]:tap(st+b,.052*v,-.46 if b<1 else .48,.43)
 if j in [9,10,11,12,16,17]:
  for k in range(8):key(st+.25*k,c[[0,2,1,3,2,1,0,2][k]],.031,.42,.56*(-1)**k)
for t in [9.98,14.97,22.98,29.97,36.76,39.97]:
 a=time(.62)
 put(t-.62,noise(a,[550,5600])*np.sin(np.pi*a/.62)**2*a,.046,-.28)
for i,t in enumerate([4.045,4.27,4.55,6.04,7.24,10.24,16.33,17.05,17.81,18.29,18.62,19.15,19.65,20.17,20.48,23.42,36.69]):
 tap(t,.098 if t<9 else .124,.22 if 16<t<22 else -.14,1.0+.18*(i%3),fx)
for t in [17.2,19.6]:
 for j in range(5):tap(t+j*.046,.029,.22,.74+j*.077,fx)
for i,t in enumerate([36.76,37.75,38.75,39.5]):
 key(t,[69,72,76,79][i],.104,1.5,.3*(-1)**i,True)
for t,n,p in [(42.12,69,-.23),(42.57,76,.23)]:
 key(t,n,.15,2.39,p,True,fx);key(t+.012,n-12,.082,2.2,-p,False,fx);tap(t,.058,p,.66,fx)
duck=np.ones_like(T)
for i,st in [(0,4.04),(1,5.53),(2,7.03),(3,15.04),(4,30.04),(5,31.05),(6,32.3),(7,33.55)]:
 x=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',f'v{i}.mp3','-ac','1','-ar','48000','-f','f32le','-']),np.float32)
 x=sosfilt(butter(2,82,btype='highpass',fs=R,output='sos'),x)
 z=np.where(abs(x)>.009)[0]; x=x[z[0]-3000:z[-1]+4500]
 if i==0:x=np.tanh(2.55*x)*.73
 x=x*.105/np.mean(x*x)**.5
 x=np.tanh(x*1.28)*.85
 a=st-.060
 put(a,x,1,0,vox)
 for k in range(5):put(a+.028+k*.026,x,.063*.7**k,.56*(-1)**k,vox)
 duck=np.minimum(duck,1-.39*np.clip(np.minimum((T-a+.1)/.12,(a+len(x)/R+.2-T)/.2),0,1))
music*=duck[:,None]
for tr in [music,vox]:tr*=np.clip((40-T[:,None])/.081,0,1)
for tr in [music,fx,vox]:
 tr[:round(4.028*R)]=0;tr[round(4.028*R):round(4.04*R)]*=np.linspace(0,1,576)[:,None];tr[39*R:40*R]*=np.clip((39.955-T[39*R:40*R,None])/.065,0,1);tr[T>=44.8]*=np.clip((45-T[T>=44.8])/.2,0,1)[:,None]
for name,tr in [('mix',music+fx+vox),('instrumental',music+fx),('voices',vox)]:
 y=np.tanh(tr*1.59)*.886
 write(name+'.wav',R,(y*32767).astype(np.int16))

