from gfx import *
names=sys.argv[1:]
rows=[]
for i in range(0,len(names),2):
 a=[]
 for n in names[i:i+2]:
  img=cv.imread('Assets/'+n+'.jpg',cv.IMREAD_REDUCED_COLOR_4)
  if img is None:continue
  a.append(cv.resize(img,(740,416)))
 if a:rows.append(np.hstack((a+a)[:2]))
if rows:cv.imwrite('Review/stills.jpg',np.vstack(rows))

