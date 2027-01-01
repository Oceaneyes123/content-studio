# Evidence and provenance

## Recent high-view explainers

The review retrieved the [Zack D. Films upload table](https://vidiq.com/youtube-stats/channel/@zackdfilms/videos/) and [Kurzgesagt upload table](https://vidiq.com/youtube-stats/channel/@kurzgesagt/videos/) on December 31, 2026. The table below records their December 31 snapshot of public YouTube lifetime views and publication dates in UTC. [A second tracker](https://flashcounts.jp/youtube/videos/l6wc3_g3phc) corroborates the ashtray Short at roughly 15 million views and shows December 24 in Japan time. Use the UTC date to keep the entries comparable.

| YouTube Short | Published (UTC) | Views in vidIQ upload table | Evidence and original scene adaptation |
| --- | --- | ---: | --- |
| [Why Airplane Bathrooms Have Ashtrays](https://www.youtube.com/shorts/l6wc3_g3phc) | Dec 23, 2026 | 15,071,933 | The title pairs a familiar setting with an unexpected fixture. **Mani** opens with a scale at 250 and a jar visibly short of its later fill. The mismatch is readable as an image. [Video statistics](https://vidiq.com/youtube-stats/channel/@zackdfilms/videos/l6wc3_g3phc/) |
| [How The Fake Bounce Trick Works](https://www.youtube.com/shorts/f4maj812xzQ) | Dec 23, 2026 | 10,752,192 | The companion TikTok transcript presents an apparent bounce and explains how a retained grip and simultaneous stomp produce it. **Fan** isolates the direction of the jet and the delayed curtain movement. [Video statistics](https://vidiq.com/youtube-stats/channel/@zackdfilms/videos/f4maj812xzQ/), [companion transcript](https://ttanon.com/@zackdfilms92/video/7722499586119535903) |
| [Why People Agree To Small Favors](https://www.youtube.com/shorts/2n5x7gSqNYE) | Dec 24, 2026 | 6,922,409 | The companion TikTok transcript contrasts the same request with and without a reason. **Cashier** holds framing and the reach trajectory steady while moving the packet. The scene demonstrates physical access and a shopper's individual choice. [Video statistics](https://vidiq.com/youtube-stats/channel/@zackdfilms/videos/2n5x7gSqNYE/), [companion transcript](https://ttanon.com/@zackdfilms92/video/7722870931084823821) |
| [Could You Have Two Hearts?](https://www.youtube.com/shorts/_ak28Nr7JAU) | Dec 7, 2026 | 1,477,455 | The creator's description asks what else would have to change if one bodily condition changed. **Mani** shows what changes when the same jar is tared. The object stays put while the readout and eventual fill level change. [Video statistics](https://vidiq.com/youtube-stats/channel/@kurzgesagt/videos/_ak28Nr7JAU/), [creator description](https://www.youtube.com/watch?v=_ak28Nr7JAU) |

These are observations from titles, a creator description, and companion transcripts. Shot timing, sound-off comprehension, replay continuity, and retention remain unverified. The public counts establish measured reach at a particular snapshot and vary across crawls and trackers. The causes of performance remain unverified. Facebook Reels were inaccessible during planning. These YouTube examples serve as cross-platform editorial references. Facebook and Filipino audience performance remain open questions.

## Repository provenance

The original [cartoon direction](../../../../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/SKILL.md) starts on the physical puzzle. The [Yakult storyboard](../../../../channels/bakit-nga-ba/animation/src/videos/yakult-bottle/PLAN.ts) shows how a familiar object can anchor the proof and payoff. The [weighing story](../../../../skills/scriptwriting/storytelling/bnb-3d-scriptwriting/example.md) supplied Mani's fictional setup. The [3D direction](../../../../channels/bnb-3d/skills/bnb-3d-animation/SKILL.md) calls for grounded reach, clear eyelines, and recognizable local staging. For that channel only, use the [caption guidance](../../../../channels/bnb-3d/skills/bnb-3d-animation/references/CAPTIONS.md) for captioned adaptations.

The geometry, wrapper, sets, and movement were authored for this skill. All scene assets are procedural and Three.js is provided by the workshop host. Private Creative Taste and first-view audience comprehension were unavailable.

## Prototype review

[Phone contact sheet](phone-proof.jpg) with source frames at 270 × 480. The revised sequence separates the scale diagram from its reaction shots, follows the cashier packet through a held basket landing, and draws higher-contrast airflow through the fan's oscillation.

The workshop linter and 5 of 5 evals passed. Chromium at 360 × 640 and 270 × 480 returned exact repeat-seek pixels, zero console errors, and zero external asset requests. The minimum sampled nonblank ratio was 0.6831. Reported draw calls are maxima at the browser review's sampled times.

| Scene | Max sampled WebGL draw calls | Retained geometries | Retained textures |
| --- | ---: | ---: | ---: |
| Mani | 429 | 77 | 1 |
| Cashier | 325 | 45 | 1 |
| Fan | 199 | 25 | 1 |
| Turnaround | 342 | 54 | 1 |

The contract compares metadata and cameras forward and backward at every 30 fps sample. It independently counts the visible pieces within the cutaway jar, checks the packet's authored grip marker against the solved hand, projects checkout payoff bounds, tests landing and cabinet clearance, and checks the cloth's seam position and velocity. A three-quarter phone shot also shows grip and landing.

The final checkout pass samples the movement and comparison at 120 Hz. At 270 × 480, the rightmost projected bounds during comparison were x=211.1 for the wrapper and x=220.1 for the display, inside the x=226.8 evidence boundary. At 360 × 640, the corresponding bounds were x=281.5 and x=293.5, inside x=302.4. Conservative wrapper and wire bounds stayed disjoint throughout transfer and landing. The packet is centered above the opening at 7.32 s and lands at 7.75 s, leaving the 1.10 s payoff.
