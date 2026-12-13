from visual import *
import json,pathlib
for g in sys.argv[1:]:
 file='Delivery/Even on Mute - '+g+'.mp4'
 d=json.loads(sp.check_output(['ffprobe','-v','error','-show_entries','stream=width,height,pix_fmt,nb_frames,duration,channels,sample_rate,r_frame_rate','-of','json',file]));print(d)
 aud=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-xerror','-i',file,'-map','0:a','-f','f32le','-']),np.float32).reshape(-1,2)
 for t,e in [(0,4),(4,40),(40,42),(42,45)]:
  data=aud[48000*t:48000*e];nz=np.flatnonzero(abs(data[:,0])>.00005);print(t,e,'peak',abs(data).max(),'first last', (t+nz[0]/48000,t+nz[-1]/48000) if len(nz)>0 else 'silent')
 vert=g=='Vertical';w,h=(162,288) if vert else (320,180)
 frames=[];times=[.33,1.3,2.28,3.57,4.85,6.6,8.32,9.32,10.35,11.4,13.1,15.97,17.3,18.89,19.87,20.8,22.46,23.5,24.41,25.45,26.34,27.4,28.6,29.6,30.8,32.03,33.26,34.52,35.58,36.7,37.62,38.43,39.67,41.68,42.53,44.96]
 cmd=['ffmpeg','-v','error','-xerror','-i',file,'-an','-vf',f'scale={w}:{h}:flags=fast_bilinear','-f','rawvideo','-pix_fmt','bgr24','-']
 proc=sp.Popen(cmd,stdout=sp.PIPE);index=0;ids=[round(t*30) for t in times]
 while True:
  buf=proc.stdout.read(w*h*3)
  if not buf:break
  if index in ids:frames.append(np.frombuffer(buf,np.uint8).reshape(h,w,3))
  index+=1
 assert proc.wait()==0 and index==1350, index
 assert len(frames)==36,len(frames)
 cols=6 if vert else 4
 cv.imwrite('checked-'+g+'.jpg',np.vstack([np.hstack(frames[i:i+cols]) for i in range(0,len(frames),cols)]),[1,94])
 print('Full decode passed',index)
