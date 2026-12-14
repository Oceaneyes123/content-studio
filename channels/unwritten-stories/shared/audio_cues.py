import json
from pathlib import Path
import numpy as np

RATE=48000

def cues(path,duration):
    result={}
    for row in json.loads(Path(path).read_text()):
        key,t=row['id'],row['time']
        if not key or key in result or not 0<=t<duration:
            raise ValueError(row)
        result[key]=t
    return result

class Mix:
    def __init__(self,duration):
        self.buses={k:np.zeros((round(duration*RATE),2),np.float32) for k in
                    ('narration','dialogue','music','ambience','foley','effects')}

    def place(self,bus,at,signal,pan=0,distance=1,reflection=0,occluded=False):
        i=round(at*RATE)
        if i<0 or i+len(signal)>len(self.buses[bus]) or abs(pan)>1:
            raise ValueError((bus,at,pan))
        if occluded:
            signal=np.convolve(signal,np.ones(28)/45,'same')
        for delay,gain in [(0,1),(.043,reflection),(.089,reflection*.5)]:
            if not gain: continue
            j=i+round(delay*RATE)
            dest=self.buses[bus][j:j+len(signal)]
            dest+=signal[:len(dest),None]*np.sqrt([1-pan,1+pan])*gain/max(distance,1)

    def master(self):
        b=self.buses
        voice=b['narration']+b['dialogue']
        peaks=np.maximum.reduceat(abs(voice).max(axis=1),np.arange(0,len(voice),480))
        env=np.convolve(np.pad(np.minimum(1,peaks*16),(10,10)),np.ones(21)/21,'valid')
        duck=1-.52*np.repeat(env,480)[:len(voice),None]
        return voice+b['effects']+b['foley']+(b['music']+b['ambience'])*duck
