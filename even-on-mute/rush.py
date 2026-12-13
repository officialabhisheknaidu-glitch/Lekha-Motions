import sys,glob
sys.path.insert(0,'vendor')
import cv2 as cv,numpy as np
cv.setNumThreads(2)
files=sorted(glob.glob('[0-9]*.mp4')) if len(sys.argv)==1 else [n+'.mp4' for n in sys.argv[1:]]
out=[]
for f in files:
 c=cv.VideoCapture(f)
 fps=c.get(5)
 if not fps:continue
 print(f,round(c.get(7)/fps,1),round(fps,2),int(c.get(3)),int(c.get(4)))
 frames=[]
 for t in [0,1,2,3,5,7,9,12]:
  if t>=c.get(7)/fps:t=c.get(7)/fps-0.3
  c.set(0,t*1000)
  ok,im=c.read()
  if not ok: im=np.zeros((90,160,3),np.uint8)
  h,w=im.shape[:2]; a=np.zeros((90,160,3),np.uint8); sm=cv.resize(im,(min(160,round(90*w/h)),min(90,round(160*h/w))))
  a[:sm.shape[0],:sm.shape[1]]=sm
  frames.append(a)
 c.release()
 row=np.hstack(frames)
 cv.putText(row,f[:-4],(3,86),0,.55,(0,255,255),2)
 out.append(row)
cv.imwrite('rush.jpg',np.vstack(out))
