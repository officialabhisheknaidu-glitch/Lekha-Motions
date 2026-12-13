import React from 'react'
import { AbsoluteFill, Audio, Easing, Freeze, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame } from 'remotion'
import { loadFont } from '@remotion/fonts'
import L1 from '../public/footage/L1.json'
import L2 from '../public/footage/L2.json'
import L3 from '../public/footage/L3.json'

export const FPS = 30
export const FRAMES = 1230
const C = { ink: '#0C0B0F', cream: '#FFFAF3', amber: '#C27A29', light: '#E5AA60', stone: '#8A8478' }
const F = { display: 'Bricolage', mono: 'JetBrains', serif: 'Fraunces' }
loadFont({ family: F.display, url: staticFile('fonts/BricolageGrotesque96pt-ExtraBold.ttf'), weight: '800' })
loadFont({ family: F.mono, url: staticFile('fonts/JetBrainsMono-Bold.ttf'), weight: '700' })
loadFont({ family: F.serif, url: staticFile('fonts/Fraunces144pt-SemiBoldItalic.ttf'), weight: '600', style: 'italic' })

const ease = Easing.bezier(0.22, 1, 0.36, 1)
const tween = (f: number, a: number, b: number, x = 0, y = 1) => interpolate(f, [a, b], [x, y], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease })
const arrive = (f: number, delay = 0) => spring({ fps: FPS, frame: f - delay, config: { damping: 19, stiffness: 155, mass: 0.9 } })

function Texture({ light = false }: { light?: boolean }) {
  return <AbsoluteFill style={{ pointerEvents: 'none', opacity: light ? 0.11 : 0.12, mixBlendMode: light ? 'multiply' : 'screen', backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.83' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.45' filter='url(%23n)'/%3E%3C/svg%3E")` }} />
}

function Corners({ color = C.stone }: { color?: string }) {
  return <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0, opacity: 0.5 }}>
    <path d="M64 100 V64 H100 M1820 64 H1856 V100 M64 980 V1016 H100 M1820 1016 H1856 V980" fill="none" stroke={color} strokeWidth="1.5" />
  </svg>
}

function Meta({ left, right, light = false }: { left: string; right: string; light?: boolean }) {
  return <div style={{ position: 'absolute', left: 100, right: 100, bottom: 49, display: 'flex', justifyContent: 'space-between', fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: light ? '#645447' : C.stone }}><span>{left}</span><span>{right}</span></div>
}

function Hook() {
  const f = useCurrentFrame()
  const words = ['Make', 'every', 'word']
  const landing = arrive(f, 48)
  const exit = tween(f, 102, 120)
  return <AbsoluteFill style={{ background: C.ink, color: C.cream, fontFamily: F.display, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 103, top: 83, fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.stone }}>FOR WORDS WORTH READING.</div>
    <div style={{ position: 'absolute', left: 100, top: 245, display: 'flex', gap: 35, transform: `translateY(${-exit * 75}px)`, opacity: 1 - exit }}>
      {words.map((w, i) => <div key={w} style={{ fontSize: 148, lineHeight: 1.12, letterSpacing: -7, opacity: tween(f, i * 7, i * 7 + 12), transform: `translateY(${(1 - arrive(f, i * 7)) * -160}px) rotate(${(1 - arrive(f, i * 7)) * (i - 1) * 7}deg)` }}>{w}</div>)}
    </div>
    <div style={{ position: 'absolute', left: 94, top: 435, fontSize: 265, letterSpacing: -12, lineHeight: 1.07, transform: `translateY(${(1 - landing) * -300}px) scaleY(${1 + Math.sin(f / 3) * (1 - landing) * 0.3})`, opacity: tween(f, 47, 50) * (1 - exit) }}>
      <span style={{ display: 'inline-block', background: C.amber, padding: '0px 36px 12px 24px', color: C.ink }}>land.</span>
    </div>
    <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0 }}>
      {Array.from({ length: 42 }, (_, i) => {
        const distance = Math.abs(i - 10)
        const bounce = Math.sin((f - 52 - distance * 0.45) * 0.55) * Math.exp(-Math.max(0, f - 52 - distance * 0.45) / 13) * 42
        return <line key={i} x1={100 + i * 42} x2={100 + i * 42} y1={800} y2={800 - (f > 52 ? Math.max(2, Math.abs(bounce)) : 3)} stroke={f > 52 ? C.amber : C.stone} strokeWidth="3" opacity={0.75 * (1 - exit)} />
      })}
      <line x1="100" x2={100 + tween(f, 27, 45) * 1720} y1="800" y2="800" stroke={C.amber} strokeWidth="2" opacity={1 - exit} />
      <rect x={100 + tween(f, 104, 120) * 1720} y="192" width="3" height="640" fill={C.amber} opacity={tween(f, 100, 104)} />
    </svg>
    <Corners /><Texture /><Meta left="A LITTLE EMPHASIS. A LOT OF PRESENCE." right="LEKHA / 01" />
  </AbsoluteFill>
}

function Reveal() {
  const f = useCurrentFrame()
  const p = arrive(f, 2)
  return <AbsoluteFill style={{ background: C.cream, color: C.ink, overflow: 'hidden', fontFamily: F.display }}>
    <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(#9c765517 1px, transparent 1px),linear-gradient(90deg,#9c765517 1px, transparent 1px)', backgroundSize: '80px 80px', opacity: 0.55 }} />
    <span style={{ position: 'absolute', left: 108, top: 90, fontFamily: F.mono, fontSize: 21, letterSpacing: 4 }}>MEET YOUR CAPTION STUDIO.</span>
    <Img src={staticFile('brand/lekha-wordmark-light.svg')} style={{ position: 'absolute', width: 1000, height: 350, objectFit: 'contain', left: 460, top: 265, opacity: tween(f, 0, 10), transform: `translateY(${(1 - p) * 90}px) rotate(${(1 - p) * -4}deg)` }} />
    <div style={{ position: 'absolute', top: 690, width: '100%', textAlign: 'center', fontSize: 55, letterSpacing: -1.5, opacity: tween(f, 25, 42) }}>Your voice. <span style={{ fontFamily: F.serif, color: C.amber }}>Made visible.</span></div>
    <Corners color={C.amber} /><Texture light /><Meta left="TIMED CAPTIONS. CREATIVE CONTROL." right="LEKHA / 02" light />
    <div style={{ position: 'absolute', left: tween(f, 75, 90, -200, 1920), width: 180, top: 0, bottom: 0, background: C.amber, transform: 'skewX(-9deg)' }} />
  </AbsoluteFill>
}

type CursorEvent = { t: number; kind: string; x: number; y: number; visible?: number }
type Log = { log: CursorEvent[] }
function Cursor({ take, time }: { take: Log; time: number }) {
  const points = take.log.filter(e => e.kind === 'cursor')
  const next = points.findIndex(e => e.t > time)
  const a = points[Math.max(0, next === -1 ? points.length - 1 : next - 1)]
  const b = points[next === -1 ? points.length - 1 : next]
  const k = Math.min(1, Math.max(0, (time - a.t) / Math.max(0.001, b.t - a.t)))
  const x = a.x + (b.x - a.x) * k
  const y = a.y + (b.y - a.y) * k
  const click = take.log.filter(e => ['click', 'down', 'up'].includes(e.kind)).find(e => time >= e.t && time - e.t < 0.55)
  const phase = click ? (time - click.t) / 0.55 : 0
  if (!a.visible) return null
  return <>
    {click && <div style={{ position: 'absolute', left: click.x, top: click.y, width: 16 + phase * 65, height: 16 + phase * 65, borderRadius: '50%', transform: 'translate(-50%,-50%)', border: `2px solid ${C.light}`, opacity: 1 - phase }} />}
    <svg width="31" height="38" viewBox="0 0 31 38" style={{ position: 'absolute', left: x, top: y, filter: 'drop-shadow(0 2px 3px #0009)' }}><path d="M2 2 L3 29 L10 23 L16 35 L22 32 L16 21 L26 20 Z" fill={C.cream} stroke={C.ink} strokeWidth="2" /></svg>
  </>
}

// The recorded viewport is 1813×1020 CSS pixels (2720×1530 media pixels).
// Camera movements transform this entire viewport and its logged cursor together.
function Take({ id, start, scale, focusX, focusY }: { id: 'L1' | 'L2' | 'L3'; start: number; scale: number; focusX: number; focusY: number }) {
  const f = useCurrentFrame()
  const logs = { L1, L2, L3 }
  const base = 1560 / 1813
  const s = base * scale
  const x = 780 - focusX * s
  const y = 439 - focusY * s
  return <div style={{ position: 'absolute', left: 180, top: 151, width: 1560, height: 878, overflow: 'hidden', borderRadius: 18, border: '1px solid #4b3c2c', boxShadow: '0 30px 80px #0009', background: '#09090a' }}>
    <div style={{ position: 'absolute', width: 1813, height: 1020, transform: `translate(${x}px,${y}px) scale(${s})`, transformOrigin: '0 0' }}>
      <OffthreadVideo muted src={staticFile(`footage/${id}.mp4`)} trimBefore={Math.round(start * FPS)} style={{ position: 'absolute', width: 1813, height: 1020 }} />
      <Cursor take={logs[id]} time={f / FPS + start} />
    </div>
  </div>
}

function Demo({ which }: { which: 'edit' | 'word' | 'templates' }) {
  const f = useCurrentFrame()
  const config = {
    edit: { id: 'L1' as const, start: 0.5, count: '01', title: 'Get the words right.', label: 'EDIT THE TRANSCRIPT', frames: 225 },
    word: { id: 'L2' as const, start: 0.1, count: '02', title: 'Give one word weight.', label: 'MOVE · SIZE · COLOUR', frames: 285 },
    templates: { id: 'L3' as const, start: 1.2, count: '03', title: 'Find your signature.', label: 'ANIMATED CAPTION TEMPLATES', frames: 270 }
  }[which]
  // Smooth, motivated reframes follow the actual clicks; no invented UI elements.
  let scale = 1
  let focusX = 906.5
  let focusY = 510
  if (which === 'edit') {
    const z = tween(f, 17, 46) * (1 - tween(f, 175, 218))
    scale = 1 + z * 0.63
    focusX = 906.5 - z * 310
    focusY = 510 + z * 20
  } else if (which === 'word') {
    const z = tween(f, 7, 40)
    scale = 1 + z * 0.30
    focusX = 906.5 + z * 150
    focusY = 510 - z * 35
  } else {
    const z = tween(f, 10, 38) * (1 - tween(f, 173, 210))
    scale = 1 + z * 0.45
    focusX = 906.5 - z * 206
    focusY = 510
  }
  return <AbsoluteFill style={{ background: C.ink, color: C.cream, fontFamily: F.display, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', top: -200, right: -250, width: 900, height: 900, borderRadius: '50%', background: 'radial-gradient(circle,#c27a2918,transparent 68%)' }} />
    <div style={{ position: 'absolute', top: 49, left: 181, display: 'flex', alignItems: 'baseline', gap: 27, transform: `translateY(${tween(f, 0, 17, 22, 0)}px)`, opacity: tween(f, 0, 11) }}>
      <span style={{ fontFamily: F.serif, fontSize: 53, fontStyle: 'italic', color: C.light }}>{config.count}</span>
      <span style={{ fontSize: 61, letterSpacing: -2 }}>{config.title}</span>
    </div>
    <div style={{ position: 'absolute', top: 77, right: 181, fontFamily: F.mono, fontSize: 17, letterSpacing: 1.5, color: C.stone }}>{config.label}</div>
    <Take id={config.id} start={config.start} scale={scale} focusX={focusX} focusY={focusY} />
    <div style={{ position: 'absolute', left: 180, top: 1049, width: 1560, height: 2, background: '#ffffff15' }}><div style={{ width: `${Math.min(100, f / config.frames * 100)}%`, height: '100%', background: C.amber }} /></div>
    <Texture />
    {/* The outgoing amber playhead becomes the next chapter's left edge. */}
    <div style={{ position: 'absolute', top: 0, bottom: 0, width: 5, left: tween(f, config.frames - 10, config.frames, -8, 1925), background: C.amber }} />
  </AbsoluteFill>
}

function Payoff() {
  const f = useCurrentFrame()
  const p = arrive(f, 2)
  return <AbsoluteFill style={{ background: C.cream, color: C.ink, fontFamily: F.display, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 125, top: 139, fontFamily: F.mono, letterSpacing: 3, fontSize: 21, color: '#755b44' }}>FROM TRANSCRIPT TO SIGNATURE.</div>
    <div style={{ position: 'absolute', left: 119, top: 313, fontSize: 128, lineHeight: 1.03, letterSpacing: -5, transform: `translateY(${(1 - p) * 90}px)`, opacity: tween(f, 0, 12) }}>Your words.<br /><span style={{ fontFamily: F.serif, fontStyle: 'italic', color: C.amber, fontWeight: 600, letterSpacing: -6 }}>With presence.</span></div>
    <div style={{ position: 'absolute', left: 132, top: 704, fontFamily: F.mono, fontSize: 25, letterSpacing: 1, color: '#755b44', opacity: tween(f, 20, 38) }}>READY FOR YOUR NEXT REEL.</div>
    {/* Exact crop of the actual app preview, not a simulated product result. */}
    <div style={{ position: 'absolute', left: 1260, top: 101, width: 451, height: 806, overflow: 'hidden', borderRadius: 16, boxShadow: '0 30px 65px #44220836', transform: `translateY(${(1 - p) * 90}px) rotate(${2 * (1 - p)}deg)` }}>
      <Freeze frame={0}><OffthreadVideo src={staticFile('footage/L2.mp4')} trimBefore={255} muted style={{ position: 'absolute', width: 2018, height: 1135, maxWidth: 'none', left: -816, top: -143 }} /></Freeze>
    </div>
    <Corners color={C.amber} /><Texture light /><Meta left="YOUR VOICE. YOUR CREATIVE CONTROL." right="LEKHA / 06" light />
  </AbsoluteFill>
}

function End() {
  const f = useCurrentFrame()
  const p = arrive(f, 0)
  return <AbsoluteFill style={{ background: C.ink, color: C.cream, fontFamily: F.display }}>
    <div style={{ position: 'absolute', left: 128, top: 114, fontFamily: F.mono, color: C.stone, fontSize: 21, letterSpacing: 3 }}>MAKE EVERY WORD LAND.</div>
    <Img src={staticFile('brand/lekha-wordmark-dark.svg')} style={{ position: 'absolute', width: 880, height: 290, left: 520, top: 256, objectFit: 'contain', opacity: tween(f, 0, 15), transform: `translateY(${(1 - p) * 55}px)` }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 620, textAlign: 'center', fontSize: 66, letterSpacing: -2, opacity: tween(f, 14, 30) }}>Put your words to work.</div>
    <div style={{ position: 'absolute', top: 755, left: 636, width: 648, height: 88, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, borderRadius: 5, background: C.amber, color: C.ink, fontFamily: F.mono, fontSize: 29, letterSpacing: -0.8, opacity: tween(f, 29, 44), transform: `translateY(${tween(f, 29, 48, 18, 0)}px)` }}><span>lekhacaptions.com</span><span style={{ fontSize: 39 }}>↗</span></div>
    <Corners /><Texture /><Meta left="LEKHA CAPTIONS" right="YOUR NEXT VIDEO STARTS HERE." />
  </AbsoluteFill>
}

export function LaunchFilm() {
  return <AbsoluteFill style={{ background: C.ink }}>
    <Audio src={staticFile('score.wav')} />
    <Sequence from={0} durationInFrames={120} name="01 · Make every word land"><Hook /></Sequence>
    <Sequence from={120} durationInFrames={90} name="02 · Meet Lekha"><Reveal /></Sequence>
    <Sequence from={210} durationInFrames={225} name="03 · Edit the actual transcript"><Demo which="edit" /></Sequence>
    <Sequence from={435} durationInFrames={285} name="04 · Real word styling"><Demo which="word" /></Sequence>
    <Sequence from={720} durationInFrames={270} name="05 · Real animated templates"><Demo which="templates" /></Sequence>
    <Sequence from={990} durationInFrames={90} name="06 · The finished look"><Payoff /></Sequence>
    <Sequence from={1080} durationInFrames={150} name="07 · Put your words to work"><End /></Sequence>
  </AbsoluteFill>
}
