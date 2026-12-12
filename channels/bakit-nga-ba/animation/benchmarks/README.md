# Studio benchmark

Candidate frames captured in Chromium with software WebGL at 432 × 768. Review before promoting them as art references. The scene source is src/benchmarks/episode.tsx. The first frame samples nod recovery, the second catches the reaction and the third samples settled acting. The first run used the default pose. The second enabled performance and the listen gesture.

| Frame | First render (ms) | Second render (ms) | Mean absolute RGB difference |
|---|---:|---:|---:|
| 24 | 18691 | 19454 | 0.00542 |
| 74 | 19454 | 21364 | 0.00500 |
| 154 | 18899 | 21375 | 0.00457 |

Each frame recorded 63 renderer calls over all passes, 3802 triangles, 12 geometries and 28 textures. Peak Node RSS was 1591204 and 1053784 KiB respectively. Browser memory and GPU allocation bytes were not measured. Time includes Chromium still setup and capture. Two runs on shared compute cannot establish a speed trend.

Run npm run benchmark from animation. Compare the generated folder with python3 scripts/compare_frames.py benchmarks/candidate out/bench-EXAMPLE out/review. This requires Pillow and NumPy. Use a separate output folder. Inspect every difference image and the exposure and contrast values in review.json even when the mean error is small. Preserve vetted frames when recording a new run.
