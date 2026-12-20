# Arcade Gambit soundtrack

The active soundtrack uses quiet acoustic-style arrangements. Felt piano, nylon guitar, upright bass, cello, flute, vibraphone and soft brushes trade short phrases with room for rests. The eight menu pieces run at 70–88 BPM. Four short pieces play once after a win or loss.

| Area | Track |
| --- | --- |
| Home | Open Window, Late Morning |
| Standard boss ladder | Cedar Room |
| Freestyle boss ladder | Changing Light |
| Online lobby | A Table by the Window |
| Chess Lessons | Pencil Marks |
| Learn openings | First Light |
| Gambit Academy | Under the Linden |

Music pauses as soon as an online match or boss battle opens. It also pauses during interactive lessons and analysis. A fresh win or loss plays a result piece once, then the menu track resumes. The music volume and mute controls also cover result pieces.

Run `python scripts/compose-acoustic.py` with NumPy and FFmpeg, or install `imageio-ffmpeg` to supply the encoder. Fixed seeds reproduce the synthesized instruments and original arrangements. The script writes stereo MP3s and measured levels to `acoustic-manifest.json`.

Earlier soundtracks are kept for older builds.

# Smooth sessions

Six original downtempo instrumentals composed and rendered locally for Arcade Gambit. The arrangements use warm electric piano, sustained extended chords, airy pads, soft bass and sparse brushed percussion. No vocals, external recordings, samples or borrowed melodies are used.

| Area | Song | Tempo | Approximate length |
| --- | --- | --- | --- |
| Home, lessons, settings and history | Blue Hour | 72 BPM | 1:52 |
| Home, lessons, settings and history | Velvet Evening | 70 BPM | 1:55 |
| Boss selection | Slow Orbit | 74 BPM | 1:49 |
| Boss selection | Quiet Tides | 72 BPM | 1:52 |
| Games | Night Drift | 78 BPM | 1:43 |
| Games | Soft Focus | 76 BPM | 1:46 |

Chords last two bars, melodic answers leave whole bars of space, and each arrangement has a quiet intro, a lighter middle section and a tapered ending. Gentle stereo reflections and a treble roll-off soften the sound. The masters peak at no more than 0.48, with no added record noise, metallic hats or hard snare attacks. The default music slider is 45%; existing saved volume preferences are respected.

Each area alternates between two songs. Music continues across interactions, pauses when muted or hidden, and supports Next song and an independent volume slider. New asset names avoid cached playback of the previous soundtrack, whose files are retained but no longer selected.

Regenerate using `python scripts/compose-jukebox.py` with Python 3, numpy and ffmpeg on PATH. Fixed seeds reproduce the arrangements. The script writes 128 kbps stereo MP3s and measured duration, tempo and audio levels to `manifest.json`.

Checks: `node jukebox-music-check.mjs`, `node jukebox-music-ui-check.mjs` and the production build.
