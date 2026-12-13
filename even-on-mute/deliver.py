import subprocess as sp,sys, json,re,pathlib,hashlib
from pathlib import Path
D=Path('Delivery');D.mkdir(exist_ok=True)
def call(*args):sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*args],check=True)
def probe(file):return json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',file]))
def package(v):
 title='Lekha Captions - Even on Mute'
 path=D/('Even on Mute - '+('Vertical' if v=='v' else '4K')+'.mp4')
 parts=[v+'0.mp4',v+'1.mp4'];Path(v+'.txt').write_text(''.join("file '"+p+"'\n" for p in parts))
 nn=[int(probe(p)['streams'][0]['nb_frames']) for p in parts];assert nn==[300,1050],nn
 call('-f','concat','-safe','0','-i',v+'.txt','-i','mix.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-af','volume=1.6dB','-b:a','320k','-ar','48000','-movflags','+faststart','-metadata','title='+title,'-metadata','comment=Review cut with synthetic guide dialogue',path)
 streams=probe(path)['streams'];vi,au=streams
 assert int(vi['nb_frames'])==1350 and vi['r_frame_rate']=='30/1' and au['channels']==2 and vi['duration']==au['duration']=='45.000000'
 print(path,vi['width'],vi['height'],vi['r_frame_rate'],vi['duration'],vi['nb_frames'],au['sample_rate'],au['channels'],path.stat().st_size,flush=True)
def notes():
 call('-i','instrumental.wav','-af','volume=1.6dB','-c:a','pcm_s24le',D/'Even on Mute - Music and effects.wav')
 lines=['# Lekha Captions · Even on Mute','','## Review copies','',
 'Both MP4s run 45 seconds at 30 fps with stereo sound. The UHD master is 3840 × 2160. The 1080 × 1920 version uses its own framing, camera moves and type placement. The original live-action footage is HD. The graphics and branding are composited separately.',
 '',
 'These edits use stock performances and synthetic guide voices. The captions follow the guide readings. The people on screen did not record this dialogue, and their lip movements, gestures and eye lines differ from the script. The athletic sequence uses a battle-rope workout. The comedy beat is a podcast reaction. The mountain shot shows hikers, and the food shot shows the dish. Language assignments are illustrative. The final creator is looking at her phone camera.',
 '',
 'For a public campaign, replace the guide performances with released recordings of the lines below and check rights for the intended placements. The separate stereo WAV begins at frame zero. It includes the score, clicks and two-note ending, with the dialogue removed. Mute the MP4 audio when using this WAV.',
 '',
 '## Recording cues','','| Start | Picture and line |','| --- | --- |',
 '| 00:00.00 | Silent repeats of the opening creator, comedian and athlete |',
 '| 00:04.04 | Athlete · ONE MORE REP. |',
 '| 00:05.53 | Comedian · That was the plan. |',
 '| 00:07.03 | Opening creator · अब मेरी बारी है। |',
 '| 00:15.04 | Studio creator · Make something unforgettable. |',
 '| 00:30.04 | English · Dream bigger. |',
 '| 00:31.05 | Hindi · बड़े सपने देखो। |',
 '| 00:32.30 | Telugu · పెద్ద కలలు కనండి. |',
 '| 00:33.55 | Spanish · Sueña en grande. |',
 '| 00:40.00 | Opening creator smiles into lens · Can you hear me now? Silent. |',
 '| 00:42.00 | Logo and two notes |',
 '',
 '## Sources','',
 'The editor combines the supplied screenshots 2782 and 2838 with animated controls reconstructed from WordClickPopup.jsx. The logo comes from the application’s lekha-logo-dark.svg. The promotional videos were used for reference only. The score and sound effects were synthesized for this edit. The guide dialogue uses Microsoft neural speech via edge-tts.',
 '',
 'Each selected clip’s source page displayed the [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree) when retrieved. The links below identify the live-action sources.','']
 for n,role in [(34468,'Hook and Hindi reveal'),(52196,'Comic reaction'),(52317,'Battle ropes'),(44028,'Word edit and first playback'),(43161,'Mountain outlook'),(4855,'City walk'),(2960,'Microphone'),(2433,'Fettuccine'),(40248,'Push-up'),(10443,'English beat'),(34469,'Hindi beat'),(2957,'Telugu beat'),(8745,'Spanish beat'),(34400,'Fashion playback'),(40359,'Dance playback'),(34487,'Closing smile')]:
  html=Path(f'{n}.html').read_text(encoding='utf8')
  assert 'data-license="videoFree"' in html
  url=re.search(r'<link rel="canonical" href="([^"]+)"',html)[1]
  lines.append(f'- [{role} · {n}]({url})')
 (D/'Production notes.md').write_text('\n'.join(lines)+'\n',encoding='utf8')
for a in sys.argv[1:]:
 if a=='notes':notes()
 else:package(a)
