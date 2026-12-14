from PIL import Image,ImageDraw, ImageOps
import glob,math
files=sorted(glob.glob('[0-9]*.jpg'))
out=Image.new('RGB',(1050,140*math.ceil(len(files)/5)))
d=ImageDraw.Draw(out)
for i,f in enumerate(files):
 x=(i%5)*210;y=(i//5)*140
 im=Image.open(f);im.thumbnail((208,118))
 out.paste(im,(x,y));d.text((x,y+118),f+' '+('FREE' if 'data-license="videoFree"' in open(f[:-3]+'html',encoding='utf-8').read() else '--'),fill='white')
out.save('sheet.jpg',quality=88)
