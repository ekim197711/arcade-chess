"""Render six original downtempo instrumentals using synthesis, not recordings.

Requires Python 3, numpy and ffmpeg on PATH. Run: python scripts/compose-jukebox.py
Fixed seeds reproduce the arrangements. No samples, borrowed melodies or vocals.
"""
from pathlib import Path
import json
import math
import shutil
import subprocess
import tempfile
import wave
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'public' / 'music' / 'jukebox'
SR = 32000
TRACKS = [
    ('blue-hour', 'Blue Hour', 'home', 72, 101),
    ('velvet-evening', 'Velvet Evening', 'home', 70, 202),
    ('slow-orbit', 'Slow Orbit', 'roster', 74, 303),
    ('quiet-tides', 'Quiet Tides', 'roster', 72, 404),
    ('night-drift', 'Night Drift', 'battle', 78, 505),
    ('soft-focus', 'Soft Focus', 'battle', 76, 606),
]
# Extended, gently voice-led chords. Each harmony lasts two bars.
PROGRESSIONS = [
    [(38,[57,60,64,69]),(43,[55,59,62,69]),(36,[55,59,62,64]),(41,[57,60,64,67])],
    [(45,[60,64,67,71]),(38,[60,64,65,69]),(43,[59,62,65,69]),(36,[59,62,64,67])],
    [(41,[57,60,64,67]),(40,[55,59,62,67]),(45,[55,60,64,71]),(38,[57,60,64,69])],
    [(36,[55,59,62,64]),(45,[55,60,64,71]),(41,[57,60,64,67]),(43,[57,59,62,64])],
    [(38,[57,60,64,69]),(45,[55,60,64,67]),(41,[57,60,64,67]),(43,[55,59,62,69])],
    [(45,[55,60,64,71]),(41,[57,60,64,67]),(36,[55,59,62,64]),(43,[57,59,62,64])],
]


def compose(track, index):
    slug,title,scene,bpm,seed = track
    rng = np.random.default_rng(seed)
    beat = 60 / bpm
    bars = 32
    duration = bars * 4 * beat + 5
    mix = np.zeros((round(duration * SR),2),np.float32)

    def add(signal, when, gain, pan=0):
        start = max(0,round(when*SR))
        size = min(len(signal),len(mix)-start)
        if size <= 0:
            return
        stereo = np.array([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)],np.float32)
        mix[start:start+size] += signal[:size,None]*stereo*gain

    def note(midi, length, kind):
        t = np.arange(round(length*SR),dtype=np.float32)/SR
        f = 440*2**((midi-69)/12)
        phase = 2*np.pi*f*t
        if kind == 'keys':
            # Soft electric-piano body, restrained tine and natural decay.
            body = np.sin(phase + .65*np.exp(-t*4)*np.sin(phase*2))
            signal = (body + .16*np.sin(phase*2)*np.exp(-t*3))*np.exp(-t*.9)
            attack,release = .018,.25
        elif kind == 'pad':
            signal = (.48*np.sin(phase*.999) + .48*np.sin(phase*1.001)
                      + .07*np.sin(phase*2))*(.97+.03*np.sin(2*np.pi*.27*t))
            attack,release = 1.2,1.8
        elif kind == 'bass':
            signal = (np.sin(phase)+.12*np.sin(phase*2)*np.exp(-t*3))*np.exp(-t*1.15)
            attack,release = .025,.18
        else:
            signal = (np.sin(phase)+.07*np.sin(phase*2))*np.exp(-t*1.25)
            attack,release = .06,.5
        envelope = np.minimum(1,t/attack)*np.minimum(1,np.maximum(0,length-t)/release)
        return (signal*envelope).astype(np.float32)

    def play(midi, when, length, kind, gain, pan=0):
        add(note(midi,length,kind),when+rng.uniform(-.012,.012),gain*rng.uniform(.89,1.04),pan)

    def drum(kind, when, gain):
        length = .38 if kind=='kick' else .19
        t = np.arange(round(length*SR),dtype=np.float32)/SR
        if kind=='kick':
            signal = np.sin(2*np.pi*(47*t+22*.025*(1-np.exp(-t/.025))))*np.exp(-t*16)
        else:
            noise = rng.normal(0,1,len(t)).astype(np.float32)
            # A quiet filtered brush, without metallic hats or sharp snare cracks.
            signal = np.convolve(noise,np.ones(25)/25,mode='same')*np.exp(-t*22)
            signal += .025*np.sin(2*np.pi*150*t)*np.exp(-t*32)
        signal *= np.minimum(1,t/.008)*np.minimum(1,(length-t)/.03)
        add(signal,when,gain,-.13 if kind=='brush' else 0)

    progression = PROGRESSIONS[index]
    for bar in range(bars):
        root,chord = progression[(bar//2)%4]
        at = bar*4*beat
        # Intro and bridge breathe; rhythm never becomes a foreground solo.
        rhythm = .35 if bar<4 else (.48 if 16<=bar<24 else .8)
        if bar>=28:
            rhythm *= .65
        if bar%2==0:
            for n,midi in enumerate(chord):
                play(midi,at+n*.024,beat*6.8,'keys',.095,(-.28+n*.13))
                if bar>=4:
                    play(midi,at+.1,beat*8.5,'pad',.019,(-.5+n*.32))
        elif bar%4==3:
            for n,midi in enumerate(chord[1:]):
                play(midi,at+2.5*beat+n*.025,beat*2.8,'keys',.037,.15)
        if bar>=2:
            play(root,at,beat*2.6,'bass',.14)
            if bar%2==1:
                play(root+7,at+2.65*beat,beat*.95,'bass',.065)
        if 4<=bar<30:
            drum('kick',at,.12*rhythm)
            if bar%2==0:
                drum('kick',at+2.5*beat,.055*rhythm)
            for pulse in [1.02,3.03]:
                drum('brush',at+pulse*beat,.10*rhythm)
        # Short chord-tone answers, separated by entire bars of space.
        if bar in [6,10,14,22,26]:
            for n,midi in enumerate([chord[2]+12,chord[1]+12,chord[0]+12]):
                play(midi,at+(n*.75+.5)*beat,beat*1.7,'melody',.023,.25)

    # Diffuse stereo reflections with a gentle tail instead of a slapback echo.
    dry = mix.copy()
    for seconds,gain in [(.137,.075),(.211,.06),(.337,.045),(.463,.035),(.619,.026),(.811,.018)]:
        delay = round(seconds*SR)
        mix[delay:] += dry[:-delay,::-1]*gain
    del dry
    spectrum = np.fft.rfft(mix,axis=0)
    frequencies = np.fft.rfftfreq(len(mix),1/SR)
    spectrum *= (1/np.sqrt(1+(frequencies/3600)**6))[:,None]
    spectrum *= (frequencies/np.maximum(frequencies,28))[:,None]
    mix = np.fft.irfft(spectrum,n=len(mix),axis=0).astype(np.float32)
    del spectrum
    fade_in,fade_out = round(2*SR),round(4*SR)
    mix[:fade_in] *= np.linspace(0,1,fade_in)[:,None]
    mix[-fade_out:] *= np.linspace(1,0,fade_out)[:,None]
    peak = float(np.max(np.abs(mix)))
    rms = float(np.sqrt(np.mean(mix**2)))
    mix *= min(.48/max(.001,peak),.095/max(.001,rms))
    pcm = (mix*32767).astype('<i2').tobytes()
    with tempfile.TemporaryDirectory(prefix='smooth-music-') as temp:
        source = Path(temp)/'track.wav'
        with wave.open(str(source),'wb') as output:
            output.setnchannels(2)
            output.setsampwidth(2)
            output.setframerate(SR)
            output.writeframes(pcm)
        result = subprocess.run([shutil.which('ffmpeg'),'-hide_banner','-loglevel','error','-y','-i',str(source),
            '-codec:a','libmp3lame','-b:a','128k','-metadata',f'title={title}','-metadata','artist=Arcade Gambit',
            str(DEST/f'{slug}.mp3')],capture_output=True,text=True)
        if result.returncode:
            raise RuntimeError(result.stderr)
    metadata = dict(id=slug,title=title,scene=scene,bpm=bpm,duration=round(duration,2),src=f'/music/jukebox/{slug}.mp3',
                    peak=round(float(np.max(np.abs(mix))),4),rms=round(float(np.sqrt(np.mean(mix**2))),4))
    print(f'{title}: {duration:.1f}s, peak {metadata["peak"]}, RMS {metadata["rms"]}',flush=True)
    return metadata


if __name__=='__main__':
    if not shutil.which('ffmpeg'):
        raise SystemExit('ffmpeg is required on PATH')
    DEST.mkdir(parents=True,exist_ok=True)
    metadata = [compose(track,index) for index,track in enumerate(TRACKS)]
    manifest = DEST/'manifest.json'
    if manifest.exists():
        metadata.extend(item for item in json.loads(manifest.read_text()) if item['id']=='after-the-last-tram')
    (DEST/'manifest.json').write_text(json.dumps(metadata,indent=2)+'\n',encoding='utf-8')
