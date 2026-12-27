"""Original MOVI Rainbow Rescue instrumental loops, synthesized from scratch.

Each score, rhythm, arrangement and instrument is original for this game.
No samples, external songs, voices or music providers are used. Run with
NumPy, SciPy and FFmpeg to regenerate the mobile-friendly stereo assets.
"""
from pathlib import Path
import math, subprocess, wave, tempfile
import numpy as np
from scipy.signal import butter, sosfilt

RATE=32000
DEST=Path(__file__).resolve().parents[1]/"assets/music"
# 16-bar loops. Each stage has its own tempo, scale, 8-bar chord movement,
# instruments, bass/drum feel and a separate, newly written melody.
SCORES=[
 dict(name="01-canopy-dash",bpm=128,root=60,scale=[0,2,4,5,7,9,11],
      chords=[0,3,5,4,0,1,3,4],lead="wood",arp="pluck",bass="round",feel="forest",seed=141,
      motif=[[(0,.5,0),(.75,.5,2),(1.5,.45,4),(2.25,.7,6),(3.25,.4,5)],[(0,.65,4),(1,.45,2),(1.75,.5,3),(2.5,.45,5),(3.5,.4,7)],[(0,.5,7),(.75,.45,4),(1.5,.75,5),(2.5,.5,2),(3.25,.45,3)],[(0,.7,4),(1,.4,1),(1.75,.5,2),(2.5,.6,0),(3.5,.38,2)]]),
 dict(name="02-crystal-bounce",bpm=124,root=62,scale=[0,2,3,5,7,9,10],
      chords=[0,5,3,4,0,2,5,3],lead="crystal",arp="crystal",bass="round",feel="ice",seed=172,
      motif=[[(0,.8,4),(1.25,.45,7),(2,.65,9),(3,.45,6),(3.5,.35,4)],[(.5,.7,5),(1.5,.45,3),(2.25,.8,8),(3.5,.35,7)],[(0,.6,2),(.75,.45,4),(1.5,.6,6),(2.75,.45,5),(3.25,.5,2)],[(0,.8,3),(1.25,.45,1),(2,.45,5),(3,.85,4)]]),
 dict(name="03-ember-charge",bpm=146,root=57,scale=[0,2,3,5,7,8,10],
      chords=[0,6,5,3,0,5,3,4],lead="brass",arp="pluck",bass="drive",feel="fire",seed=203,
      motif=[[(0,.45,0),(.5,.45,2),(1,.8,4),(2,.45,7),(2.5,.45,6),(3,.75,4)],[(0,.65,5),(1,.4,7),(1.5,.4,5),(2,.6,4),(3,.45,2),(3.5,.4,1)],[(0,.45,0),(.5,.45,3),(1,.8,5),(2,.5,7),(2.75,.4,5),(3.25,.5,8)],[(0,.5,7),(.75,.5,6),(1.5,.5,4),(2.25,.65,3),(3.25,.45,2)]]),
 dict(name="04-gear-party",bpm=138,root=62,scale=[0,2,4,5,7,9,10],
      chords=[0,6,3,4,0,2,6,4],lead="pixel",arp="pixel",bass="drive",feel="robot",seed=228,
      motif=[[(0,.3,0),(.5,.3,4),(1,.3,7),(1.5,.3,5),(2,.45,6),(2.75,.3,4),(3.5,.3,2)],[(.25,.35,3),(.75,.35,6),(1.25,.35,8),(2,.45,7),(2.75,.35,5),(3.25,.4,4)],[(0,.3,2),(.5,.3,5),(1,.3,2),(1.75,.4,7),(2.5,.4,8),(3,.6,6)],[(.25,.35,4),(.75,.35,1),(1.5,.35,4),(2,.5,7),(2.75,.35,3),(3.5,.3,0)]]),
 dict(name="05-prism-parade",bpm=132,root=65,scale=[0,2,4,5,7,9,11],
      chords=[0,4,5,3,0,1,3,4],lead="fanfare",arp="wood",bass="round",feel="castle",seed=265,
      motif=[[(0,.65,0),(1,.4,3),(1.5,.45,5),(2,.8,7),(3.25,.5,6)],[(0,.75,4),(1.25,.45,7),(2,.45,9),(2.75,.45,8),(3.25,.5,5)],[(0,.8,7),(1.25,.55,5),(2,.6,9),(3,.65,10)],[(0,.5,6),(.75,.45,4),(1.5,.7,5),(2.5,.45,2),(3.25,.55,4)]])
]
def midi(n):return 440*2**((n-69)/12)
def timeline(seconds):return np.arange(max(2,int(seconds*RATE)),dtype=np.float64)/RATE
def env(t,attack=.012,release=.06):
    return np.minimum(1,t/max(attack,.00001))*np.minimum(1,(t[-1]-t)/max(release,.00001)).clip(0,1)
def tone(note,dur,kind):
    f=midi(note);t=timeline(dur);p=2*np.pi*f*t
    if kind=="wood":
        v=(np.sin(p)+.31*np.sin(p*2.01)*np.exp(-t*13)+.15*np.sin(p*3.88)*np.exp(-t*25)+.05*np.sin(p*5.4)*np.exp(-t*33))*np.exp(-t*3.8);attack=.005
    elif kind=="crystal":
        v=(.85*np.sin(p+.68*np.exp(-t*7)*np.sin(2*p))+ .27*np.sin(p*2.41)*np.exp(-t*5)+.11*np.sin(p*3.91)*np.exp(-t*10))*np.exp(-t*1.55);attack=.008
    elif kind=="pluck":
        v=(np.sin(p)+.27*np.sin(2*p)+.16*np.sin(3*p)*np.exp(-t*13)+.09*np.sin(4*p)*np.exp(-t*15))*np.exp(-t*5);attack=.006
    elif kind=="pixel":
        v=.84*np.sin(p)+.22*np.sin(3*p)+.115*np.sin(5*p)+.06*np.sin(7*p)
        v*=.72+.28*np.exp(-t*10);attack=.005
    elif kind in ("brass","fanfare"):
        vib=.024*np.sin(2*np.pi*5*t)*(1-np.exp(-t*4));q=p+vib
        v=(np.sin(q)+.43*np.sin(2*q)+.22*np.sin(3*q)+.10*np.sin(4*q)+.047*np.sin(5*q))
        v*=.77+.23*np.exp(-t*12);attack=.025
        if kind=="fanfare":v=.72*v+.18*np.sin(p*1.003)+.14*np.sin(p*.997)
    elif kind=="drive":
        v=(np.sin(p)+.42*np.sin(2*p)+.21*np.sin(3*p)+.10*np.sin(4*p))*np.exp(-t*1.7);attack=.006
    elif kind=="round":
        v=(np.sin(p)+.25*np.sin(2*p)+.08*np.sin(3*p))*np.exp(-t*1.8);attack=.012
    elif kind=="pad":
        v=(.55*np.sin(p)+.22*np.sin(p*1.004)+.22*np.sin(p*.996)+.13*np.sin(2*p));attack=.065
    else:raise ValueError(kind)
    return (v*env(t,attack,min(.11,dur*.22))).astype(np.float32)
def noise(rng,seconds,low=None,high=None):
    t=timeline(seconds);n=rng.normal(0,1,len(t))
    if low and high:sos=butter(2,[low,high],fs=RATE,btype="bandpass",output="sos")
    elif low:sos=butter(2,low,fs=RATE,btype="highpass",output="sos")
    elif high:sos=butter(2,high,fs=RATE,btype="lowpass",output="sos")
    else:sos=None
    if sos is not None:n=sosfilt(sos,n)
    return t,n
def percussion(kind,rng):
    if kind=="kick":
        t=timeline(.26);p=2*np.pi*(48*t+86*.036*(1-np.exp(-t/.036)))
        a=np.sin(p)*np.exp(-t*14)+.055*rng.normal(size=len(t))*np.exp(-t*90)
    elif kind in ("snare","clap"):
        t,n=noise(rng,.19,900,8000);g=np.exp(-t*23)
        if kind=="clap":g+=.7*np.exp(-np.maximum(0,t-.012)*29)*(t>=.012)+.55*np.exp(-np.maximum(0,t-.024)*30)*(t>=.024)
        a=.66*n*g+.18*np.sin(2*np.pi*195*t)*np.exp(-t*24)
    elif kind in ("hat","shaker"):
        t,n=noise(rng,.085 if kind=="hat" else .12,4700,13500)
        a=n*np.exp(-t*(64 if kind=="hat" else 30))
    elif kind=="tom":
        t=timeline(.24);p=2*np.pi*(87*t+80*.045*(1-np.exp(-t/.045)));a=.8*np.sin(p)*np.exp(-t*13)+.1*np.sin(p*2.3)*np.exp(-t*18)
    elif kind=="bongo":
        t=timeline(.15);p=2*np.pi*(180*t+94*.025*(1-np.exp(-t/.025)));a=.7*np.sin(p)*np.exp(-t*25)+.24*np.sin(p*2.18)*np.exp(-t*35)
    elif kind=="crash":
        t,n=noise(rng,.63,2300,14500);a=n*np.exp(-t*6.5)
    else:raise ValueError(kind)
    return (a*env(t,.002,min(.03,t[-1]/4))).astype(np.float32)
def render(spec):
    rng=np.random.default_rng(spec["seed"]);beat=60/spec["bpm"];count=round(16*4*beat*RATE)
    music=np.zeros((count,2),np.float32);room=np.zeros_like(music)
    def add(data,start,gain,pan=0,fx=0):
        i=int(round(start*beat*RATE))%count
        p=np.array([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)],np.float32)
        a=data[:,None]*gain*p;end=min(len(a),count-i)
        music[i:i+end]+=a[:end]
        if end<len(a):music[:len(a)-end]+=a[end:]
        if fx:
            room[i:i+end]+=a[:end]*fx
            if end<len(a):room[:len(a)-end]+=a[end:]*fx
    def note(deg,octave=0):return spec["root"]+spec["scale"][deg%7]+12*(deg//7+octave)
    def chord(deg):return [note(deg),note(deg+2),note(deg+4)]
    def put(n,kind,bar,pos,length,gain,pan=0,fx=0):add(tone(n,max(.07,length*beat),kind),bar*4+pos,gain,pan,fx)
    drums={k:[percussion(k,rng) for i in range(4)] for k in ("kick","snare","clap","hat","shaker","tom","bongo","crash")}
    def drum(k,bar,pos,gain,pan=0):add(drums[k][int(rng.integers(0,4))],bar*4+pos,gain,pan, .10 if k in ("bongo","clap","tom") else 0)
    for bar in range(16):
        d=spec["chords"][bar%8];tri=chord(d);feel=spec["feel"];b=bar>=8
        # Every world has a unique groove; variation on phrase ends.
        kicks={"forest":[0,1.5,2,3.5],"ice":[0,1,2,3],"fire":[0,.75,1.5,2,3,3.5],"robot":[0,1,2,2.75,3],"castle":[0,1,2,3]}[feel]
        for k in kicks:drum("kick",bar,k,.37 if feel=="fire" else .31)
        for k in (1,3):
            drum("snare" if feel in ("forest","fire") else "clap",bar,k,.21,.03)
            if feel=="castle":drum("clap",bar,k+.016,.10,-.22)
        for k in range(8):
            if feel=="forest":drum("shaker",bar,k*.5,.09 if k%2 else .045,.33 if k%2 else -.30)
            else:drum("hat",bar,k*.5,.085 if k%2 else .045,(-.30 if k%2 else .30))
        if feel=="forest":
            for k in (.75,1.75,2.5,3.75):drum("bongo",bar,k,.145,(-.45 if k<2 else .45))
        if feel=="fire":
            for k in (1.25,2.75,3.75):drum("tom",bar,k,.16,.20)
        if feel=="robot":
            for k in (.25,2.25,3.75):drum("bongo",bar,k,.09,-.26)
        if bar%4==3:
            for k in (3,3.25,3.5,3.75):drum("tom" if feel=="fire" else "snare",bar,k,.10,.2)
        if bar in (0,4,8,12):drum("crash",bar,0,.055,.16)
        # Bass phrasing follows the harmony, not the melody.
        bass_note=note(d,-2)
        if bass_note<35:bass_note+=12
        rhythm={"forest":[(0,.7,0),(1.25,.45,7),(2,.7,0),(3.25,.45,12)],"ice":[(.5,.42,0),(1.5,.42,0),(2.5,.42,7),(3.5,.42,12)],"fire":[(0,.4,0),(.5,.4,0),(1,.4,7),(1.5,.4,0),(2,.45,12),(2.5,.4,0),(3,.4,7),(3.5,.4,0)],"robot":[(0,.32,0),(.75,.32,12),(1.25,.32,7),(1.75,.28,0),(2.5,.4,0),(3,.32,7),(3.5,.32,12)],"castle":[(0,.7,0),(1.25,.6,7),(2,.7,0),(3,.7,12)]}[feel]
        for k,l,off in rhythm:put(bass_note+off,spec["bass"],bar,k,l,.20)
        # Chord pads, stabs and arpeggios occupy different stereo positions.
        for i,n in enumerate(tri):
            put(n-12,"pad",bar,0,3.91,.025 if feel=="fire" else .037,(-.65+i*.65),.22)
        arps=[0,1,2,1,0,2,1,2] if not b else [2,1,0,2,1,2,0,1]
        for k,i in enumerate(arps):
            if feel=="fire" and k%2==0:continue
            arp=spec["arp"];gain=.060 if feel!="ice" else .054
            put(tri[i]+12,arp,bar,k*.5,.42 if arp!="crystal" else .72,gain,(-.54 if k%2==0 else .54),.22)
        if feel in ("fire","castle","robot"):
            for k in (0,1.5,2.5):
                for j,n in enumerate(tri):put(n,"brass" if feel!="robot" else "pixel",bar,k,.32,.045,(-.48+j*.48),.12)
        # Original stage-specific lead; second half answers and broadens motif.
        phrase=spec["motif"][(bar+ (1 if b else 0))%4]
        for k,l,degree in phrase:
            shift=(2 if b and bar%4 in (1,2) else 0)
            n=note(degree+shift,1)
            # Pull select endings toward the current chord in a musical answer.
            if k>=3 and bar%2==1:n=tri[(bar//2)%3]+12
            put(n,spec["lead"],bar,k,l,.115 if feel!="fire" else .12,-.11,.28)
            if b and (k==0 or k==2):
                put(n-12,"wood" if feel in ("forest","castle") else "pluck",bar,k,l*.74,.046,.48,.17)
    # A compact, seamless stereo ambience: circular echoes wrap musical tails.
    for delay,amount in ((.043,.22),(.079,.12),(.126,.078),(.192,.048)):
        k=round(delay*RATE);music+=np.roll(room[:,::-1],k,axis=0)*amount
    # Gentle saturation preserves the drum transients; consistent headroom.
    music=np.tanh(music*1.3)
    peak=float(np.max(np.abs(music)));music*=.89/max(peak,1e-6)
    trim_db={"forest":-1.9,"ice":-1.3,"fire":-3.7,"robot":-2.2,"castle":-1.8}[spec["feel"]]
    music*=10**(trim_db/20)
    rms=float(np.sqrt(np.mean(music**2)));print(spec["name"],spec["bpm"],round(count/RATE,3),"sec, peak",round(float(np.max(np.abs(music))),3),"RMS",round(rms,3))
    return (music*32767).astype("<i2")
def main():
    DEST.mkdir(parents=True,exist_ok=True)
    for s in SCORES:
        pcm=render(s)
        with tempfile.NamedTemporaryFile(suffix=".wav") as f:
            with wave.open(f.name,"wb") as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(RATE);w.writeframes(pcm.tobytes())
            subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",f.name,"-codec:a","libmp3lame","-b:a","96k","-metadata","title="+s["name"],"-metadata","artist=MOVI Original",str(DEST/(s["name"]+".mp3"))],check=True)
if __name__=="__main__":main()
