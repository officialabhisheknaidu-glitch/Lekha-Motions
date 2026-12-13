import sys,glob,json
sys.path.insert(0,'../even-on-mute/vendor')
import cv2 as cv,numpy as np
def sheet(p):
 c=cv.VideoCapture(p);fps=c.get(5);n=int(c.get(7));print(p,c.get(3),c.get(4),fps,n,flush=True)
 imgs=[]
 for i in range(n):
  if not c.grab():break
  if i in np.linspace(0,n-2,8).astype(int):
   im=c.retrieve()[1];im=cv.resize(im,(368,207),interpolation=cv.INTER_AREA);cv.putText(im,'%.2f'%(i/fps),(7,201),0,.45,(0,225,255),1,16);imgs.append(im)
 if len(imgs)==8:return np.vstack([np.hstack(imgs[:4]),np.hstack(imgs[4:])])
for j,l in enumerate([glob.glob('Assets/*.mp4')+['Assets/dev-sample.mov'],['../caption-studio-publish-main/marketing/launch-video-v3/takes/'+x+'.mp4' for x in ['style','export-bg','floating-v5']]+glob.glob('../caption-studio-publish-main/landing-next/public/landing/template-showcase*mp4')]):
 cv.imwrite('Review/s%d.jpg'%j,np.vstack([x for x in map(sheet,l) if x is not None]))
