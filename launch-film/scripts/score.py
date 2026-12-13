"""Original stereo score and UI foley. No samples, stock music, or external services.
Requires Python 3 + numpy; writes public/score-raw.wav, mastered by FFmpeg.
"""
from pathlib import Path
import json
import wave
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SR = 48000
DURATION = 41
rng = np.random.default_rng(2911)
mix = np.zeros((SR * DURATION, 2), dtype=np.float64)

def put(at, signal, gain=1, pan=0):
    start = round(at * SR)
    if start < 0:
        signal = signal[-start:]
        start = 0
    n = min(len(signal), len(mix) - start)
    if n <= 0:
        return
    angle = (pan + 1) * np.pi / 4
    mix[start:start+n, 0] += signal[:n] * gain * np.cos(angle)
    mix[start:start+n, 1] += signal[:n] * gain * np.sin(angle)

def tone(at, note, length=.6, gain=.1, pan=0, bell=False):
    t = np.arange(int(SR * length)) / SR
    hz = 440 * 2 ** ((note - 69) / 12)
    sig = np.sin(2*np.pi*hz*t)
    sig += .26*np.sin(2*np.pi*hz*(2.003 if bell else 2)*t) * np.exp(-t*5)
    sig += .10*np.sin(2*np.pi*hz*3.997*t) * np.exp(-t*9)
    env = np.minimum(1, t / .008) * np.exp(-t*(3.7 if bell else 6.8))
    env *= np.minimum(1, (length - t)/.06)
    dry = sig * env
    put(at, dry, gain, pan)
    # Short, asymmetric stereo room; the score stays intimate rather than cinematic wash.
    for delay, g in [(.137, .17), (.251, .10), (.419, .05)]:
        put(at+delay, dry, gain*g, -pan*.7)

def kick(at, gain=.18):
    t = np.arange(int(SR*.34))/SR
    phase = 2*np.pi*(47*t + 52*.025*(1-np.exp(-t/.025)))
    put(at, np.sin(phase)*np.exp(-t*15)*np.minimum(1,t/.002), gain)

def tick(at, gain=.025, pan=0, body=1300):
    t = np.arange(int(SR*.055))/SR
    noise = rng.normal(size=len(t))
    noise = np.concatenate(([0], np.diff(noise)))
    sig = (.24*noise + np.sin(2*np.pi*body*t))*np.exp(-t*110)
    put(at, sig, gain, pan)

def brush(at, gain=.028, pan=0):
    t = np.arange(int(SR*.18))/SR
    noise = rng.normal(size=len(t))
    bright = noise - np.convolve(noise, np.ones(16)/16, mode='same')
    put(at, bright*np.exp(-t*29)*np.minimum(1,t/.003), gain, pan)

def air(at, length=.45, gain=.035, pan=0):
    t = np.arange(int(SR*length))/SR
    n = rng.normal(size=len(t))
    n = np.convolve(n, np.ones(20)/20, mode='same')
    put(at, n*np.sin(np.pi*t/length)**2, gain, pan)

def chord(at, notes, length=2.3, gain=.025):
    t = np.arange(int(SR*length))/SR
    env = np.minimum(1,t/.15) * np.minimum(1,(length-t)/.8)
    for i, note in enumerate(notes):
        hz=440*2**((note-69)/12)
        sig=(np.sin(2*np.pi*hz*t)+.35*np.sin(2*np.pi*hz*1.002*t)) * env
        put(at, sig, gain, (i/(len(notes)-1)-.5)*1.2)

# Opening: each word is struck; 'land' has low weight and a wooden overtone.
for at, note in [(0.02,62),(.25,65),(.49,69)]:
    tick(at,.065,-.3)
    tone(at,note,.5,.075,-.2,True)
air(1.32,.4,.12)
kick(1.73,.35)
tone(1.73,38,1.3,.21)
tone(1.73,74,1.8,.07,.4,True)
chord(2.35,[50,57,62,65,69],1.5,.016)
air(3.57,.42,.13,.4)
tone(4.02,74,2,.12,.2,True)
chord(4.0,[50,57,65,69],2.8,.021)
tone(4.55,77,1.8,.075,-.4,True)
tone(5.14,81,1.8,.06,.4,True)

# 108 BPM. Gentle syncopation follows the real demonstrations, with room at scene changes.
beat=60/108
melody=[74,0,77,81,0,77,72,0,74,0,69,72,0,77,74,0]
for step in range(94):
    at=7+step*beat/2
    if at>=33:
        break
    boundary=min(abs(at-b) for b in [14.5,24,33])
    if boundary < .19:
        continue
    intensity=.86 if at<14.5 else 1.0 if at<24 else 1.12
    if step%4==0:
        kick(at,.14*intensity)
    if step%4==2:
        brush(at,.026*intensity,-.15)
        tick(at,.018,.2,700)
    if step%2==1:
        tick(at,.012*intensity,(-1 if step%4==1 else 1)*.55,3800)
    note=melody[step%16]
    if note:
        tone(at,note,.7,.043*intensity,(-.35 if step%3 else .4),True)
    if step%8 in [0,5]:
        tone(at, [38,41,46,43][(step//16)%4], .85,.12)
    if step%16==0:
        chord(at, [[50,57,65,69],[53,60,65,69],[46,53,62,65],[48,55,62,67]][(step//16)%4], 3.1,.012)

# Exact edit-gesture foley from the original recordings' pointer logs.
for take, start, source_start, duration in [('L1',7,.5,7.5),('L2',14.5,.1,9.5),('L3',24,1.2,9)]:
    data=json.loads((ROOT/'public/footage'/f'{take}.json').read_text())
    for event in data['log']:
        local=event['t']-source_start
        if event['kind'] in ('click','down','up') and 0<=local<duration:
            tick(start+local,.065, (event['x']/1813-.5)*.6, 1150 if event['kind']=='down' else 1650)

for at in [6.72,14.21,23.70,32.72,35.73]:
    air(at,.33,.105,.1)
for at in [7,14.5,24,33,36]:
    kick(at,.22)
    tone(at,62,.9,.07,-.2,True)
chord(33,[46,53,62,65,69],2.8,.025)
tone(33.2,81,1.8,.09,.4,True)
tone(34.0,77,1.8,.06,-.3,True)
chord(36,[38,50,57,62,65,69,74],4.7,.028)
for at,note in [(36.05,74),(36.38,77),(36.77,81),(37.08,86)]:
    tone(at,note,3.5,.08,.25 if note%2 else -.25,True)
tick(37.16,.06,0)

fade=np.minimum(1,np.arange(len(mix))/(SR*.008)) * np.minimum(1,(len(mix)-1-np.arange(len(mix)))/(SR*.65))
mix*=fade[:,None]
peak=np.max(np.abs(mix))
mix*=.83/max(peak,.83)
out=ROOT/'public/score-raw.wav'
with wave.open(str(out),'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mix,-1,1)*32767).astype('<i2').tobytes())
print(f'Original score: {DURATION}s stereo / peak {peak:.3f} / {out}')
