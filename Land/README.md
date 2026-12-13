# Lekha Captions · Make every word land.

The four masters in Final are H.264 MP4s with a stereo AAC mix. Both running times have a 3840 × 2160 widescreen cut and a separately composed 1080 × 1920 portrait cut. All play at 30 fps. The titles and animation are rendered for each canvas. Close-ups of the app retain the limits of the source recordings.

## Edit

**Change the cut** by importing the corresponding Final XML sequence into an editor that accepts Final Cut Pro 7 XML. The sequence divides the finished picture into scenes and adds the uncompressed stereo mix. If you moved the project, run `python timelines.py` to update absolute file references, or relink the MP4 and WAV to the copies beside the XML. The XML was checked for valid structure and frame totals. Import into Premiere or Resolve has not been tested.

**Change the design** in film.py. The scene functions use seconds. The formatFilm function sets a 1920 × 1080 design space with a 2× final render or a 1080 × 1920 portrait space. The graphic elements, fonts, camera paths and animation curves are editable here. The editor screen captures are flattened. gfx.py handles the drawing and shapes Indic and Japanese text using HarfBuzz and FreeType.

**Change the animation** in summit.py. It builds the landscape, birds, sky and moving forest layers. Run `python summit.py 0 1 2 3 4 5` to regenerate all six animated clips. The original DreamAudio.mp4 is a reference for the captured editor session. The optional shoot.cjs file requires the local Lekha development checkout as a sibling folder named caption-studio-publish-main, its dependencies and Chrome. The complete set of captured images is included so reshooting is optional.

**Change the sound** in sound.py. The 120 BPM score, percussion, interface sounds, impacts and risers are synthesized from scratch. Each duration has Score, Foley and Voice stems at 48 kHz, starting at frame zero. Mute the master mix when using them. The master has separate nonlinear bus processing. Synthetic speech samples v4 and v9 come from the project's existing Microsoft neural voice tests. Their lines are “Dream bigger” and “Make something unforgettable.” They can be replaced independently of the music. Confirm rights to the sample voices for the intended placement before publishing.

## Render

Use Windows with Python 3.12, FFmpeg and FFprobe on PATH. The system fonts used are Georgia Bold, Nirmala UI Bold and Yu Gothic Bold. The other fonts and their notices are in Assets. From the project directory run

```powershell
python -m pip install -r requirements.txt
python sound.py
python render.py
python deliver.py
python timelines.py
python check.py
```

The included audio and clips allow offline rendering after dependencies are installed. For a fast picture check use `python inspectfilm.py 2.5 7.5 14.4 18.4 21.5 28 32.5 37.9 44`. This writes two contact sheets under Review. The full render is split into seven sections numbered 0 to 6. For example, `python render.py 2` rebuilds the word edit in both formats. Run deliver.py afterwards to rebuild both promos and mux all four cuts. Edit the promo frame ranges in deliver.py.

## Film map

| Seconds | Picture |
|---|---|
| 0–5 | Quiet type, bass impact and the voice line |
| 5–9 | Waveform, real timeline and original brand lockup |
| 9–15 | Upload, generation panel, transcript and the first spoken example |
| 15–24 | Word drag, size, Georgia, gradient and playback treatment |
| 24–30 | Recorded gallery and coordinated style variations |
| 30–35 | English, Hindi, Telugu, Tamil, Spanish and Japanese |
| 35–40 | Original scene, animated caption and guest export panel |
| 40–45 | LAND strikes at 41.5 seconds, followed by the held invitation and domain |

## Product footage and scope

All scenic footage was animated for this film. No downloaded stock video appears in the deliverables. The logo comes from the project's public/lekha-logo-dark.svg. The flow clip isolates the opening of the existing marketing/launch-video-v3 staged upload demo. The gallery clip isolates the template panel from the L3 recording. The edit and export shots were captured anew inside the local app using an original animated sample and a seeded transcript. The cursor was animated over actual UI states. No production processing, cloud export or paid action was performed.

The 100+ styles copy appears in the project's landing-next/app/page.js and src/components/landing/TemplateShowcase.jsx. The left gallery is one subset of the available styles. The grid, spoken playback, comparison and language reel are motion-design examples composed for this film. They are not presented as downloaded app exports. The export demonstration ends at the real guest panel. The public site could not be retrieved during production, so the visual reference was the local application and the repository's recordings.

Review/metrics.json records the encoded media measurements. The smaller review boards have one frame from each second. Running check.py also creates per-frame CSVs and full contact sheets.
