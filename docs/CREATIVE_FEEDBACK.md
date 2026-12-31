# Active creative feedback handoff

This protocol is independent of the assistant, editor, or rendering engine. It captures explicit owner feedback, not entire conversations, and does not automatically make production changes.

## Every creative work session

1. Before planning an episode or visual design, get the exact channel ID from the Creative Taste page URL (e.g. `unwritten-stories`) or the existing channel context. Then run `npm run taste -- brief <channel-id>` to read its current direction.
2. Whenever the owner explicitly approves, rejects, or corrects a reusable creative choice, record it promptly. Do not wait until the end of a long session or require the owner to repeat clear feedback. Capture the exact short relevant excerpt, a concise reason, future guidance, and reference pointers if known. Do not infer approval from silence, comments by another person, test results, or your own judgment. Ask if the decision, scope, or channel is ambiguous. Do not capture private or unrelated information.
3. Submit a v1 JSON packet to the private channel document using the CLI. Keep the same tool/session/event IDs when retrying; assign a distinct stable event ID for separate decisions from one message. Use real session/event references where available; otherwise generate opaque stable identifiers once. Do not edit or overwrite previous decisions on retry. A correction can be a new decision, followed by owner review/archiving of outdated guidance.
4. Report **saved** only after receiving a `recorded` or `already_recorded` receipt. The receipt includes the channel, feedback ID, document path, status, saved time and archival state. Owner can reload Creative taste, see the exact feedback and provenance, and edit/archive it. Archived feedback remains excluded from new briefs. If conflicting preferences remain, ask the owner.

Example packet (fictional data):
```json
{
  "version": 1,
  "channelId": "unwritten-stories",
  "sourceTool": "design-assistant",
  "sourceSession": "review-example-01",
  "sourceEvent": "decision-03",
  "ownerExcerpt": "The hallway feels too flat; keep more depth.",
  "feedback": {
    "category": "Environment",
    "decision": "REJECTED",
    "title": "Flat hallway staging",
    "reason": "The owner wants stronger background depth.",
    "guidance": "Use layered foreground and background shapes.",
    "beforeReference": "previews/hallway-before.png",
    "afterReference": ""
  }
}
```

## Local connection

Run from `dashboard/`. The default is the project-root `creative-feedback/<channel-id>.md` (gitignored). Each Markdown file stores one structured JSON block as the source of truth. There is no feedback table or feedback database dependency. The dashboard still uses its existing database for channel profiles and other features. Both CLI and dashboard must point to the same feedback directory:
```sh
npm run --silent taste -- directory
npm run --silent taste -- document unwritten-stories
npm run --silent taste -- brief unwritten-stories
npm run --silent taste -- record unwritten-stories /path/to/feedback.json
```
Use `record <channel-id> -` for JSON on stdin. The exact channel ID is explicit and must match the packet; the CLI refuses path traversal and mismatched channels. It requires no SQLite connection. Set `CONTENT_STUDIO_FEEDBACK_DIR` to an absolute private directory if you need a shared folder across checkouts; configure it identically for the dashboard and tools. A successful capture uses a per-channel file lock and atomic file replacement. Duplicate retries return the original receipt; conflicting event payloads fail without overwriting. Never write to a test document and claim it updated the real workspace. A missing document is created on first write; a malformed document is not overwritten. You can read the Markdown directly, but use the CLI/dashboard for writes to avoid concurrent editing. Back up the private folder yourself; cross-computer sync is not automatic.

## External tools or chat-only sessions

If a tool cannot reach the real feedback document directory, produce the same packet and mark it **pending import, not saved**. The owner can review and paste it under Channels → Creative taste → Session feedback, then import. No public endpoint, API credentials, or conversation-monitoring service is required. An assistant must follow this workflow or be integrated with it; the studio cannot observe every external conversation on its own. Keep feedback packets private, outside public Git, and never put secrets or complete chat transcripts in the packet.

## Creative regression checks

Start with the measurable continuous-camera preference. For a Camera card whose explicit owner feedback requires sustained camera movement, select **Continuous camera motion** in the dashboard (or include `"regressionCheck": "CONTINUOUS_CAMERA"` inside the feedback packet only when the owner explicitly gave that preference). Archived decisions and other channels are ignored. No rule is inferred from free-form prose. Other creative preferences still need human visual review.

Generate a v1 camera trace using the actual episode camera evaluator. For Unwritten Stories, import `captureCreativeCameraTrace` from `channels/unwritten-stories/shared/creative-camera-trace.js` and pass the real shot list, duration, camera and an `evaluateAt(time)` callback that performs the complete camera update (including motion, cuts, and shakes). Use a dedicated preview camera or restore the preview time. The helper samples world position, orientation and lens eight times/second within each shot; cut boundaries are not mistaken for motion. Save the JSON privately outside public Git. Other engines can emit the same schema:

```json
{
  "version": 1,
  "channelId": "unwritten-stories",
  "production": "example episode",
  "shots": [
    {
      "id": "shot-1", "start": 0, "end": 0.125,
      "motionTag": "SUBTLE_DRIFT",
      "samples": [
        { "time": 0, "position": [0, 1, 4], "quaternion": [0, 0, 0, 1], "fov": 40 },
        { "time": 0.125, "position": [0.02, 1, 4], "quaternion": [0, 0, 0, 1], "fov": 40 }
      ]
    }
  ]
}
```

Run `npm run --silent taste -- check unwritten-stories /private/camera-trace.json` from the dashboard or paste the trace in the channel's Creative regression checks panel. Run this in creative QA before presenting the episode for review. The first heuristic warns if camera translation (0.005 scene units/sec), orientation (0.15 degrees/sec), and zoom (0.15 degrees/sec) all stay below their thresholds for at least 0.75 seconds. Intentional `LOCKED_EVIDENCE` or `SHOCK_HOLD` tags return REVIEW, not a pass; include an `exceptionReason` and confirm the hold. Missing, sparse or invalid evidence returns UNVERIFIED, not a pass. A nonconfigured, warning or review result exits CLI with code 2. Thresholds are a starting point for unit-scale Three.js scenes and should be calibrated on actual episodes. This does not render video or assess visual quality; it checks the samples supplied by the actual animation evaluator, not the whole film unless the trace covers it.
