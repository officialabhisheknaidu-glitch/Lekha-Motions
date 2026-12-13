from pathlib import Path
from gfx import *
import film as f
import json
def run(*args):
 sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
# Start frame, length. Render from the composition for the short cut.
promo=[(0,42),(54,33),(204,45),(405,45),(465,39),(525,36),(628,30),(812,60),(1203,120)]
def spot(mode):
 f.formatFilm(mode=='v',1 if mode=='v' else 2)
 path=f'Review/{mode}15.mp4'
 cmd=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{f.D}x{f.H}','-r','30','-i','-','-vf','scale=out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-threads','6','-crf','15','-g','60','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',path]
 p=sp.Popen(cmd,stdin=sp.PIPE)
 try:
  for start,count in promo:
   for frame in range(start,start+count):p.stdin.write(memoryview(f.frame(frame/30).im))
 finally:
  p.stdin.close()
  assert p.wait()==0
def package(mode,dur):
 orientation='Portrait' if mode=='v' else '4K'
 label=f'Lekha-{dur}s-{orientation}'
 dest='Final/'+label+'.mp4'
 if dur==45:
  path=Path(f'Review/{mode}.txt')
  path.write_text(''.join(f"file '{mode}{i}.mp4'\n" for i in range(7)))
  src=['-f','concat','-safe','0','-i',path]
 else:src=['-i',f'Review/{mode}15.mp4']
 run(*src,'-i',f'Final/Mix-{dur}.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart','-metadata','title=Lekha Captions | Make every word land.','-metadata','comment=Original animated demo with synthetic sample dialogue',dest)
 vi,au=json.loads(sp.check_output(['ffprobe','-loglevel','error','-show_streams','-of','json',dest]))['streams']
 assert vi['nb_frames']==str(30*dur) and float(vi['duration'])==float(au['duration'])==dur and vi['r_frame_rate']=='30/1'
 print(dest,vi['width'],vi['height'],vi['nb_frames'],au['sample_rate'],flush=True)
if __name__=='__main__':
 for mode in 'hv':
  if '--mux-only' not in sys.argv:spot(mode)
  for d in [45,15]:package(mode,d)

