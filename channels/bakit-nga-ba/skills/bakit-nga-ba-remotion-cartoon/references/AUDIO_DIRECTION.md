# Audio Direction & Event-Synced Foley Reference

## 1. Avoiding the 4-Bar Loop Trap
Never repeat an unchanged 4-bar arpeggio across a 45–55 s short (`LRA < 2.0 LU`).
Use this skill's `audio_lib/arrangements.py` (`render_story_score`), which builds 4 evolving sections:
1. **`hook_mystery`** — Sparse, curious pluck motif (no heavy drums).
2. **`workshop_build`** — Walking bass + marimba/rondalla groove + light shaker.
3. **`pre_reveal_drop`** — **Mandatory `0.5–0.9 s` musical dropout** right before the climax/punchline with an upward chime riser.
4. **`payoff`** — Full chordal brass/rondalla celebration + warm kick + percussion.

## 2. Event-Synced Auto-Foley (`events.json` -> `sfx_auto.py`)
Export timestamped visual events from `PLAN.ts` into `shorts/<nn-slug>/events.json` (`[{ "sec": 4.75, "type": "whipPan", "pan": 0.35 }]`).
Supported event types in `audio_lib/sfx_auto.py`:
- `whipPan` — Band-swept air whoosh aligned `-60 ms` across shot cuts.
- `popBadge` — Elastic comic pop for `"!"`, `"?"`, `"✦"` reaction glyphs.
- `metalTap`, `tapeSmooth`, `crankTurn`, `electricSpark`, `chalkWrite`, `crowdCheer` (takes optional `dur`).

## 3. Building & Loudness Targets (`build_mix.py`)
Run the parameterized starter builder:
```powershell
python channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/templates/audio-starter/build_mix.py --ep-dir ../../../productions/bakit-nga-ba/<episode> --slug <slug> --duration 48.0
```
- Sidechain-ducks music (`-9.5 dB`) and foley (`-4.5 dB`) under narration.
- Normalizes to **`-15.0 ± 0.5 LUFS`**, **`True Peak <= -1.0 dBFS`**, and **`LRA >= 3.5 LU`**.
- Writes scoped `shorts/<nn-slug>/public/<slug>/mix.wav` so renders with `PUBLIC_DIR=shorts/<nn-slug>/public` avoid copying unrelated episodes' WAVs.
