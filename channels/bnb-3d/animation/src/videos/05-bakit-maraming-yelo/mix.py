"""Mix the locked narration with Sound recordings and mux the first render."""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

RATE = 48000
ROOT = Path(__file__).resolve().parents[3]
PUBLIC_AUDIO = "fast-food-ice/mix-with-music.wav"


def load_audio(path):
    samples, rate = sf.read(path, always_2d=True)
    if rate != RATE:
        raise ValueError(f"{path.name} must be at {RATE} Hz.")
    return samples


def rms(samples):
    return np.sqrt(np.mean(samples ** 2))


def gain(db):
    return 10 ** (db / 20)


def fade(samples, attack, release):
    a = min(round(RATE * attack), len(samples) // 2)
    r = min(round(RATE * release), len(samples) // 2)
    if a:
        samples[:a] *= np.linspace(0, 1, a)[:, None]
    if r:
        samples[-r:] *= np.linspace(1, 0, r)[:, None]


def sidechain(voice):
    # Extend the duck around speech so consonants stay above the piano.
    block = 480
    power = np.pad(voice[:, 0] ** 2, (0, -len(voice) % block))
    level = np.sqrt(np.mean(power.reshape(-1, block), axis=1))
    activity = np.clip((level - 0.012) / 0.06, 0, 1)
    activity = uniform_filter1d(maximum_filter1d(activity, size=13), size=17)
    return np.repeat(gain(-2.7 * activity), block)[:len(voice), None]


def build_mix(episode):
    sound = episode / "sound"
    sheet = json.loads((sound / "cues.json").read_text(encoding="utf-8"))
    voice = load_audio(episode / "jesse/narration.wav")
    bed = load_audio(sound / sheet["music"])
    if len(bed) < len(voice):
        raise ValueError("Music must reach the end of the locked narration.")
    bed = bed[:len(voice)]
    bed = sosfilt(butter(2, 75, fs=RATE, btype="highpass", output="sos"), bed, axis=0)
    bed *= gain(-26.5) / rms(bed)
    bed *= sidechain(voice)
    fade(bed, 0.10, 0.29)

    recorded = load_audio(sound / sheet["foley"]).mean(axis=1, keepdims=True)
    recorded = sosfilt(butter(2, 100, fs=RATE, btype="highpass", output="sos"), recorded, axis=0)
    foley = np.zeros_like(bed)
    for name, time, target, pan, speed in sheet["cues"]:
        start, end = (round(t * RATE) for t in sheet["clips"][name])
        rate = round(100 / speed)
        clip = resample_poly(recorded[start:end], rate, 100, axis=0)
        fade(clip, 0.006, 0.055)
        level = rms(clip)
        if level < gain(-76):
            raise ValueError(f"Foley clip {name} at {time}s is effectively silent.")
        clip *= min(gain(target) / level, gain(-8) / np.max(np.abs(clip)))
        gains = np.sqrt(1 + np.array([-pan, pan]))
        dest = round(time * RATE)
        if dest < 0 or dest + len(clip) > len(foley):
            raise ValueError(f"Foley clip {name} at {time}s falls outside the episode.")
        foley[dest:dest + len(clip)] += clip * gains

    final = voice + bed + foley
    peak = np.max(np.abs(final))
    master_gain = min(1, gain(-1) / peak)
    final *= master_gain
    for name, stem in [("Narration", voice), ("Music", bed), ("Foley", foley), ("Final", final)]:
        print(f"{name}: {20 * np.log10(rms(stem)):.1f} dBFS RMS, "
              f"{20 * np.log10(np.max(np.abs(stem))):.1f} dBFS peak")
    print(f"Master trim: {20 * np.log10(master_gain):.2f} dB")
    return final


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", type=Path)
    episode = parser.parse_args().episode.resolve()
    original = episode / "FAST-FOOD-ICE-FIRST-RENDER.mp4"
    output = episode / "FAST-FOOD-ICE-MUSIC-AND-FOLEY.mp4"
    if output.exists():
        raise FileExistsError(output)
    mix = build_mix(episode)
    wav_path = ROOT / "public" / PUBLIC_AUDIO
    sf.write(wav_path, mix, RATE, subtype="PCM_24")
    props = json.loads((episode / "jesse/render-props.json").read_text(encoding="utf-8"))
    (episode / "sound/render-props.json").write_text(
        json.dumps({**props, "audio": PUBLIC_AUDIO}, indent=2) + "\n", encoding="utf-8")
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-n", "-i", str(original),
        "-i", str(wav_path), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(output),
    ], check=True)
    print(output)


if __name__ == "__main__":
    main()
