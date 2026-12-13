"""LAND — 120 bpm. Stereo music, effects and sample speech in separate buses."""
import sys,subprocess as sp,wave
sys.path.insert(0,'../even-on-mute/vendor')
from scipy.signal import butter,sosfilt
import numpy as np
from pathlib import Path
R=48000; tau=2*np.pi
out=Path('Final');out.mkdir(exist_ok=True)
def time(d):return np.arange(round(R*d))/R
def noise(t,lo,hi):
 return sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(0,1,len(t)))
def hz(m):return 440*2**((m-69)/12)
def put(at,y,pan=0,bus=0):
 i=round(at*R);ix=max(0,-i);i=max(0,i)
 a=tracks[bus][i:i+len(y)-ix]
 a+=y[ix:ix+len(a),None]*np.sqrt([1-pan,1+pan])
def env(t,d):return np.minimum(1,(t[-1]-t)/d)
def note(at,m,g=.07,pan=0,d=1.6):
 t=time(d);f=tau*hz(m)
 mod=1.07*np.sin(f*2.003*t)*np.exp(-18*t)
 a=np.sin(f*t+mod)+.26*np.sin(f*2.002*t)*np.exp(-t*2)+.17*np.sin(f*3.996*t)*np.exp(-t*8)
 a=a*g*(1-np.exp(-400*t))*np.exp(-t*4/d)*env(t,.13)
 put(at,a,pan)
 put(at+.011,a*.39,-pan)
def silk(at,notes,d,g):
 for i,m in enumerate(notes):
  t=time(d+.78);p=tau*hz(m)
  a=np.minimum(1,t/.58)*np.minimum(1,(t[-1]-t)/1.02)*(.98+.16*np.sin(t*4.5+i))
  for side in [-1,1]:
   x=p*t*(1+side*.0019)+.5*np.sin(t*2.2+i)
   y=np.sin(x)+.32*np.sin(2*x)+.17*np.sin(3*x+np.sin(2*t))+.095*np.sin(4*x)
   put(at-.16+i*.019,y*g*a,side*.74)
def low(at,m,d,g):
 t=time(d);p=tau*hz(m)*t
 a=(1-np.exp(-t*45))*env(t,.17)*np.exp(-.88*t/d)
 put(at,g*a*(np.sin(p)+.38*np.sin(2*p+.3)+.22*np.sin(3*p+.2)*np.exp(-4*t)))
def kick(at,vol):
 t=time(.49);p=tau*(48*t+1.68*(1-np.exp(-t*64)))
 put(at,vol*np.tanh(np.sin(p)*1.45)*np.exp(-t*10.6)*env(t,.08))
def air(at,d,g,pan=0):
 t=time(d);n=noise(t,210,4100)
 a=np.sin(np.pi*t/d)**2.4
 put(at-d*.70,g*n*a,pan,1)
 put(at-d*.63,g*noise(t,440,8760)*a*.59,-pan,1)
def hit(at,vol=1):
 t=time(2.2);p=tau*(39.0*t+2.53*(1-np.exp(-t*33)))
 y=np.tanh(1.4*np.sin(p)+.45*np.sin(2*p))*np.exp(-t*2.8)
 put(at,vol*(.52*y+.62*noise(t,80,2400)*np.exp(-18*t)+.27*noise(t,5100,16000)*np.exp(-100*t))*env(t,.26),0,1)
 for i in [-1,1]:put(at+.038,vol*.27*noise(t,130,950)*np.exp(-t*3.2),i*.9,1)
def tap(at,vol=1,p=0,k=1):
 t=time(.107)
 a=noise(t,830,12100)*.64+.38*np.sin(tau*(740*k*t+.25*(1-np.exp(-120*t))))+.23*np.sin(tau*1830*k*t)
 put(at,.21*vol*a*np.exp(-135*t),p,1)
 put(at+.048,.11*vol*noise(t,440,8900)*np.exp(-210*t),p,1)
def voice(at,num):
 data=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',f'Assets/v{num}.mp3','-ac','1','-ar','48000','-f','f32le','-']),np.float32)
 put(at-.195,.62*np.tanh(2.25*data),0,2)
def write(file,s):
 with wave.open(str(file),'wb') as w:
  w.setparams((2,2,R,0,'NONE','NONE'));w.writeframes((np.clip(s,-1,1)*32766).astype('<i2').tobytes())
chords=[(38,[50,57,60,65,69]),(34,[50,53,57,60,65]),(29,[48,53,57,64,67]),(36,[48,55,62,64,69]),(31,[50,53,58,62,69]),(33,[48,52,57,60,67])]
def compose(short):
 global tracks,rng
 rng=np.random.default_rng(5512)
 dur=15 if short else 45
 tracks=np.zeros((3,R*dur,2),np.float32)
 first=1.4 if short else 1.8;land=12.4 if short else 41.5
 hit(first)
 if not short:
  low(1.8,38,1.55,.18);air(3.34,1.15,.096,-.7)
  note(3.43,69,.127,.35,2);note(3.68,76,.047,-.42,2)
  air(5.14,1.14,.113,.45)
  seq=[0,1,2,3,0,1,2,3,4,1,0,2,3,4,1,3,0,1]
  base=5
  voice(13.53,4);voice(36.1,9)
  for i,at in enumerate([9.54,10.5,11.59,15.68,16.46,16.91,17.72,18.50,19.04,19.80,20.45,21.22,21.98,26.09,39.12]):
   tap(at,.95,(-1)**i*.28,1+.14*(i%4))
  for j in range(7):tap(12.53+j*.088,.42,-.24+.06*j,.56+.11*(j%4))
  for at in [6,8.9,11.7,13.43,14.97,16.26,17.12,18.43,19.76,21.21,22,24,26.32,29.98,34.98,36.05,38.45,40,41.48]:
   air(at,.76 if at!=40 else 1.4,.075 if at not in (22,26.32,40,41.48) else .15,rng.uniform(-.6,.6))
  for i,m in enumerate([74,77,81,84,81,79]):
   at=30+.8*i
   note(at,m,.067,(-1)**i*.52,1.27)
   tap(at,.41,.16,1.3);air(at,.25,.053)
  for i,at in enumerate([40.29,40.54,40.79]):
   note(at,[65,69,72][i],.098,.28*i-.28);tap(at,.7)
  for i in range(5):note(38+i*.25,[58,65,69,72,77][i],.06,.21*i-.42)
 else:
  seq=[0,1,2,3,1];base=2.5
  voice(4.04,4)
  for at in [5.68,6.47,7.02,7.78,8.31,9.1,11.2,11.45,11.7]:tap(at)
  for at in [2.48,3.95,5.48,6.78,8.25,9.03,11.05,12.4]:air(at,.6,.12)
 for i,ch in enumerate(seq):
  at=base+i*2;root,ns=chords[ch]
  light=not short and (at<9 or 29<=at<35)
  silk(at,ns,2,.019 if light else .023)
  low(at,root,1.85,.146)
  if not light:
   low(at+1.49,root+12,.38,.079)
   for j in [0,2,3.5] if i%2==1 else [0,1.5,3]:kick(at+j*.5,.225 if not j else .154)
   for j in [1,3]:
    tt=time(.29)
    put(at+j*.5,noise(tt,700,8200)*.10*np.exp(-18*tt)*env(tt,.14),.13*(-1)**j)
   for j in range(8):
    tt=time(.094);put(at+.25*j,noise(tt,7100,15500)*.047*np.exp(-55*tt)*env(tt,.02),.43*(-1)**j)
  if not (not short and 29<=at<35):
   for j,n in enumerate(([2,4,3,1,2,3,4,3] if i%2==0 else [2,4,3,1,3,4,2,1])):
    if light and j not in [0,3,6]:continue
    if i<4 and j in [1,4,7]:continue
    note(at+j*.25,ns[n]+(12 if j in (0,3,6) else 0),(.059 if j in [0,3,6] else .03),.46*np.cos(j*2.1),1.42)
  if not short and (21<=at<29 or at>=35):
   for j in [0,1,2,3]:
    note(at+.5*j,ns[j]+12,.049,.35*(-1)**j,1.65)
 hit(land,.83);low(land,29,2.78,.203)
 for j,m in enumerate([41,48,53,57,64,67,72,81]):note(land+j*.023,m,.087 if j<6 else .044,(-1)**j*.39,3.55)
 silk(land+.15,[53,57,60,67,69],1.96,.017)
 # Small room for the interface, stereo reflection field for the score.
 for bus in range(3):
  a=tracks[bus]
  for delay,amount in [(.166,.13),(.37,.1),(.49,.067),(.734,.05),(.923,.035)]:
   k=round(R*delay);a[k:]+=a[:-k,::-1].copy()*amount*[1,.49,.22][bus]
  a[-R:]*=np.linspace(1,0,R)[:,None]**1.2
 for at in ([4.04] if short else [13.53,36.10]):
  t=np.arange(R*dur)/R
  tracks[0]*=(1-.52*np.clip(np.minimum((t-at+.17)*6,(at+(2.05 if at>30 else 1.03)-t)*4),0,1))[:,None]
 for i,name in enumerate(['Score','Foley','Voice']):
  write(out/f'{name}-{dur}.wav',tracks[i]*.8)
 write(out/f'Mix-{dur}.wav',.922*np.tanh(tracks.sum(axis=0)*1.39))
for s in [True,False]:compose(s)

