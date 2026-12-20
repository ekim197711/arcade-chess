"""Compose and render the menu soundtrack. Requires NumPy and FFmpeg."""
from pathlib import Path
import json
import shutil
import subprocess
import tempfile
import wave

import numpy as np

DEST = Path(__file__).resolve().parents[1] / "public/music/jukebox"
RATE = 32000

# Each chord specifies a bass note and a close, voice-led upper structure.
CHORDS = {
    "C": (36, (55, 59, 62, 64)), "Dm": (38, (53, 57, 60, 64)),
    "Em": (40, (55, 59, 62, 66)), "F": (41, (55, 57, 60, 64)),
    "G": (43, (53, 57, 59, 64)), "Am": (45, (55, 59, 60, 64)),
    "A7": (45, (55, 58, 61, 64)), "Bb": (34, (53, 57, 60, 62)),
    "Eb": (39, (55, 58, 62, 65)), "Cm": (36, (55, 58, 62, 63)),
    "Ab": (44, (55, 58, 60, 63)), "E7": (40, (56, 59, 62, 65)),
    "Fm": (41, (55, 56, 60, 63)), "Bdim": (35, (53, 56, 59, 62)),
}
TRACKS = [
    # Slug, title, scene, tempo, beats/bar, lead, accompaniment, main and contrasting phrases.
    ("open-window", "Open Window", "home", 74, 4, "flute", "piano", "Dm G C Am F G Em A7", "Bb F Dm G F Em Dm G"),
    ("late-morning", "Late Morning", "home", 82, 3, "vibes", "guitar", "C Em F G Am Em Dm G", "F Em A7 Dm Bb F Dm G"),
    ("cedar-room", "Cedar Room", "roster", 70, 4, "cello", "guitar", "Dm Bb F A7 Dm G F A7", "Bb F Em A7 Dm Bb Em A7"),
    ("changing-light", "Changing Light", "freestyle", 88, 5, "vibes", "piano", "Cm Ab Eb G Cm Fm Ab G", "Fm Bb Eb Ab Dm G Ab G"),
    ("a-table-by-the-window", "A Table by the Window", "online", 84, 4, "guitar", "piano", "C A7 Dm G Em A7 Dm G", "F Fm C Am Dm Em F G"),
    ("pencil-marks", "Pencil Marks", "lessons", 70, 3, "flute", "guitar", "F C Dm Am Bb F G C", "Dm Bb F C Am Dm G C"),
    ("first-light", "First Light", "openings", 76, 4, "piano", "guitar", "Am Em F C Dm Am E7 Am", "F C Em Am Bb F E7 Am"),
    ("under-the-linden", "Under the Linden", "gambits", 86, 4, "cello", "piano", "Cm Fm Bb Eb Ab Fm G Cm", "Eb Ab Fm G Cm Ab Fm G"),
    ("a-quiet-toast", "A Quiet Toast", "win", 72, 4, "vibes", "piano", "F C", ""),
    ("another-morning", "Another Morning", "loss", 66, 4, "cello", "guitar", "Dm F", ""),
    ("a-small-celebration", "A Small Celebration", "online-win", 74, 4, "flute", "guitar", "Dm G C", ""),
    ("turning-the-page", "Turning the Page", "online-loss", 68, 4, "piano", "guitar", "Am F C", ""),
]


def voice(midi, duration, instrument, rng):
    release = .68 if instrument in {"flute", "cello", "vibes"} else .45
    t = np.arange(round((duration + release) * RATE), dtype=np.float32) / RATE
    phase = 2 * np.pi * 440 * 2 ** ((midi - 69 + rng.uniform(-.027, .027)) / 12) * t
    attack = {"piano": .014, "guitar": .01, "bass": .025, "vibes": .024, "flute": .16, "cello": .20}[instrument]
    if instrument in {"flute", "cello"}:
        phase += .24 * np.sin(2 * np.pi * 4.8 * t) * np.minimum(1, 1.4 * t)
        partials = (1, .25, .09, .025) if instrument == "flute" else (.66, .40, .22, .09, .055, .03)
        signal = sum(amplitude * np.sin(phase * harmonic) for harmonic, amplitude in enumerate(partials, 1))
        breath = rng.normal(0, 1, len(t)).astype(np.float32)
        signal += np.convolve(breath, np.ones(13) / 13, mode="same") * .07
        signal *= .94 + .06 * np.sin(2 * np.pi * .75 * t)
    else:
        partials, decay, stiffness = {
            "piano": ((1, .44, .31, .18, .095, .05), .70, .00037),
            "guitar": ((.79, .58, .30, .17, .10, .04), 1.23, .00008),
            "bass": ((1, .43, .20, .095, .04), 1.18, .00007),
            "vibes": ((1, .08, .03, .095, .025), .81, .0015),
        }[instrument]
        signal = sum(amplitude * np.sin(phase * harmonic * (1 + stiffness * harmonic ** 2))
                     * np.exp(-(decay + .54 * (harmonic - 1) ** 1.55) * t)
                     for harmonic, amplitude in enumerate(partials, 1))
        if instrument == "piano":
            signal += .17 * np.sin(phase * 1.0018) * np.exp(-.55 * t)
        if instrument == "vibes":
            signal *= .91 + .09 * np.sin(2 * np.pi * 3.4 * t)
    envelope = np.minimum(1, t / attack) * np.exp(-4 * np.maximum(0, t - duration) / release)
    return (signal * envelope).astype(np.float32)


def render(track, index, ffmpeg):
    slug, title, scene, bpm, meter, lead, comp, theme, bridge = track
    rng = np.random.default_rng(2815 + 101 * index)
    beat = 60 / bpm
    main = theme.split()
    cue = not bridge
    form = main if cue else main + bridge.split() + main
    duration = len(form) * meter * beat + 2.8
    mix = np.zeros((round(duration * RATE), 2), dtype=np.float32)

    def add(signal, seconds, volume, pan):
        start = max(0, round((seconds + .12) * RATE))
        size = min(len(signal), len(mix) - start)
        if size > 0:
            mix[start:start+size] += signal[:size, None] * volume * np.sqrt([(.5 - pan / 2), (.5 + pan / 2)])

    def play(midi, when, length, instrument, volume, pan=0):
        add(voice(midi, length * beat, instrument, rng), when * beat + rng.uniform(-.013, .013),
            volume * rng.uniform(.84, 1.12), pan)

    motifs = ((2, 3, 1), (3, 1, 2), (0, 2, 3), (2, 1, 0),
              (1, 2, 0), (0, 3, 2), (1, 0, 2), (3, 2, 0))
    for bar, chord in enumerate(form):
        root, notes = CHORDS[chord]
        at = bar * meter
        last = bar == len(form) - 1
        middle = 8 <= bar < 16 and not cue
        play(root, at, 1.65 if not last else meter - .3, "bass", .11)
        if bar % 2 and not last and not cue:
            play(root + (7 if bar % 4 == 1 else 12), at + meter - 1.15, .8, "bass", .045)

        for n, midi in enumerate(notes):
            # The guitar rolls the chord, while the piano leaves room for the melody.
            roll = .25 if comp == "guitar" and not last else .04
            play(midi, at + n * roll, meter - .42 - n * roll, comp, .063 - .005 * n, .08 * n - .3)
        if not cue and not last and bar % 4 in {1, 2}:
            answer = "guitar" if comp == "piano" else "vibes"
            play(notes[(index + bar) % 4] + 12, at + meter - .8, .54, answer, .026, .31)

        # Phrases alternate lead lines, sustained counterpoint and bars of rest.
        if not last and (cue or (bar + index) % 4 in {1, 2}):
            phrase = motifs[(index + bar // 2 + (2 if middle else 0)) % len(motifs)]
            phrase_beat = (.45, 1.20, meter - 1.20) if bar % 2 else (.70, 1.60, meter - .90)
            for note_index, (relative, step) in enumerate(zip(phrase_beat, phrase)):
                midi = notes[step] if lead == "cello" else notes[step] + 12
                length = min(.64 if note_index < 2 else 1.28, meter - relative + .2)
                play(midi, at + relative, length, lead, .065 if lead in {"flute", "cello"} else .055, .23)
        elif middle or last:
            support = "flute" if lead == "cello" else "cello"
            play(notes[1] + (12 if support == "flute" else -12), at + .65, meter - .5, support, .033, -.08)

        if not cue and 4 <= bar < len(form) - 3 and bar % 2 == 0:
            t = np.arange(round(.32 * RATE), dtype=np.float32) / RATE
            brush = np.convolve(rng.normal(0, 1, len(t)), np.ones(18) / 18, mode="same")
            brush *= np.minimum(t * 19, 1) * np.exp(-t * 18)
            add(brush, (at + meter - 1) * beat, .029, -.36)

    dry = mix.copy()
    for seconds, level in [(.043, .08), (.081, .065), (.127, .05), (.181, .037), (.268, .028), (.390, .017), (.573, .012)]:
        delay = round(seconds * RATE)
        mix[delay:] += dry[:-delay, ::-1] * level
    fade_in, fade_out = round(.65 * RATE), round(2.45 * RATE)
    mix[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
    mix[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
    mix *= min(.34 / np.max(np.abs(mix)), .057 / np.sqrt(np.mean(mix ** 2)))

    with tempfile.TemporaryDirectory(prefix="arcade-gambit-acoustic-") as temp:
        source = Path(temp) / "mix.wav"
        with wave.open(str(source), "wb") as wav:
            wav.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
            wav.writeframes((mix * 32767).astype("<i2").tobytes())
        subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
                        "-codec:a", "libmp3lame", "-b:a", "96k", "-metadata", f"title={title}",
                        "-metadata", "artist=Arcade Gambit", str(DEST / f"{slug}.mp3")], check=True)
    print(f"{title} · {duration:.1f}s", flush=True)
    return dict(id=slug, title=title, scene=scene, bpm=bpm, duration=round(duration, 2),
                src=f"/music/jukebox/{slug}.mp3", peak=round(float(np.max(np.abs(mix))), 4),
                rms=round(float(np.sqrt(np.mean(mix ** 2))), 4))


if __name__ == "__main__":
    encoder = shutil.which("ffmpeg")
    if not encoder:
        import imageio_ffmpeg
        encoder = imageio_ffmpeg.get_ffmpeg_exe()
    metadata = [render(track, index, encoder) for index, track in enumerate(TRACKS)]
    (DEST / "acoustic-manifest.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
