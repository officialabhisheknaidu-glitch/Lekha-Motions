"""Inspect the encoded deliverable; make a full-film contact sheet and machine report."""
from pathlib import Path
import subprocess
import json
import hashlib
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'out'
MASTER=OUT/'lekha-every-word-1080p.mp4'

def run(args):
    return subprocess.run(args, capture_output=True, text=True, check=True)

probe=json.loads(run(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',str(MASTER)]).stdout)
video=next(s for s in probe['streams'] if s['codec_type']=='video')
audio=next(s for s in probe['streams'] if s['codec_type']=='audio')
assert (video['width'],video['height'])==(1920,1080)
assert video['r_frame_rate']=='30/1'
assert int(video['nb_read_frames'])==1230
assert abs(float(probe['format']['duration'])-41)<.05
assert video['pix_fmt']=='yuv420p'
assert audio['channels']==2

decode=run(['ffmpeg','-v','error','-i',str(MASTER),'-f','null','-'])
assert not decode.stderr.strip(), decode.stderr
audio_check=run(['ffmpeg','-hide_banner','-nostats','-i',str(MASTER),'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-'])
summary=audio_check.stderr.split('Summary:')[-1].split('[out#')[0].strip()
print(summary)
black=run(['ffmpeg','-hide_banner','-nostats','-i',str(MASTER),'-an','-vf','blackdetect=d=0.10:pix_th=0.02:pic_th=0.99','-f','null','-'])
black_events=[line for line in black.stderr.splitlines() if 'black_start:' in line]

frames_dir=OUT/'review-frames'
frames_dir.mkdir(exist_ok=True)
times=list(range(41))
sheet=Image.new('RGB',(1920,7*210),'#171418')
draw=ImageDraw.Draw(sheet)
font=ImageFont.truetype(str(ROOT/'public/fonts/JetBrainsMono-Bold.ttf'),13)
for i,t in enumerate(times):
    output=frames_dir/f'{t:02d}.jpg'
    run(['ffmpeg','-v','error','-y','-ss',str(t+.1),'-i',str(MASTER),'-frames:v','1','-vf','scale=320:180','-q:v','3',str(output)])
    x=(i%6)*320
    y=(i//6)*210
    sheet.paste(Image.open(output),(x,y+26))
    draw.text((x+8,y+5),f'{t:02d}s',font=font,fill='#e5aa60')
sheet.save(OUT/'contact-sheet.jpg',quality=94)
run(['ffmpeg','-v','error','-y','-ss','2.2','-i',str(MASTER),'-frames:v','1','-q:v','2',str(OUT/'poster.jpg')])

report={
    'file':MASTER.name,'duration':float(probe['format']['duration']),
    'width':video['width'],'height':video['height'],'fps':video['r_frame_rate'],
    'frames':int(video['nb_read_frames']),'video_codec':video['codec_name'],
    'pixel_format':video['pix_fmt'],'audio_codec':audio['codec_name'],
    'audio_channels':audio['channels'],'audio_sample_rate':audio['sample_rate'],
    'decode_errors':decode.stderr.strip(),'black_intervals':black_events,
    'loudness':summary,'bytes':MASTER.stat().st_size,
    'sha256':hashlib.sha256(MASTER.read_bytes()).hexdigest()
}
(OUT/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
