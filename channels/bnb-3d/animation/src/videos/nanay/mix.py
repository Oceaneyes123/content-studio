"""Build Nanay's review mix with the studio VCSL cache and a frame-locked voice master."""
from pathlib import Path
import json
import hashlib
from urllib.request import urlopen
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from math import gcd

root = Path(__file__).resolve().parents[3]
take = root.parents[2] / "productions/bnb-3d/02-ang-kanin-ni-nanay/jesse-tira"
cache = root / "out/vcsl"
voice, sr = sf.read(take / "narration.wav")
assert sr == 48000
bed = np.zeros_like(voice)
fx = np.zeros_like(voice)
rng = np.random.default_rng(53)
bank = {}
cache.mkdir(parents=True, exist_ok=True)
(root / "public/nanay").mkdir(parents=True, exist_ok=True)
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
for start,end,step in [(0,5.7,.48),(8.7,21,.52),(25.1,34,.43),(37.6,41,.44),(43.2,50,.41),(61.4,68,.42),(71,82,.58),(87.34,96,.47)]:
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
for i,t in enumerate([.58,3.45,4.1,4.8,13.7,16.85,18.66,20.3,23,34.9,36,45.2,46.6,48,48.4,48.8,53.3,64.6,65.7,66.4,66.8,67.1,68.15,87.9,90.6,91.4,92.2]):
    hit(t,'Woodblock',.085,.81+i%3*.13)
    tone(t,1150+180*(i%3),.085,.021)
for t in [29.6,35.4,36.4,47,49.5,56.6,57,59.15,60.88]:
    rub(t,.13,1700,5200,.013)
for t in [6.4,10,22.6,33,39,39.6,51,55.45,56.18,69.8,94.6,99.6]:
    rub(t,.38,290,3200,.015)
for i,t in enumerate([16.7,18.45,20.1,25.6,26.1,71.2,72.27,101.27,101.65]):
    note(t,[62,66,69,69,73,66,62,69,74][i],.66,.12)
mix=voice+1.48*bed+2.45*fx
mix*=min(1,.94/np.max(abs(mix)))
sf.write(root/'public/nanay/mix.wav',mix,sr)
print('RMS dB', [round(10*np.log10(np.mean(a*a)),1) for a in (voice,bed,fx,mix)])




