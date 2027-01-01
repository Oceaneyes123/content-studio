# Content Studio

Content Studio is a local dashboard for ideas, channel profiles and production progress. Register existing animation repositories for manual handoff. The source projects and episode folders stay where they are.

## Run the dashboard

Use Node.js 22.12+ or 24 LTS. From this directory:

```powershell
cd dashboard
npm ci
npm run db:migrate
npm run db:seed
npm run dev -- --port 4310
```

Open [Content Studio](http://127.0.0.1:4310). The optional seed adds six editable example channels. New ideas, productions and manual stage changes persist in `dashboard/content-studio.sqlite`. Set `CONTENT_STUDIO_DB` to an absolute path before migration and launch to use a different SQLite file.

For a production build, run `npm run build` followed by `npm run start -- --port 4310`. The app binds to loopback. To reach it over your private network, use an authenticated proxy such as Tailscale Serve. Treat anyone with app access as a workspace operator.

Run `npm run lint`, `npm run typecheck`, and `npm test` from `dashboard/`. After building, install Chromium with `npx playwright install chromium` and run `npm run test:e2e`. Browser tests migrate a separate SQLite database and run on port 4311.

See the [implementation status](docs/IMPLEMENTATION_STATUS.md), [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), and [troubleshooting](docs/TROUBLESHOOTING.md).

## Existing narration workflow

Write and review scripts in one shared workflow. Render approved narration on Colab, align the final WAV, then send it and its timing files to the channel’s animation project.

The [skill catalog](skills/README.md) lists the renamed local skills from both source projects. The [voice-cloning guide](voice/README.md) covers reference setup, pronunciation, Colab previews, and timing review.

## Script to timing

1. Create `productions/<channel>/<episode>/SCRIPT.md`. Use `## Narration` or `## Salaysay` for spoken text. Keep research and visual notes in separate sections. Plain spoken-text files also work.
2. Preview the selected voice on Colab, then render the full `narration.wav`. The runner stores the batch WAVs and a resumable manifest beside it, plus a [local CPU join QA report and flagged-section review WAV](voice/README.md#automatic-cpu-join-qa).
3. Align the final narration WAV. The join report refreshes with near-join word mismatch hints. Listen through the result and review script mismatches, word boundaries, and subtitle breaks before using the timing in animation.

Run from the studio root with Python 3.12+ and an authenticated `colab` CLI. On Windows the runner can call the CLI through WSL. The alignment command uses a local multilingual Whisper model on CPU.

```powershell
python -m pip install -r voice/colab/requirements.txt -r alignment/requirements.txt
python -m voice.colab.render_narration_colab --list-voices

$episode = 'productions/bakit-nga-ba/my-episode'
$voice = 'voice/voice-profiles/bakit-nga-ba/reid.json'
python -m voice.colab.render_narration_colab "$episode/SCRIPT.md" --profile $voice --preview
python -m voice.colab.render_narration_colab "$episode/SCRIPT.md" --profile $voice
python -m alignment.align_narration --script "$episode/SCRIPT.md" --audio "$episode/narration.wav" --language tl
```

The preview saves `narration_batches/batch_001.wav`. Add `--dry-run` to the Colab command to check its script and batches locally. English timing uses `--language en`. See the [voice catalog](voice/voice-profiles/README.md) for channel references and the [timing handoff](alignment/README.md) for review and replay.

## Source project findings

| Source | Script and voice | Timing and animation |
| --- | --- | --- |
| [Untold Stories](../untold-stories/) | Spoken prose in `video/*/script.md`. The current Colab runner produces resumable VoxCPM2 batches. Recent story narration uses `narrator_clean.wav`. | The batch timing tool offsets Whisper results by batch duration and a configured gap. The studio reads the delivered master to capture real pauses and edits. HyperFrames compositions stay with [Unwritten Stories](channels/unwritten-stories/README.md). |
| [claude-animated](../claude-animated/) | Filipino Shorts keep spoken text under `## Salaysay`. Recent Colab renders use VoiceStudio’s Reid clone. | Episode scripts align words against the stitched WAV and review mismatches before scenes use `words.json`. Three.js, Remotion and the vertical cartoon style stay with [Bakit Nga Ba](channels/bakit-nga-ba/README.md). |

The studio ports the current Untold Stories Colab runner and applies the final-WAV timing approach from claude-animated to both channels. `channels/the-money-trap/` and `channels/chessmate/` are ready for their own animation workflows.

## Creative taste memory (pilot)

Open **Channels → select a channel → Creative taste** to record a human-approved or rejected creative decision: category, reason, actionable future guidance, and optional before/after reference paths or URLs. Reference media stays with its source production; this pilot does not upload or render it. Edit incorrect cards, or archive outdated ones without deleting history.

Filter by category and copy the **Reusable creative brief** into any AI assistant, animation tool, or human design handoff. The brief includes only active decisions for that channel, and preserves the explicit approval/rejection and reference pointers. Conflicting preferences require human review. For active capture, see the [tool-independent feedback protocol](docs/CREATIVE_FEEDBACK.md): the private, gitignored `creative-feedback/<channel-id>.md` document is the single source of truth. Local sessions can record explicit decisions as they receive them, get a saved receipt, and read the latest brief at session start, without SQLite. Chat-only tools can hand off a JSON packet for import. Explicit continuous-camera preferences can enable a measured creative regression check before review; see the same protocol for camera trace export and the check command. The studio does not monitor other applications or automatically modify animation engines, approve assets or invoke AI.
