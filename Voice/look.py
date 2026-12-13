import sys
sys.path.insert(0,'../even-on-mute/vendor')
import cv2 as cv,numpy as np,json
out=[]
for f in [34400,40359,4855,40248,2960,42323,34487,44028]:
 c=cv.VideoCapture('../even-on-mute/%s.mp4'%f)
 print(f,c.get(3),c.get(4),c.get(7)/c.get(5))
 row=[]
 for t in [.05,.35,.6,.84]:
  c.set(1,int(c.get(7)*t));im=cv.resize(c.read()[1],(290,163));row.append(im)
 out.append(np.hstack(row))
cv.imwrite('Review/cast.jpg',np.vstack(out))
for f in ['upload','L3']:
 print([e for e in json.load(open('Assets/'+f+'.json'))['log'] if e['kind']!='cursor'][:20])
