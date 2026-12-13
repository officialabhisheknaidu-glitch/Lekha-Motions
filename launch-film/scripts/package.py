"""Build the portable editable project, including media and verified outputs."""
from pathlib import Path
import hashlib
import json
import zipfile

root=Path(__file__).resolve().parents[1]
out=root/'out'
report=json.loads((out/'verification.json').read_text())
assert hashlib.sha256((out/report['file']).read_bytes()).hexdigest()==report['sha256'], 'Run verify.py against the current master first'
names=['package.json','package-lock.json','tsconfig.json','requirements.txt','.gitignore','README.md','CREATIVE.md','preview.html']
files=[root/n for n in names]
for directory in ['src','scripts','public']:
    files += [f for f in (root/directory).rglob('*') if f.is_file() and f.name!='score-raw.wav' and '__pycache__' not in str(f)]
files += [out/n for n in ['lekha-every-word-1080p.mp4','preview.mp4','poster.jpg','contact-sheet.jpg','verification.json','QA.md']]
dest=out/'lekha-launch-editable.zip'
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for file in files:
        z.write(file,'lekha-launch-film/'+file.relative_to(root).as_posix())
with zipfile.ZipFile(dest) as z:
    assert z.testzip() is None
    assert all('/node_modules/' not in name and '/build/' not in name for name in z.namelist())
    print(f'Portable editable project: {len(z.namelist())} files / {dest.stat().st_size:,} bytes')
