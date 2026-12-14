from gfx import *
import film as f
from pathlib import Path
Path('Review').mkdir(exist_ok=True);Path('Final').mkdir(exist_ok=True)
def render(mode,n):
 v=mode=='v'
 f.formatFilm(v,1 if v else 2)
 lo,hi=[(0,9),(9,15),(15,24),(24,30),(30,35),(35,40),(40,45)][n]
 w,h=f.D,f.H
 start=time.time()
 cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','veryfast','-crf','15','-threads','6','-g','60','-video_track_timescale','15360',f'Review/{mode}{n}.mp4']
 p=sp.Popen(cmd,stdin=sp.PIPE)
 try:
  for i in range(lo*30,hi*30):
   t=i/30
   a=f.hook(t) if t<4.77 else f.reveal(t) if t<9 else f.end(t-40) if t>=40 else f.frame(t)
   assert a.im.shape==(h,w,3)
   p.stdin.write(memoryview(a.im))
   if i%60==0:print(mode,n,t,round(time.time()-start,2),flush=True)
 finally:
  p.stdin.close()
  assert p.wait()==0
 print(mode,n,'done',round(time.time()-start,2),flush=True)
if __name__=='__main__':
 for n in sys.argv[1:] or '0123456':
  for mode in 'hv':render(mode,int(n))

