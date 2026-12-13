import { bundle } from '@remotion/bundler'
import { selectComposition, renderMedia, renderStill } from '@remotion/renderer'
import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const root = process.cwd()
mkdirSync('out', { recursive: true })
const browserExecutable = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.tsx'), publicDir: path.resolve('public'), outDir: path.resolve('build') })
const composition = await selectComposition({ serveUrl, id: 'EveryWord', browserExecutable })
if (process.argv.includes('--stills')) {
  const frames = [5, 28, 64, 102, 155, 205, 235, 300, 400, 465, 510, 580, 660, 745, 810, 900, 968, 1010, 1060, 1105, 1160, 1228]
  for (const frame of frames) {
    await renderStill({ composition, serveUrl, frame, output: path.resolve(`out/frame-${String(frame).padStart(4, '0')}.png`), browserExecutable, imageFormat: 'png' })
    console.log(`Checked frame ${frame} / ${(frame / 30).toFixed(2)}s`)
  }
} else {
  let last = -1
  const payoffOnly = process.argv.includes('--payoff')
  await renderMedia({ composition, serveUrl, codec: 'h264', crf: 17, pixelFormat: 'yuv420p', audioCodec: 'aac', audioBitrate: '256k', outputLocation: path.join(root, payoffOnly ? 'out/payoff-patch.mp4' : 'out/remotion-master-fullrange.mp4'), ...(payoffOnly ? { frameRange: [990, 1079] } : {}), browserExecutable, concurrency: 3, chromiumOptions: { gl: 'angle' }, onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p >= last + 5) { console.log(`Rendering ${p}%`); last = p } } })
  if (payoffOnly) process.exit(0)
  // The JPEG-based browser capture carries full-range BT.601 tags. Convert the
  // actual samples as well as the metadata for a standard video-range Rec.709 master.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'out/remotion-master-fullrange.mp4', '-vf', 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'copy', '-movflags', '+faststart', 'out/lekha-every-word-1080p.mp4'], { stdio: 'inherit' })
  console.log('Rendered out/lekha-every-word-1080p.mp4')
}
