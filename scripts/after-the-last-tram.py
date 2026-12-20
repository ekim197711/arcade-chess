"""After the Last Tram. Original 60-bar jazz miniature. Python, numpy, soundfile, imageio-ffmpeg."""
from pathlib import Path
import json, subprocess
import numpy as np

import soundfile as sf
import imageio_ffmpeg
root=Path(__file__).resolve().parents[1]
out=root/'output'/'After the Last Tram'
out.mkdir(parents=True,exist_ok=True)
assets=root/'public/music/jukebox'
sr=44100
beat=60/96
rng=np.random.default_rng(321)
mix=np.zeros((154*sr,2),np.float32)
def add(b,x,pan):
    i=round((.12+b*beat)*sr)
    n=min(len(x),len(mix)-i)
    mix[i:i+n]+=x[:n,None]*np.sqrt([.5-pan*.5,.5+pan*.5])
def tim(d):return np.arange(round(d*sr))/sr
def noise(t,lo,hi):
    size=1<<(len(t)-1).bit_length()
    hz=np.fft.rfftfreq(size,1/sr)
    band=1/np.sqrt((1+(lo/(hz+.01))**4)*(1+(hz/hi)**4))
    return np.fft.irfft(np.fft.rfft(rng.normal(size=size))*band)[:len(t)]
sin=np.sin
def note(b,n,d,v,k='keys',p=0):
    f=440*2**((n-69+rng.normal(0,.016))/12)
    D=d*beat
    t=tim(D+(.13 if k=='bass' else .55))
    a=2*np.pi*f*t
    v*=rng.uniform(.9,1.08)
    if k=='keys':
        # Electric piano tines, key release and slow tremolo
        x=sin(a+(.48+v*3)*np.exp(-6*t)*sin(2.003*a))+.22*sin(2.001*a)*np.exp(-2*t)+.12*sin(7.025*a)*np.exp(-12*t)
        x*=np.exp(-1.12*t)*(1+.07*sin(31*t+2*b))
        p+=.009*(n-60)
    elif k=='bass':
        a+=.36*(1-np.exp(-46*t))
        x=sum(h*sin((j+1)*a)*np.exp(-(1.65+j*1.5)*t) for j,h in enumerate([1,.6,.3,.19,.07,.07]))
        x+=.16*noise(t,350,2100)*np.exp(-53*t)
    elif k=='vibes':
        x=(sin(a)+.23*sin(4.01*a)*np.exp(-6*t)+.095*sin(9.16*a)*np.exp(-16*t))*np.exp(-1.6*t)*(1+.13*sin(28*t))
    else:
        # Breath, delayed vibrato and soft pitch scoops on the flute
        a+=.14*sin(32*t)*np.minimum(1,t*3)-.52*(1-np.exp(-30*t))
        x=(sin(a)+.26*sin(2*a+.3)+.085*sin(3*a)+.04*sin(4*a))*(1+.04*sin(28*t))+.075*noise(t,700,5200)
        x*=np.exp(-.45*t)
    x*= (1-np.exp(-t/(.033 if k=='flute' else .003)))*np.exp(-np.maximum(0,t-D)* (48 if k=='bass' else 13))
    add(b+rng.normal(0,.008),v*x,p)
# Root and close upper structures
C=dict(D=[38,53,57,60,64],G=[31,53,57,59,64],C=[36,52,55,59,62],A=[33,55,58,61,65],
 E=[40,55,59,62,66],F=[29,52,55,57,60],B=[35,53,57,62,65],X=[40,56,59,62,65],
 M=[33,55,59,60,64],T=[34,53,57,60,62],P=[39,55,58,62,65],H=[36,52,58,62,67],
 L=[32,55,58,60,63],S=[37,53,59,63,68],R=[36,52,57,62,67])
head='D G C A D G E A F G E A D G C A'
bridge='T P L S B X M A'
form=('D G C A '+head+' '+bridge+' D G E A F H T X D G C A '+head+' D G R R').split()
assert len(form)==60
# Eight half-beat slots per bar. The pickup and descending third return in augmentation.
theme=['. 69 72 76 . 74 72 .','71 . 69 . . 67 64 67','71 . . . 69 67 . 64','. 65 64 61 . . 64 67',
'69 . 72 . 76 . . 79','76 74 . 71 . 69 67 .','66 67 71 . 74 . . .','73 . 70 69 . . . 67',
'72 . . 69 67 64 . .','. 69 71 74 . 76 74 .','71 . 67 . 66 64 . 62','61 . . . . 64 67 70',
'69 72 . 76 . 74 72 .','71 . . 69 67 . 64 62','64 . . . 67 . 69 .','70 . 69 67 . 64 61 .']
middle=['65 . 69 72 74 . . 72','70 67 . . 65 . 67 .','72 . 70 67 . 63 67 70','68 . . . 65 63 . .',
'62 65 69 71 . 74 . 77','76 . 74 71 68 . 65 .','64 . 67 69 71 72 . 76','77 76 . 73 . 70 . .']
solo=['. . 62 65 69 72 76 77','79 . 76 74 71 . 69 67','66 67 . 71 . . 74 78','77 76 73 . 70 69 . 67',
'64 . 67 69 . 72 76 79','82 . 79 76 . 74 72 .','77 74 . 72 69 65 62 .','64 68 71 74 77 . 76 .',
'74 . 72 69 65 . . 64','62 65 67 69 71 74 . 76','79 . . 76 74 . 71 67','70 . 69 67 65 64 61 .']
reprise=theme.copy()
reprise[2]='71 72 76 . 74 . 71 .'
reprise[7]='73 76 77 76 73 70 69 67'
reprise[14]='64 . 67 71 74 76 79 .'
reprise[15]='77 76 73 70 69 . . .'
mel=['','. . . . . 67 69 71','76 . 74 71 . . . .','']+theme+middle+solo+reprise+['69 . 72 . 76 . . .','74 71 . . 69 67 . 62','64 . . . . . . .','']
def swing(j):return j//2+(.596 if j%2 else 0)
for i,c in enumerate(form):
    b=4*i
    r,*vo=C[c]
    soloing=28<=i<40
    for j,s in enumerate(mel[i].split()):
        if s=='.':continue
        length=next((swing(l)-swing(j) for l,z in enumerate(mel[i].split()) if l>j and z!='.'),4-swing(j))
        n=int(s)
        kind='vibes' if soloing or i<4 else 'flute'
        note(b+swing(j)+.028,n,min(length*.83,2.8),.127 if kind=='flute' else .156,kind,.15)
        if (40<=i<56 and j in [0,3,6]) or i==58:note(b+swing(j),n-12,length,.077,'vibes',-.32)
    pattern=[[0,3,6],[1,4,7],[0,5],[1,4]][i%4]
    if i>=58:pattern=[0] if i==58 else []
    for j in pattern:
        for h,n in enumerate(vo):
            note(b+swing(j)+h*.012,n,5 if i==58 else (1.32 if j<4 else .64),.054 if j==0 else .043,'keys',-.31)
    if i==59:continue
    nxt=C[form[i+1]][0]
    if i==58: bass=[(0,r,4.7)]
    elif soloing or 48<=i<56:
        bass=[(0,r,.88),(1,vo[0]-12,.77),(2,r+7,.9),(3,nxt+(1 if nxt<r else -1),.81)]
    else:
        bass=[(0,r,1.36),(2,r+7 if r<36 else r-5,1.09)]
        if i%2: bass.append((3.6,nxt-1,.29))
    for j,n,d in bass:note(b+j,n,d,.19,'bass')
    if i<2 or i==58:continue
    for j in ([0,2] if i%4!=3 else [0,2,3.6]):
        t=tim(.32);add(b+j,.142*sin(2*np.pi*(52*t+1.06*(1-np.exp(-42*t))))*np.exp(-15*t),0)
    for j in [1,3]+([2.59] if i%3==1 else []):
        t=tim(.32)
        x=(noise(t,450,7400)*.55+sin(2*np.pi*186*t)*.22)*np.exp(-19*t)
        add(b+j+.035,x*(.095 if j!=2.59 else .039),-.23)
    for j in ([0,2,3,4,6,7] if i>=4 else [2,6]):
        t=tim(.48)
        x=noise(t,6400,15100)*np.exp(-(26 if j%2 else 12)*t)
        add(b+swing(j)+rng.normal(0,.012),x*(.039 if j in [2,6] else .023),.42)
    for j in [0,2]:
        t=tim(1.21);add(b+j,noise(t,1800,7700)*sin(np.pi*t/1.21)**2*.014,-.45)
    if i in [4,20,28,40,48,56]:
        t=tim(2.4);add(b,noise(t,4800,14500)*np.exp(-2*t)*.055,.56)
# Stereo chamber, gentle saturation, headroom for encoding
mix-=mix.mean(axis=0)
for j in range(2):
    t=tim(2.3)
    ir=noise(t,300,4900)*np.exp(-3.4*t)
    ir[:1300]=0
    ir/=np.linalg.norm(ir)
    block=131072
    impulse=np.fft.rfft(ir,2*block)
    wet=np.zeros(len(mix)+2*block)
    for i in range(0,len(mix),block):
        wet[i:i+2*block]+=np.fft.irfft(np.fft.rfft(mix[i:i+block,j],2*block)*impulse)
    mix[:,j]+=.167*wet[:len(mix)]
mix=np.tanh(1.62*mix)
mix[-sr*3:]*=np.linspace(1,0,sr*3)[:,None]
mix*=.86/np.max(abs(mix))
title='After the Last Tram'
wav=out/(title+'.wav')
sf.write(wav,mix,sr,subtype='PCM_24')
def encode(path,gain,rate):
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-i',str(wav),'-af','volume='+str(gain),'-b:a',rate,'-metadata','title='+title,'-metadata','genre=Jazz',str(path)],check=True)
encode(out/(title+'.mp3'),1,'320k')
slug='after-the-last-tram'
gain=min(.48/.86,.067/np.sqrt(np.mean(mix**2)))
encode(assets/(slug+'.mp3'),gain,'192k')
manifest=assets/'manifest.json'
entries=[e for e in json.loads(manifest.read_text()) if e['id']!=slug]
entries.append(dict(id=slug,title=title,scene='home',bpm=96,duration=154,src='/music/jukebox/'+slug+'.mp3',peak=round(float(.86*gain),4),rms=round(float(gain*np.sqrt(np.mean(mix**2))),4)))
manifest.write_text(json.dumps(entries,indent=2)+'\n')
print(entries[-1])
