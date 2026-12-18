"""Build Tito Boy's review mix with the studio VCSL cache and a frame-locked voice master."""
from pathlib import Path
import json
import hashlib
from urllib.request import urlopen
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from math import gcd

root = Path(__file__).resolve().parents[3]
take = root.parents[2] / "productions/bnb-3d/01-tito-boy-videoke/jesse-tenga"
cache = root / "out/vcsl"
voice, sr = sf.read(take / "narration.wav")
assert sr == 48000
bed = np.zeros_like(voice)
fx = np.zeros_like(voice)
rng = np.random.default_rng(53)
bank = {}
cache.mkdir(parents=True, exist_ok=True)
(root / "public/tito-boy").mkdir(parents=True, exist_ok=True)
for row in json.loads(Path(__file__).with_name("samples.json").read_text()):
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

# Short syncopated answers, leaving the recognition, the shrug and the basket dry.
chords = [(48,64,67,72),(45,60,64,69),(41,60,65,69),(43,59,62,67)]
for start,end,beat,volume in [(0,4.35,.52,.9),(7.26,18.38,.47,1),(18.7,23.45,.57,.75),
 (26.64,30.63,.54,.56),(33.9,43.35,.52,.83),(44,48.6,.57,.55),(49.78,54.75,.47,.66),
 (56.48,59.66,.51,.68),(62.9,79,.74,.48),(80.66,84.31,.46,1)]:
    for j,t in enumerate(np.arange(start,end,beat)):
        c=chords[(j//4)%4]
        if j%2==0:
            note(t,c[0],min(end-t,.8),volume*.095)
            hit(t,'Cajon',.058*volume,.92,bed)
        if t+.24<end:
            note(t+.08,c[[2,3,1,2,3,2,1,2][j%8]],min(.57,end-t-.08),.083*volume)
            if j%2 and start!=62.9:
                note(t+.12,c[1],.36,.057*volume)
                hit(t+.15,'Shaker, Small',.052*volume,1,bed)
for t in [.47,1.04,3.32,7.65,8.19,33.19,81.25,81.79,89.63]:
    hit(t,'Woodblock',.094,.72)
    rub(t,.11,160,1700,.016)
for t in [4.54,4.76,20.76]:
    tone(t,111,.166,.047)
for t in [10.63,11.55,13.04,37.01,45.12,50.97,85.81,86.46]:
    rub(t,.38,380,3400,.015)
for t in [12.76,14.19,19.26,26.19,37.74,39.24,40,40.44,42.58,48.74,52.13,53.12,54.05,61.35,87.61,89.46]:
    hit(t,'Claves',.108,1 if t<38 else .79)
    tone(t,470,.07,.038,-2300)
rub(12.76,2.03,82,302,.008)
for t in [12.83,20.72,26.18,32.96]:
    hit(t,'Finger Cymbals',.056,1.25)
tone(20.76,880,.15,.046)
tone(20.91,1175,.17,.042)
for t in [23.68,26.74,28.51,34.34,57.1,65.18,68.95,71.18,74.34,77.4]:
    tone(t,394,.49,.028,76)
    tone(t,788,.47,.012,155)
    if t in [34.34,71.18,74.34]:
        tone(t,197,.53,.044,38)
rub(44,.41,540,3000,.009)
rub(46.1,.56,185,2630,.011)
for t in [49.82,53.14,54.08]:
    for j in range(3):
        tone(t+j*.134,385-26*j,.116,.018,-650)
        rub(t+j*.134,.13,680,3600,.006)
rub(86.46,.39,380,1900,.012)
hit(87.23,'Guiro',.047,1.3)
note(89.51,72,.42,.09)
note(89.55,76,.38,.068)
mix=voice+1.18*bed+1.45*fx
mix*=min(1,.94/np.max(abs(mix)))
sf.write(root/'public/tito-boy/mix.wav',mix,sr)
print('RMS dB', [round(10*np.log10(np.mean(a*a)),1) for a in (voice,bed,fx,mix)])


