# Make every word land.

A 41-second, 1920×1080, 30 fps launch film for **Lekha Captions**. Original Remotion animation and procedural stereo music. All product shots are real recordings already present in the app project. No stock footage, invented interfaces, testimonials, or simulated export success.

## Watch

- `out/lekha-every-word-1080p.mp4` — H.264, 1080p, 30 fps, AAC stereo.
- `out/preview.mp4` — lightweight 720p preview of the entire film.
- `preview.html` — local video player with chapter buttons.
- `out/contact-sheet.jpg` — representative frames from the final encoded video.

## Edit and render

Node 22.13+ is recommended. Install the pinned dependencies with `npm install`, then `npm start` to open Remotion Studio. The composition is **EveryWord**. Edit copy, colours, camera moves, layout and timing in `src/LaunchFilm.tsx`. `npm run typecheck` checks the source. `npm run stills` creates keyframes; `npm run render` exports the master.

The render script defaults to Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`. Set `CHROME_PATH` to a Chromium executable on another machine. Assets and fonts are local; no online assets or services are required to render.

The included `public/score.wav` is the finished soundtrack. To change it, install `requirements.txt`, run `python scripts/score.py`, then master with:

```sh
ffmpeg -y -i public/score-raw.wav -af loudnorm=I=-16:TP=-1.5:LRA=9 -ar 48000 -c:a pcm_s16le public/score.wav
```

FFmpeg and FFprobe must be on PATH for audio regeneration and `python scripts/verify.py`. See `CREATIVE.md` for intent, verified feature claims, original recordings and limitations.

Local dependencies were copied from the existing project for this delivery. They are excluded from the portable source ZIP. After unpacking the ZIP on another machine, run `npm ci` using the included lockfile.
