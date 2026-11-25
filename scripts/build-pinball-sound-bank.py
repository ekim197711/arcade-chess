"""Edit three AI-generated foley recordings into the pinball playback bank.

Requires numpy. This is sample-based sound design, not additional model inference:
filters, playback-rate changes, layers and echoes derive all cues from the three
Stable Audio 3 recordings in art/pinball-sounds/ai/. No external recordings used.
"""
from pathlib import Path
import hashlib,json,wave
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'art/pinball-sounds/ai'
DEST=ROOT/'public/sounds/pinball'
RATE=44100


def read(path):
    with wave.open(str(path),'rb') as audio:
        rate=audio.getframerate();channels=audio.getnchannels();data=audio.readframes(audio.getnframes())
    values=np.frombuffer(data,dtype='<i2').astype(np.float32).reshape(-1,channels).mean(axis=1)/32768
    if rate!=RATE:values=np.interp(np.arange(round(len(values)*RATE/rate))*rate/RATE,np.arange(len(values)),values)
    values-=float(values.mean())
    smooth=np.sqrt(np.convolve(values**2,np.ones(132)/132,mode='same'))
    onset=int(np.argmax(smooth>max(.006,float(smooth.max())*.12)))
    return values[max(0,onset-176):]


def change_rate(signal,rate=1):
    return np.interp(np.arange(0,len(signal),rate),np.arange(len(signal)),signal).astype(np.float32)


def filtered(signal,low=0,high=8000):
    spectrum=np.fft.rfft(signal);frequencies=np.fft.rfftfreq(len(signal),1/RATE)
    spectrum*=1/np.sqrt(1+(frequencies/high)**8)
    if low:spectrum*=frequencies**2/(frequencies**2+low**2)
    return np.fft.irfft(spectrum,n=len(signal)).astype(np.float32)


def build():
    DEST.mkdir(parents=True,exist_ok=True)
    sources={name:read(SOURCE/f'{name}.wav') for name in ['flipper-up','flipper-down','flipper-hit']}
    metadata=json.loads((ROOT/'scripts/pinball-sound-prompts.json').read_text(encoding='utf-8-sig'))
    for item in metadata:
        kind=item['id'];length=round(item['duration']*RATE);mix=np.zeros(length,np.float32);used=set()
        def layer(name,at=0,gain=1,rate=1,low=0,high=8000,tail=None):
            used.add(name);signal=change_rate(filtered(sources[name],low,high),rate)
            if tail is not None:signal=signal[:round(tail*RATE)]*np.exp(-np.arange(min(len(signal),round(tail*RATE)))/RATE*12)
            start=round(at*RATE);size=min(len(signal),len(mix)-start)
            if size>0:mix[start:start+size]+=signal[:size]*gain
        if kind=='flipper-up':layer('flipper-up')
        elif kind=='flipper-down':layer('flipper-down',high=5000)
        elif kind=='flipper-hit':layer('flipper-hit',high=6500)
        elif kind=='wall':layer('flipper-up',rate=.82,high=950);layer('flipper-hit',gain=.12,high=2200)
        elif kind=='rail':layer('flipper-hit',rate=1.2,low=450);layer('flipper-hit',at=.035,gain=.22,rate=1.22,low=700)
        elif kind=='ball-ball':layer('flipper-hit',rate=1.55,low=1000);layer('flipper-down',gain=.12,rate=1.8,high=3000)
        elif kind=='bumper':layer('flipper-up',rate=.9,high=2500);layer('flipper-hit',at=.025,gain=.6,rate=1.3,low=450);layer('flipper-down',at=.08,gain=.35)
        elif kind=='launch':
            layer('flipper-up',high=4500)
            for i in range(8):layer('flipper-hit',at=.08+i*.045,gain=.3*(1-i*.075),rate=1+i*.06,low=550,tail=.085)
        elif kind in ['lock','drain']:
            for i in range(3):layer('flipper-down',at=i*.11,gain=.8**i,rate=.8-i*.12,high=2800)
            if kind=='drain':layer('flipper-hit',at=.26,gain=.25,rate=.72,high=3000)
        elif kind=='release':layer('flipper-up',rate=1.15,high=5500);layer('flipper-hit',at=.06,gain=.5,rate=1.25)
        elif kind=='ramp-enter':
            for i in range(10):layer('flipper-hit',at=i*.055,gain=.4*(1-i*.05),rate=.85+i*.05,low=400,tail=.14)
        elif kind in ['ramp-complete','checkmate','game-over']:
            ratios=[1,1.25,1.5] if kind=='ramp-complete' else [1,1.25,1.5,2] if kind=='checkmate' else [1.25,1,.75]
            for i,ratio in enumerate(ratios):
                layer('flipper-hit',at=i*.21,gain=.75,rate=ratio,low=800,high=5000)
                layer('flipper-hit',at=i*.21+.075,gain=.20,rate=ratio,low=1000,high=5000)
            layer('flipper-down',at=len(ratios)*.21,gain=.2,rate=.8,high=1400)
        else:raise ValueError(kind)
        attack=round(RATE*.0015);release=min(round(RATE*.025),length//4)
        mix[:attack]*=np.linspace(0,1,attack);mix[-release:]*=np.linspace(1,0,release)
        mix*=.68/max(.001,float(np.max(np.abs(mix))))
        destination=DEST/f'{kind}-v1.wav'
        with wave.open(str(destination),'wb') as audio:
            audio.setnchannels(1);audio.setsampwidth(2);audio.setframerate(RATE);audio.writeframes((mix*32767).astype('<i2').tobytes())
        item.update(src=f'/sounds/pinball/{destination.name}',model='stabilityai/stable-audio-3-small-sfx',
                    sourceType='AI-generated foley, edited into event-specific cues',sourceFiles=[f'art/pinball-sounds/ai/{name}.wav' for name in sorted(used)],
                    sha256=hashlib.sha256(destination.read_bytes()).hexdigest(),sampleRate=RATE,channels=1,
                    peak=round(float(np.max(np.abs(mix))),4),rms=round(float(np.sqrt(np.mean(mix**2))),4))
        print(f'{kind}: {item["duration"]}s, RMS {item["rms"]}',flush=True)
    (DEST/'manifest.json').write_text(json.dumps(metadata,indent=2)+'\n',encoding='utf-8')


if __name__=='__main__':build()
