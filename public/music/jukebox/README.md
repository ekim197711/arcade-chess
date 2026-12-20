# Arcade Gambit soundtrack

The active soundtrack has seven original menu instrumentals and four result pieces. Run `python scripts/compose-upbeat.py` to regenerate the MP3s and `upbeat-manifest.json`.

| Area | Style |
| --- | --- |
| Home arcade | Funk and chiptune |
| Standard boss ladder | Synth rock |
| Freestyle boss ladder | Jazz fusion |
| Online lobby | House |
| Learn openings | Latin piano |
| Gambit Academy | Swing |

Music pauses during games, lessons and analysis. A fresh win or loss plays a result piece once, then the menu track resumes. The music volume and mute controls also cover result pieces.

The previous soundtrack is documented below.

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
