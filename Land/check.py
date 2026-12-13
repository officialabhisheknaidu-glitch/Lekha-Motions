from gfx import *
from pathlib import Path
import json,re,csv
def inspect(file):
 meta=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',file]))
 v,a=meta['streams'];n=int(v['nb_frames']);vert=v['width']<v['height'];dur=n//30
 assert (v['width'],v['height'])==((1080,1920) if vert else (3840,2160))
 assert v['color_space']=='bt709' and v['r_frame_rate']=='30/1' and int(a['sample_rate'])==48000 and a['channels']==2
 assert float(v['duration'])==float(a['duration'])==dur and n in (450,1350)
 w,h=(90,160) if vert else (160,90)
 data=sp.check_output(['ffmpeg','-xerror','-v','error','-i',str(file),'-an','-vf',f'scale={w}:{h}:flags=fast_bilinear','-pix_fmt','bgr24','-f','rawvideo','-'])
 frames=np.frombuffer(data,'uint8').reshape((n,h,w,3))
 lum=frames.mean(axis=(1,2,3));diff=np.mean(np.abs(np.diff(frames.astype('int16'),axis=0)),axis=(1,2,3))
 flashes=[i for i in range(1,n-1) if min(diff[i-1],diff[i])>35 and cv.absdiff(frames[i+1],frames[i-1]).mean()<10]
 assert lum[0]<1 and not flashes,(file,flashes,lum[0])
 # One thumbnail per frame, plus a smaller board with a frame from each second.
 for k in [1,30]:
  samples=frames if k==1 else frames[16::30]
  cols=(30 if vert else 18) if k==1 else (9 if vert else 5)
  pad=(-len(samples))%cols
  samples=np.pad(samples,((0,pad),(0,0),(0,0),(0,0)))
  sheet=samples.reshape(-1,cols,h,w,3).transpose(0,2,1,3,4).reshape(-1,cols*w,3)
  cv.imwrite('Review/'+file.stem+('-all.jpg' if k==1 else '.jpg'),sheet,[cv.IMWRITE_JPEG_QUALITY,91])
 with open('Review/'+file.stem+'.csv','w',newline='') as csvf:
  wr=csv.writer(csvf);wr.writerow(['frame','seconds','mean_rgb','frame_change']);wr.writerows(zip(range(n),np.arange(n)/30,lum,np.r_[0,diff]))
 stats=sp.run(['ffmpeg','-hide_banner','-nostats','-i',file,'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True).stderr.decode(errors='replace').split('Summary:')[-1]
 lufs,peak=[float(re.search(key+r'\s+(-?[0-9.]+)',stats)[1]) for key in ['I:','Peak:']]
 assert peak<0
 print(file.name,n,'LUFS',lufs,'dBTP',peak,'low frames',np.where(lum<3)[0].tolist(),'largest cuts',np.sort(np.argsort(diff)[-8:]+1),flush=True)
 return dict(name=file.name,width=v['width'],height=v['height'],frames=n,duration=dur,fps=30,LUFS=lufs,dBTP=peak,bytes=file.stat().st_size)
if __name__=='__main__':
 rows=[inspect(file) for file in sorted(Path('Final').glob('Lekha-*.mp4'))]
 assert len(rows)==4
 Path('Review/metrics.json').write_text(json.dumps(rows,indent=2))
