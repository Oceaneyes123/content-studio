"""Edit supplied narration, instrumental and Foley WAVs into a Remotion master."""

import argparse
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

RATE = 48000


def read_wav(path):
    samples, rate = sf.read(path, always_2d=True)
    if not len(samples) or samples.shape[1] not in (1, 2) or not np.isfinite(samples).all():
        raise ValueError(f"Expected a nonempty, finite mono or stereo recording: {path}")
    return samples if rate == RATE else resample_poly(samples, RATE, rate, axis=0)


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


def highpass(samples, cutoff):
    return sosfilt(butter(2, cutoff, fs=RATE, btype="highpass", output="sos"), samples, axis=0)


def bed_gain(voice, depth):
    # Extend the duck around speech to protect consonants.
    block = RATE // 100
    power = np.pad(np.mean(voice ** 2, axis=1), (0, -len(voice) % block))
    level = np.sqrt(np.mean(power.reshape(-1, block), axis=1))
    activity = np.clip((level - 0.012) / 0.06, 0, 1)
    activity = uniform_filter1d(maximum_filter1d(activity, size=13), size=17)
    return np.repeat(gain(-depth * activity), block)[:len(voice), None]


def music_track(voice, music, level_db, duck_db):
    if not np.isfinite(level_db) or not np.isfinite(duck_db) or duck_db < 0:
        raise ValueError("Use a finite music level and a nonnegative duck depth.")
    missing = len(voice) - len(music)
    if missing > round(0.05 * RATE):
        raise ValueError("The music bed is short. Fit it to the narration or include intentional silence in the supplied WAV.")
    track = highpass(music[:len(voice)], 75)
    level = rms(track)
    if level < gain(-76):
        raise ValueError("The music bed is effectively silent.")
    track *= gain(level_db) / level
    fade(track, 0.10, 0.29)
    track = np.pad(track, ((0, max(0, missing)), (0, 0)))
    return track * bed_gain(voice, duck_db)


def foley_track(length, recording, clips, cues):
    track = np.zeros((length, 2))
    recording = highpass(recording.mean(axis=1, keepdims=True), 100)
    for name, time, target_db, pan, speed in cues:
        source_start, source_end = clips[name]
        if not np.isfinite([time, target_db, pan, speed, source_start, source_end]).all() or not (
            time >= 0 and -1 <= pan <= 1 and 0.25 <= speed <= 4
        ):
            raise ValueError(f"Invalid time, level, pan, or speed for Foley cue {name}.")
        start, end = (round(t * RATE) for t in (source_start, source_end))
        if not 0 <= start < end <= len(recording):
            raise ValueError(f"Foley clip {name} falls outside its source recording.")
        clip = resample_poly(recording[start:end], round(100 / speed), 100, axis=0)
        fade(clip, 0.006, 0.055)
        level = rms(clip)
        if level < gain(-76):
            raise ValueError(f"Foley clip {name} at {time}s is effectively silent.")
        clip *= min(gain(target_db) / level, gain(-8) / np.max(np.abs(clip)))
        dest = round(time * RATE)
        if dest + len(clip) > length:
            raise ValueError(f"Foley cue {name} at {time}s ends after the narration master.")
        track[dest:dest + len(clip)] += clip * np.sqrt(1 + np.array([-pan, pan]))
    return track


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("narration", type=Path)
    parser.add_argument("cues", type=Path)
    parser.add_argument("output", type=Path, help="New WAV, typically animation/public/<slug>/mix.wav.")
    args = parser.parse_args(argv)
    try:
        if args.output.suffix.lower() != ".wav":
            raise ValueError("The master output must have a .wav extension.")
        sheet = json.loads(args.cues.read_text(encoding="utf-8-sig"))
        voice = read_wav(args.narration)
        bed = np.zeros_like(voice)
        if sheet.get("music"):
            bed = music_track(voice, read_wav(args.cues.parent / sheet["music"]),
                              sheet.get("music_db", -26.5), sheet.get("duck_db", 2.7))
        fx = np.zeros((len(voice), 2))
        if sheet.get("cues"):
            fx = foley_track(len(voice), read_wav(args.cues.parent / sheet["foley"]),
                             sheet["clips"], sheet["cues"])
        mix = voice + bed + fx
        peak = np.max(np.abs(mix))
        trim = min(1, gain(-1) / peak) if peak else 1
        args.output.parent.mkdir(parents=True, exist_ok=True)
        output = args.output.open("xb")
        try:
            with output:
                sf.write(output, mix * trim, RATE, format="WAV", subtype="PCM_24")
        except (OSError, ValueError, sf.LibsndfileError):
            args.output.unlink()
            raise
    except (OSError, ValueError, KeyError, TypeError, sf.LibsndfileError) as error:
        parser.exit(1, f"Mix failed: {error}\n")
    for name, stem in [("Narration", voice), ("Music", bed), ("Foley", fx), ("Master", mix * trim)]:
        level = rms(stem)
        print(f"{name}: {20 * np.log10(level):.1f} dBFS RMS" if level else f"{name}: silent")
    print(f"{args.output} · {len(voice) / RATE:.3f}s · peak trim {20 * np.log10(trim):.2f} dB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
