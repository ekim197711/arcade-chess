"""Compose the Arcade Gambit menu and outcome instrumentals.

Run with Python, numpy and either ffmpeg on PATH or imageio-ffmpeg.
"""
import json
import math
from pathlib import Path
import shutil
import subprocess
import tempfile
import wave

import numpy as np

RATE = 32000
DEST = Path(__file__).resolve().parents[1] / "public" / "music" / "jukebox"
TAU = math.tau
TRACKS = [
    ("extra-credit", "Extra Credit", "home", 124, "funk", 0, 24),
    ("bonus-round", "Bonus Round", "home", 130, "chip", 4, 24),
    ("boss-at-the-door", "Boss at the Door", "roster", 142, "rock", -2, 24),
    ("shuffle-the-deck", "Shuffle the Deck", "freestyle", 126, "fusion", 2, 24),
    ("ready-player-two", "Ready Player Two", "online", 132, "house", -3, 24),
    ("first-move-mambo", "First Move Mambo", "openings", 144, "latin", 0, 24),
    ("gambit-stomp", "Gambit Stomp", "gambits", 156, "swing", -2, 24),
    ("crown-the-champion", "Crown the Champion", "win", 138, "brass", 2, 5),
    ("back-for-another", "Back for Another", "loss", 106, "keys", -3, 5),
    ("arena-victory", "Arena Victory", "online-win", 150, "chip", 4, 5),
    ("reset-and-reload", "Reset and Reload", "online-loss", 112, "house", 0, 5),
]
# Each entry pairs a bass root with its upper chord tones.
AM, F, C, G = (45, (60, 64, 67, 69)), (41, (57, 60, 64, 65)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 65))
DM, EM, BB, E = (38, (57, 60, 62, 65)), (40, (55, 59, 62, 67)), (46, (57, 60, 62, 65)), (40, (56, 59, 62, 64))
CHORDS = {
    "funk": (AM, DM, EM, E), "chip": (C, G, AM, F), "rock": (AM, F, C, G),
    "fusion": (DM, BB, F, C), "house": (AM, C, G, F),
    "latin": (DM, G, C, C), "swing": (C, AM, DM, G),
}
# Rhythm, lead register and accompaniment differ across modes.
GROOVES = {
    "funk": ((0, .75, 1.5, 2, 2.75, 3.5), (.5, 1.75, 2.5, 3.25), "clav", "brass"),
    "chip": ((0, .5, 1.5, 2, 3, 3.5), (0, .5, 1, 1.5, 2, 2.5, 3, 3.5), "digital", "digital"),
    "rock": ((0, .5, 1, 1.5, 2, 2.5, 3, 3.5), (0, 1.5, 2, 3.5), "guitar", "guitar"),
    "fusion": ((0, .75, 1.75, 2.5, 3.25), (.5, 1.25, 2, 3.25), "keys", "mallet"),
    "house": ((.5, 1.5, 2.5, 3.5), (.5, 1.5, 2.5, 3.5), "stack", "digital"),
    "latin": ((0, 1.5, 2.5, 3.5), (.5, 1, 2, 2.5, 3.5), "keys", "mallet"),
    "swing": ((0, 1, 2, 3), (.67, 1.67, 2.67, 3.67), "keys", "brass"),
}
MOTIFS = (
    ((.5, 2, .35), (1, 3, .55), (1.75, 4, .35), (2.25, 2, .6), (3.5, 1, .33)),
    ((0, 0, .45), (.75, 2, .6), (1.5, 3, .35), (2.5, 1, .4), (3.25, 0, .62)),
    ((.5, 3, .65), (1.5, 2, .35), (2, 1, .9), (3.5, 2, .32)),
    ((0, 3, .36), (.75, 2, .38), (1.5, 1, .44), (2.25, 0, 1.45)),
)


def compose(track, index, encoder):
    slug, title, scene, bpm, style, transpose, bars = track
    rng = np.random.default_rng(27351 + index)
    beat = 60 / bpm
    lead_in = .04
    duration = lead_in + bars * 4 * beat + (1.15 if bars > 5 else .76)
    mix = np.zeros((round(RATE * duration), 2), dtype=np.float32)

    def time(seconds):
        return np.arange(round(seconds * RATE), dtype=np.float32) / RATE

    def add(signal, at, gain, pan=0):
        offset = max(0, round((lead_in + at * beat) * RATE))
        length = min(len(signal), len(mix) - offset)
        if length > 0:
            stereo = np.sqrt([(1 - pan) / 2, (1 + pan) / 2])
            mix[offset:offset + length] += signal[:length, None] * stereo * gain

    def note(at, pitch, beats, voice, gain, pan=0):
        hold = beats * beat
        release = .14 if voice in ("bass", "clav", "digital") else .26
        t = time(hold + release)
        a = TAU * 440 * 2 ** ((pitch + transpose - 69) / 12) * t
        sin = np.sin
        attack = .009
        if voice == "bass":
            x = sin(a) + .37*sin(2*a)*np.exp(-6*t) + .15*sin(3*a)*np.exp(-12*t)
            x *= np.exp(-2.3*t)
        elif voice == "keys":
            x = sin(a + 1.6*np.exp(-9*t)*sin(2*a)) + .22*sin(2*a)*np.exp(-7*t)
            x *= np.exp(-2.8*t)
        elif voice == "clav":
            x = sin(a + 2.2*np.exp(-18*t)*sin(2*a)) + .22*sin(5*a)*np.exp(-15*t)
            x *= np.exp(-10*t)
        elif voice == "brass":
            attack = .033
            a += .062*sin(TAU*5.6*t)
            x = sin(a) + .48*sin(2*a) + .25*sin(3*a) + .21*sin(4*a)*np.exp(-5*t)
            x *= .86 + .14*sin(TAU*3*t)
        elif voice == "guitar":
            x = sum(sin(a*h)*np.exp(-(2.2+1.8*h)*t)/h**.7 for h in range(1, 9))
            x = np.tanh(1.45*x)
        elif voice == "stack":
            attack = .025
            x = sum(.22*sin(a*h*detune)/h for h in range(1, 8) for detune in (.996, 1.004))
        elif voice == "digital":
            x = sin(a) + .31*sin(3*a) + .18*sin(5*a) + .08*sin(7*a)
        else:
            x = (sin(a) + .45*sin(3.998*a)*np.exp(-9*t) + .12*sin(8.52*a)*np.exp(-18*t))*np.exp(-3.3*t)
        envelope = (1 - np.exp(-t/attack))*np.exp(-np.maximum(0, t-hold)*5/release)
        add(x*envelope, at + rng.uniform(-.008,.008), gain*rng.uniform(.9,1.08), pan)

    def drum(at, voice, gain, pan=0):
        t = time(.32 if voice == "kick" else .23)
        noise = rng.normal(0, 1, t.size)
        if voice == "kick":
            x = np.sin(TAU*(49*t+90*.032*(1-np.exp(-t/.032))))*np.exp(-16*t)
            x += .09*noise*np.exp(-95*t)
        elif voice == "snare":
            filtered = np.convolve(noise, np.ones(5)/5, mode="same")
            x = (.74*filtered*np.exp(-24*t) + .38*np.sin(TAU*181*t)*np.exp(-28*t))
        elif voice == "wood":
            x = (np.sin(TAU*860*t)+.42*np.sin(TAU*1310*t))*np.exp(-43*t)
        else:
            x = .55*np.diff(noise, prepend=0)*np.exp(-(14 if voice == "open" else 46)*t)
        add(x*np.minimum(1,t/.002), at, gain, pan)

    if bars > 5:
        bass_steps, comp_steps, comp, lead = GROOVES[style]
        progression = CHORDS[style]
        for bar in range(bars):
            at = bar * 4
            root, chord = progression[bar % 4]
            break_bar = 12 <= bar < 16
            for step in ((0,1,2,3) if style=="house" else (0,1.5,2.5) if style=="latin" else (0,2,2.75)):
                if not break_bar or step == 0:
                    drum(at + step, "kick", .78)
            if not break_bar:
                for step in (1,3):
                    drum(at + step, "wood" if style=="latin" else "snare", .65, -.13)
            for i in range(8):
                step = i / 2 + (.16 if i%2 and style=="swing" else 0)
                drum(at + step, "open" if style=="house" and i%2 else "hat", .17 if i%2 else .11, .35)
            if style == "latin":
                for step in (0, .75, 1.5, 3):
                    drum(at + step, "wood", .23, .38)
            for i, step in enumerate(bass_steps if not break_bar else bass_steps[::2]):
                interval = (0, 0, 7, 12, 0, 7, 12, 0)[i]
                note(at + step, root - 12 + interval, .36 if style=="house" else .52, "bass", .56)
            for i, step in enumerate(comp_steps):
                tones = chord[:3] if style != "chip" else (chord[i % 4]+12,)
                for j, pitch in enumerate(tones):
                    note(at + step + j*.018, pitch, .27 if comp!="stack" else .4, comp, .21, [-.43,.18,.45][j])
            if bar >= 4 and (not break_bar or bar >= 14):
                phrase = MOTIFS[(bar + index) % len(MOTIFS)]
                upper = tuple(sorted(n+12 for n in chord))
                for step, degree, length in phrase:
                    pitch = upper[degree%4] + (12 if degree == 4 and lead != "guitar" else 0)
                    note(at + step, pitch - (12 if lead == "guitar" else 0), length, lead, .29, .13)
            if bar%8 == 7:
                for step in (3.25,3.5,3.75):
                    drum(at + step, "snare", .32)
        root,chord = progression[0]
        note(bars*4, root-12, .9, "bass", .49)
        for pitch in chord:
            note(bars*4, pitch, .95, comp, .3)
    else:
        won = scene.endswith("win")
        progression = (C,F,G,C,C) if won else (AM,F,DM,E,AM)
        phrases = ((67,72,76),(69,72,77),(71,74,79),(76,79,84),(84,)) if won else ((76,72,69),(72,69,65),(69,65,62),(67,64,56),(57,))
        for bar,(root,chord) in enumerate(progression):
            at=bar*4
            note(at,root-12,2.5 if bar<4 else 2.7,"bass",.54)
            for i,pitch in enumerate(chord):
                note(at + i*.037,pitch, 2.4, "stack" if won else "keys", .18, -.55+i*.33)
            for i,pitch in enumerate(phrases[bar]):
                note(at + i*(.75 if won else 1.05), pitch, 2.5 if bar==4 else .72, style, .44, .17)
            drum(at, "kick", .59 if won else .36)
            if bar < 4:
                for step in ((1, 2, 3.5) if won else (2.5,)):
                    drum(at+step,"snare",.48 if won else .23)
        if won:
            for pitch in (72,76,79,84):
                note(16.12,pitch,2.7,style,.22,-.18)

    dry = mix.copy()
    for seconds, gain in ((.071,.12),(.113,.085),(.173,.054),(.293,.037)):
        delay = round(seconds*RATE)
        mix[delay:] += dry[:-delay, ::-1]*gain
    mix = np.tanh(mix*.95)
    mix[-round(.58*RATE):] *= np.linspace(1,0,round(.58*RATE))[:,None]
    rms = float(np.sqrt(np.mean(mix**2)))
    peak = float(np.max(np.abs(mix)))
    mix *= min(.88/max(peak,.001), .135/max(rms,.001))
    with tempfile.TemporaryDirectory() as folder:
        wav = Path(folder)/"track.wav"
        with wave.open(str(wav),"wb") as out:
            out.setparams((2,2,RATE,0,"NONE",""))
            out.writeframes((mix*32767).astype("<i2").tobytes())
        subprocess.run([encoder,"-loglevel","error","-y","-i",str(wav),"-codec:a","libmp3lame","-b:a","112k",
                        "-metadata",f"title={title}","-metadata","artist=Arcade Gambit",str(DEST/f"{slug}.mp3")],check=True)
    print(f"{title}: {duration:.1f}s",flush=True)
    return dict(id=slug,title=title,scene=scene,bpm=bpm,duration=round(duration,2),src=f"/music/jukebox/{slug}.mp3",
                peak=round(float(np.max(np.abs(mix))),4),rms=round(float(np.sqrt(np.mean(mix**2))),4))


if __name__ == "__main__":
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    DEST.mkdir(parents=True, exist_ok=True)
    metadata = [compose(track,index,ffmpeg) for index,track in enumerate(TRACKS)]
    (DEST/"upbeat-manifest.json").write_text(json.dumps(metadata,indent=2)+"\n",encoding="utf-8")
