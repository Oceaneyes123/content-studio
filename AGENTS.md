<!-- CODEGRAPH_START -->
## CodeGraph

If the repository root contains `.codegraph/`, use `codegraph_explore` or `codegraph explore` before text search or file reads for code discovery. Skip CodeGraph when the index is absent.
<!-- CODEGRAPH_END -->

## Workspace

- Work in the existing checkout. Flag overlapping changes and preserve unrelated files. Commit or push only when explicitly requested.
- Apply Ponytail principles to code and Caveman to chat. Prefer the smallest complete change and run a focused check for non-trivial logic.
- Use `skills/scriptwriting/` for all channels. Keep source checks, visual notes, and production directions outside the spoken section.
- At the start of creative work, read the channel’s current Creative Taste brief. Whenever the owner explicitly approves, rejects or corrects a reusable creative choice, capture it promptly and verify the receipt using the [active feedback protocol](docs/CREATIVE_FEEDBACK.md). If the real dashboard is unavailable, return a private pending-import packet rather than claiming a save. During creative QA, run the configured regression checks using actual evaluated camera samples; report unverified or deliberately exempt shots separately.
- Use the [skill catalog](skills/README.md) to find the channel's scriptwriting, storyboarding, or animation skill.
- Keep each episode in `productions/<channel>/<episode>/`. Use the approved script and an explicit reference voice for Colab. Preview voice and pacing before rendering the final narration.
- Generate timing from the exact final narration WAV. Listen against the script and review flagged words and timestamps before animation. Regenerate timing after audio edits that change the master.
- Keep renderer, art direction, scene authoring, and platform delivery under the appropriate channel. Keep shared timing in seconds and convert to frames inside the renderer.

## Dashboard

- Build the local production hub in `dashboard/`. It owns ideas, channel profiles, production records and handoff contracts. External engines own storyboards, visual direction, animation, rendering and visual QA.
- Use strict TypeScript, feature-local forms, Zod at mutation boundaries, and Prisma transactions for related changes and audit entries. Store media on disk. Keep secrets and executable automation out of registry notes and activity logs.
- Preserve explicit script, audio and alignment version references when implementing later phases. Follow [workflow stages](docs/WORKFLOW_CONTRACT.md), the [package draft](docs/PRODUCTION_PACKAGE_SCHEMA.md), and the [engine boundary](docs/ENGINE_INTEGRATION.md).
- Apply migrations on an isolated database, run `npm run lint`, `npm run typecheck` and `npm test`, then build and run `npm run test:e2e` for changed browser workflows. Review desktop and mobile when changing the shell or layout.
- Done means the normal user flow works with persisted records, validation and actionable errors. Record verification and remaining phase boundaries in [implementation status](docs/IMPLEMENTATION_STATUS.md).
