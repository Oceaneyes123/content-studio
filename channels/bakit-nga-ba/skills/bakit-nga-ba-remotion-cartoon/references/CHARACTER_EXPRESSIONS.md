# Character expressions
Set ActionBeat.reaction to an object such as `{emotion:"realization", delay:.15, settleTo:"satisfaction", settleAfter:.75}`. Delay is relative to beat start. Attack and settleAfter are seconds from the delayed onset. Intensity scales posture from 0 to 1. Zero disables the reaction. Explicit brow, eye, mouth and sweatDrop fields take precedence outside blinks. Hand sockets preserve the gesture's torso lean.

Choose curiosity or confusion for questions, suspicion or disbelief for conflicting information, realization or excitement for reveals, embarrassment or panic for comic pressure, concentration for demonstrations and satisfaction for closure. Avoid implying an unsupported motive in a factual story.

Review the actual character with Remotion still input props `{"auditMode":"expressions","actorId":"diner"}`. Check hair, glasses, brow visibility, mouth and sweat at phone size. Then review entry, peak and release in motion. Run `npm run test:camera` for the isolated timing checks.

For characters with scalloped hair that obscures brow poses, set clearBrows on the character identity. Check the result from both front and side views. Existing identities retain their original hairline by default.

Enable performance on actor tracks for stride, arm swing and angled front poses. Select listen, recoil, celebrate, hesitate or inspect in the beat body field. Assign one responseChain result per actor to stagger a group reaction. Socket poses retain priority. Review shoulders and feet at profile transitions.
