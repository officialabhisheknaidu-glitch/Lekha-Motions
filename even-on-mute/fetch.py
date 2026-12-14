from scout import *
def fetch(n):
 s=Path(n+'.html').read_text(encoding='utf8')
 if 'data-license="videoFree"' not in s:return
 url='https://assets.mixkit.co/videos/'+n+'/'+n+'-1080.mp4'
 for u in [url]+ re.findall(r'src="(https://assets.mixkit.co/[^"]+)"\s*[^>]*?playsinline',s)+['https://assets.mixkit.co/videos/'+n+'/'+n+'-720.mp4']:
  try:
   p=Path(n+'.mp4')
   if p.exists():return
   r=requests.get(u,timeout=70)
   print(n,u,r.status_code,len(r.content),flush=True)
   if r.ok and r.content[4:8]==b'ftyp':
    p.write_bytes(r.content);return
  except Exception as e:print(e)
pool(fetch,sys.argv[1:],4)
