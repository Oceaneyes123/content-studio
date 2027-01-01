---
name: unwritten-stories
description: Plan an AI production week, review YouTube performance or guide an Unwritten Stories episode from English 2nd-person "What If" scriptwriting through narration, timing, visual direction, storyboarding, HyperFrames, sound and independent quality review. Use for scheduling, handoffs, resuming an episode or deciding what comes next. For an isolated craft task, use the corresponding specialist directly.
---

# Unwritten Stories

## Standalone workflow

Use the stages below directly when specialist files or worksheets are unavailable. For each stage record input version, decision, output, evidence and unresolved questions. Start a new story with one impossible rule, one benefit and one accumulating cost. Write in second-person present tense. Show the contradiction within 15 seconds, let the viewer anticipate a test, then make the final choice pay off a visible clue. Keep narration separate from the rule ledger and shot directions.

For each shot record time, spoken range, action, viewpoint, clue visibility, prop owner, sound event and outgoing state. Check against the exact approved recording, then review the animatic muted and the final mix at normal speed. Reopen downstream work after source changes. Linked project paths are optional aids. Require actual source versions for continuation and actual playback for release claims.

When present, consult the [channel workflow](../../../channels/unwritten-stories/README.md) and [handoff rules](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/handoffs.md). Use the current specialist and worksheet if available. Keep the conversation focused on the decision in front of the user.

## Start or resume

- Identify the requested outcome and stopping point. For a walkthrough, explain the path and current decision without creating files. For production, do the authorized work and present the result. A pitch, preview or review request ends there.
- Use the episode named in the request or established in context. Inspect notes, approvals and actual files under `productions/unwritten-stories/<episode>/` before asking for information. If several episodes fit, ask which one. Distinguish shared character studies from approved episode assets.
- For a fresh start with no premise, ask whether the user has a story in mind or wants `"What If You..."` pitches. With a premise, start the blueprint. With a supplied script, preserve their words and start with the requested review or next handoff.
- For a continuation, identify the last valid handoff and earliest missing or stale input required for the requested work. A file's presence does not establish approval. Reuse explicit decisions and authorizations. For a targeted change or audit, stay within scope and report dependencies that limit verification.

For numbered episodes, resolve the existing folder by its numeric prefix and read IDEA.md when present. Treat its hook, rank, runtime and ending as proposals. Carry its open question into development and check for a later approved script before making changes.

For idea research, ranking, packaging or plot development, follow the [pitch and story tests](../../../skills/scriptwriting/storytelling/unwritten-stories-scriptwriting/reference.md). For a thumbnail alone, use [visual direction](../../../channels/unwritten-stories/skills/unwritten-stories-visual-direction/SKILL.md) with the actual episode and the requested title. Flag mismatches and ground the image in confirmed story facts.

## Plan a YouTube production week

- Default to standalone 2nd-person (`"You"`) present-tense `"What If"` animated stories (`1,200–2,000 words` / `8–12 min` default; `800–1,100 words` for rapid pilots; `2,500–4,500 words` for flagship epics when requested) built on a countable rule economy and an emotional relationship underneath the premise. Default titles to `< 65 characters` (`What If [Extreme Concrete Premise] + [1–2 ALL-CAPS Conflict Words]?`, never spoiling Act 2). Vary the premise engine across consecutive releases (hidden social system, extreme bargain, physical constraint, escalating ability, survival countdown, moral inversion). Keep the emotional payoff honest in the packaging.
- For backlog reviews, check the latest script, timing and export before relying on a pitch or schedule. Give a release order and a separate development priority. For each story identify the strongest beat to keep, the main risk and the smallest useful change. Flag re-recording or render costs. A local export alone cannot confirm publication.
- Write one prediction per release covering who will click, what they expect to see and why they will stay through the first minute. Compare similar uploads at equal ages by traffic source. Separate exposure, clicks and retention. When evidence is sparse, keep the conclusion open. Competitor hits alone cannot justify a genre or cadence change.
- For a channel plan, inspect the backlog and latest comparable story results. Use the [pitch guide](../../../skills/scriptwriting/storytelling/unwritten-stories-scriptwriting/reference.md) to rank audience appeal separately from production readiness. Keep a consistent audience across the batch. Vary the setting, clue and explanation. State one question each release will test.
- Base throughput on AI work and available compute. Separate pitches, scripts, approved audio, review cuts, verified exports and published videos. Estimate from measured production, correction and render times. When unknown, time a representative scene and label the schedule provisional. Never extrapolate a render benchmark to the entire production cycle.
- For a first week without throughput data, try three spaced release slots and one reserve. Adjust to measured results and the requested cadence. Prepare the next title, thumbnail and script during render waits. Bank finished extras, move delayed slots and preserve approval and QA steps. Keep routine work with AI. Planning alone authorizes no production or publication.
- For post-release analysis use the [quality review guidance](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/SKILL.md). Carry one evidence-backed change or explicitly untested hypothesis into the next brief. Keep planning and analytics separate from spoken narration.

## Guide the episode

1. **Develop the story.** Use [scriptwriting](../../../skills/scriptwriting/storytelling/unwritten-stories-scriptwriting/SKILL.md). Establish the cold-open hook, countable rule economy, human anchor, 33%/66% turns, and full-circle payoff. Prepare the blueprint and rule & payoff ledger, then draft and review `SCRIPT.md`. Keep only spoken English in `## Narration`. Separate sources, speaker assignments, pronunciation and directions. Present the script for approval before recording.
2. **Choose the performance.** Use [voice setup](../../../voice/README.md) and [Google Colab](../google-colab/SKILL.md). Confirm an explicit voice reference for each role. Offer available choices if missing. Preview a representative passage with the intended pacing. Link the playable preview and ask for the take or changes. After approval and authorization, produce the narration master, verify it against the script and confirm Colab shutdown.
3. **Review timing.** Follow [alignment](../../../alignment/README.md) on the exact final PCM WAV. Verify the source hashes in `timing.json` and pair it with `timing.srt`. Listen against the script, resolve flagged words, boundaries and subtitle breaks, and record unchecked spans. Use seconds and half-open word ranges. Convert to frames only in the renderer.
4. **Set the look.** Use [visual direction](../../../channels/unwritten-stories/skills/unwritten-stories-visual-direction/SKILL.md) with the [urban-clay-diorama 3D style](../../../stickman-skill-creator/skills/urban-clay-diorama/SKILL.md) adapted to **16:9 widescreen** (soft-matte vinyl/clay PBR, zero black ink outlines, glossy catchlight eyes, tactile diorama sets) unless the user requests a different style. Approve the episode cast separately. Present turnarounds, set geography, palette, lighting and key frames. Test phone readability and premature reveals. Resolve the look before locking shots.
5. **Board and spot sound.** Use [storyboarding](../../../channels/unwritten-stories/skills/unwritten-stories-storyboarding/SKILL.md) with [sound design](../../../channels/unwritten-stories/skills/unwritten-stories-sound-design/SKILL.md). Map shot IDs to reviewed words and seconds, stage actions, eyelines and prop transfers, and mark music, silence, ambience and Foley. Lock event IDs. Present the timed animatic and resolve pacing, geography and reveal order before animation.
6. **Build the picture.** Use [HyperFrames animation](../../../channels/unwritten-stories/skills/unwritten-stories-hyperframes-animation/SKILL.md). Verify blocking, camera, hands, feet, prop ownership and seeking before polishing performance, lighting, graphics and captions. Run channel tests and the composition's HyperFrames check. Show a preview at the requested review point. Render only within the user's authorization.
7. **Finish sound.** Return to sound design with the current picture. Check rights and event timing, retain stems, mix and audition dialogue, effects and music together. Measure and listen to the encoded export. Report masking or sync issues with timestamps.
8. **Review independently.** Use [quality review](../../../channels/unwritten-stories/skills/unwritten-stories-quality-review/SKILL.md) on the exact export against the approved board. Identify the build and timing, inspect cuts and contacts, watch uninterrupted, and check phone and desktop delivery. Separate sampled evidence from complete playback. Report timestamped defects, severity, owner, missing checks and retest results. Withhold release approval for open P0/P1 defects, stale exports or missing mandatory evidence. Keep creative approval separate. End at review unless further action is requested.

## Exceptions and revisions

For an explicitly wordless story, document why speech checks are inapplicable. Use a visual beat sheet and timed animatic in seconds. Keep sound and picture checks. A missing WAV alone does not imply a wordless story.

Preserve approved versions. Record revisions, inputs, hashes, outputs, approvals, observed checks and gaps in existing episode notes. A changed spoken line requires a new performance for the affected passage and fresh alignment of the resulting master. A master edit also invalidates prior timing. Recheck dependent shots, captions and sound. A visual-only fix keeps the approved script, voice and timing intact. Retest affected work and review the new export.

## At each handoff

Tell the user where the episode stands, link the artifact they can inspect, and summarize what passed or remains unverified. Recommend the next action. Ask one concrete question only when a decision, missing input or authorization is needed. Otherwise continue through the authorized scope. Never infer recording, rendering, publishing or sharing permission from a finished worksheet.
