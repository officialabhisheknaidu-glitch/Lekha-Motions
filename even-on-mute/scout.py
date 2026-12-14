from pathlib import Path
import sys, re, requests, concurrent.futures as cf
def get(url,fn):
 p=Path(fn)
 if not p.exists():
  r=requests.get(url,timeout=40)
  if r.ok:p.write_bytes(r.content)
  else:print(fn,r.status_code);return ''
 return p.read_text(encoding='utf8',errors='ignore') if fn.endswith('.html') else True
def page(q):
 s=get('https://mixkit.co/free-stock-video/'+q+'/',q+'.html')
 return dict((num,link) for link,num in re.findall('href="(/free-stock-video/[^"/]+?-([0-9]+)/)"',s))
def find(n):
 url='https://mixkit.co'+links[n]
 s=get(url,n+'.html')
 print(n,'restricted' if re.search('restricted license|personal use only',s,re.I) else 'FREE' if re.search('Free License|Free for commercial',s,re.I) else '?',links[n],flush=True)
 get('https://assets.mixkit.co/videos/'+n+'/'+n+'-thumb-360-0.jpg',n+'.jpg')
def pool(f,args,w=5):
 with cf.ThreadPoolExecutor(w) as ex:return list(ex.map(f,args))
if __name__=='__main__':
 mode,*args=sys.argv[1:]
 links={}
 if mode=='search':
  for name,d in zip(args,pool(page,args)):
   print(name, ' '.join(n+' '+v[18:-len(n)-2].replace('-',' ') for n,v in d.items()))
 else:
  for p in Path('.').glob('*.html'):
   links.update((num,link) for link,num in re.findall('href="(/free-stock-video/[^"/]+?-([0-9]+)/)"',p.read_text(encoding='utf8',errors='ignore')))
  if mode=='find':pool(find,args)

