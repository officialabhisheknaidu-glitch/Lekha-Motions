"""Generate local Premiere / Resolve interchange sequences alongside the masters."""
from pathlib import Path
import xml.etree.ElementTree as E
import os
def node(p,tag,val=None,**attr):
 el=E.SubElement(p,tag,**attr)
 if val is not None:el.text=str(val)
 return el
def rate(parent):
 r=node(parent,'rate');node(r,'timebase',30);node(r,'ntsc','FALSE')
def video(p,w,h):
 s=node(p,'samplecharacteristics');rate(s)
 for key,value in [('width',w),('height',h),('anamorphic','FALSE'),('pixelaspectratio','square'),('fielddominance','none')]:node(s,key,value)
def audio(p):
 s=node(p,'samplecharacteristics');node(s,'depth',16);node(s,'samplerate',48000)
def make(folder,mode,d):
 v=folder/f'Lekha-{d}s-{mode}.mp4'
 w,h=(3840,2160) if mode=='4K' else (1080,1920)
 n=d*30
 root=E.Element('xmeml',version='5');seq=node(root,'sequence',id='sequence-1')
 node(seq,'name',v.stem);node(seq,'duration',n);rate(seq)
 tc=node(seq,'timecode');rate(tc);node(tc,'frame',0);node(tc,'string','00:00:00:00');node(tc,'displayformat','NDF')
 media=node(seq,'media');vi=node(media,'video');video(node(vi,'format'),w,h);tr=node(vi,'track')
 def place(track,idx,path,lo,hi,tag,ident,atype='video',channel=1,first=True):
  c=node(track,'clipitem',id='clipitem-'+str(idx))
  node(c,'name',tag);node(c,'enabled','TRUE');node(c,'duration',n);rate(c)
  for prop,value in [('start',lo),('end',hi),('in',lo),('out',hi)]:node(c,prop,value)
  file=node(c,'file',id=ident)
  if first:
   node(file,'name',path.name);node(file,'pathurl',path.resolve().as_uri());rate(file);node(file,'duration',n)
   m=node(file,'media')
   if atype=='video':video(node(m,'video'),w,h)
   else:
    au=node(m,'audio');audio(au);node(au,'channelcount',2)
  src=node(c,'sourcetrack');node(src,'mediatype',atype);node(src,'trackindex',channel)
 cuts=[0,150,270,450,720,900,1050,1200,1350] if d==45 else [0,42,75,120,165,204,240,270,330,450]
 names=['Hook','Reveal','AI captions','Word control','Styles','Languages','Transformation','Finale'] if d==45 else ['Quiet','Loud','Reveal','AI captions','Drag','Size','Gradient','Styles','Finale']
 for i,(lo,hi) in enumerate(zip(cuts,cuts[1:])):
  place(tr,i+1,v,lo,hi,names[i],'file-1',first=i==0)
 au=node(media,'audio');node(au,'numOutputChannels',2);audio(node(au,'format'))
 for ch in [1,2]:
  at=node(au,'track');place(at,20+ch,folder/f'Mix-{d}.wav',0,n,'Stereo mix','file-2','audio',ch,ch==1)
  node(at,'outputchannelindex',ch)
 E.indent(root)
 output=v.with_suffix('.xml')
 output.write_bytes(b'<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xmeml>\n'+E.tostring(root,encoding='utf-8'))
 seq=E.parse(output)
 assert sum(int(item.findtext('end'))-int(item.findtext('start')) for item in seq.findall('./sequence/media/video/track/clipitem'))==n
 for path in [v,folder/f'Mix-{d}.wav']:assert path.is_file()
if __name__=='__main__':
 for m in ('4K','Portrait'):
  for d in (45,15):make(Path(__file__).resolve().parent/'Final',m,d)

