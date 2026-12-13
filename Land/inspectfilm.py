import film as F
from gfx import *
def proof(times,tag='test'):
 for vert in [False,True]:
  F.formatFilm(vert,.5)
  imgs=[]
  for t in times:
   if hasattr(F,'frame'):a=F.frame(t)
   else:a=F.hook(t) if t<4.77 else F.reveal(t) if t<9 else F.end(t-40)
   im=cv.resize(a.im,(216,384) if vert else (400,225),interpolation=cv.INTER_AREA)
   cv.putText(im,str(t),(4,19),0,.5,(0,128,255),1,16)
   imgs.append(im)
  cols=6 if vert else 4
  while len(imgs)%cols:imgs.append(np.zeros_like(im))
  cv.imwrite('Review/'+tag+str(int(vert))+'.jpg',np.vstack([np.hstack(imgs[i:i+cols]) for i in range(0,len(imgs),cols)]))
if __name__=='__main__':proof(list(map(float,sys.argv[1:])) or [1,2.3,4.4,5.21,5.95,6.6,7.6,8.69,40.85,41.46,41.6,44.2])

