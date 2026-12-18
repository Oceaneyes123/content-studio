"""Build Spaghetti's review mix with the studio VCSL cache and a frame-locked voice master."""
from pathlib import Path
import json
import hashlib
from urllib.request import urlopen
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from math import gcd

root = Path(__file__).resolve().parents[3]
take = root.parents[2] / "productions/bnb-3d/03-jollibee-spaghetti/jesse"
cache = root / "out/vcsl"
voice, sr = sf.read(take / "narration.wav")
assert sr == 48000
bed = np.zeros_like(voice)
fx = np.zeros_like(voice)
rng = np.random.default_rng(53)
bank = {}
cache.mkdir(parents=True, exist_ok=True)
(root / "public/spaghetti").mkdir(parents=True, exist_ok=True)
for row in json.loads((root / "src/videos/tito-boy/samples.json").read_text()):
    path = cache / row["file"]
    if not path.exists():
        with urlopen(row["source"], timeout=45) as response:
            data = response.read()
        if hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest() != path.stem:
            raise ValueError(f"Unexpected VCSL sample {path.name}")
        path.write_bytes(data)
    a, rate = sf.read(cache / row["file"])
    if a.ndim == 2:
        a = a.mean(axis=1)
    d = gcd(rate, sr)
    a = resample_poly(a, sr//d, rate//d)
    a = a[np.argmax(abs(a) > .015 * max(abs(a))):]
    bank.setdefault(row["group"], []).append(a / max(abs(a)))

def put(at, a, gain, track=fx):
    i = round(at * sr)
    a = a[:len(track)-i]
    track[i:i+len(a)] += gain*a

def note(at, midi, length, gain):
    octv = max(0, min(3, round((midi-36)/12)))
    sample = bank['Soft Piano'][octv]
    x = np.arange(int(sr*length))/sr
    raw = np.interp(x*sr*2**((midi-36-octv*12)/12), np.arange(len(sample)), sample, right=0)
    put(at, raw*np.exp(-2*x/length)*np.minimum(1,(length-x)*14),gain,bed)

def hit(at, name, gain, speed=1, track=fx):
    a = bank[name][0]
    put(at, np.interp(np.arange(0,len(a),speed),np.arange(len(a)),a),gain,track)

def tone(at,f,d,g,slide=0):
    x = np.arange(round(sr*d))/sr
    put(at,np.sin(2*np.pi*x*(f+slide*x/2))*np.sin(np.pi*x/d)**1.4,g)

def rub(at,d,lo,hi,g):
    x = np.arange(round(sr*d))/sr
    a = sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.normal(size=len(x)))
    put(at,a/np.std(a)*np.sin(np.pi*x/d)**2,g)


# Picked nylon-like pulses answer the piano.
for start,end,step in [(0,3.1,.41),(5.98,15.3,.47),(18.88,24,.41),(25.9,30,.39),(30.36,43,.47),(44.1,52,.51),(55.1,61.3,.63),(64,68.8,.48),(70.2,75,.39),(77,82,.47)]:
    for i,t in enumerate(np.arange(start,end-.4,step)):
        chord=[(50,62,66,69),(47,62,66,71),(43,59,62,69),(45,61,64,69)][i//4%4]
        if i%2==0:
            note(t,chord[0],.68,.084)
            hit(t,'Cajon',.05,.86,bed)
        else:
            hit(t,'Shaker, Small',.04,1,bed)
        freq=440*2**((chord[1+i%3]-69)/12)
        x=np.arange(int(.38*sr))/sr
        put(t,.027*np.exp(-12*x)*sum(np.sin(2*np.pi*x*freq*h)/h**1.6 for h in range(1,6)),1,bed)
        if i%4==3: note(t+.13,chord[3],.52,.083)

for t in [.45,2.38,8.4,18.93,23.25,26.54,28.45,38.7,41.9,47.83,51.73,57.5,61.95,67.5,68,72.5,72.78,73.06,74.8,90.4,97.02]:
    hit(t,'Woodblock',.056,.8+.1*(t%3))
    tone(t,920,.081,.013)
for t in [5.59,11.38,15.43,24.98,30.36,35.7,45.9,53.3,58,65.05,69.56,71.47,79.41,87.85]:
    rub(t,.44,220,1950,.013)
for t in [36.32,36.68,78.15,78.5]:
    for f in [391,493]:tone(t,f,.21,.016,-32)
for t in [97.23,97.53]:tone(t,710,.15,.022,740)
for i,t in enumerate([15.9,17,23.28,48.7,51.35,53.45,62.95,69.88,71.45,75.95,82.4,83.85,85.2,86.72,88.21,90,91.7,93.28,98.26,99.82,101.79]):
    n=[62,69,78,69,66,62,59,74,69,74,66,69,73,74,69,66,62,59,66,69,74][i]
    note(t,n,1.62,.118)
    note(t,n-12,1.5,.066)
mix=voice+1.48*bed+2.45*fx
mix*=min(1,.94/np.max(abs(mix)))
sf.write(root/'public/spaghetti/mix.wav',mix,sr)
print('RMS dB', [round(10*np.log10(np.mean(a*a)),1) for a in (voice,bed,fx,mix)])




