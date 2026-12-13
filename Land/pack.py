from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
from pathlib import Path
import hashlib
files=[Path(n) for n in 'README.md requirements.txt film.py gfx.py summit.py sound.py render.py deliver.py timelines.py inspectfilm.py check.py shoot.cjs'.split()]
files.extend(f for f in Path('Assets').iterdir() if f.name not in ['L3.mp4','upload.mp4','start.jpg'])
files.extend(Path('Final').glob('*.mp4'))
files.extend(Path('Final').glob('*.wav'))
files.extend(Path('Final').glob('*.xml'))
files.extend(f for f in Path('Review').glob('Lekha-*.jpg') if not f.stem.endswith('-all'))
files.append(Path('Review/metrics.json'))
def save(name,paths):
 with ZipFile(name,'w') as z:
  for f in sorted(paths):
   assert f.is_file()
   z.write(f,f.as_posix(),compress_type=ZIP_STORED if f.suffix in ('.jpg','.mp4','.mp3') else ZIP_DEFLATED)
 with ZipFile(name) as z:
  assert z.testzip() is None
  print(name,len(z.namelist()),Path(name).stat().st_size)
  for f in z.namelist():
   if f.endswith('.mp4'):print(f)
save('Lekha-Project.zip',files)
save('Lekha-Audio.zip',[p for p in files if p.suffix=='.wav'])

