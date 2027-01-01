# Content Studio skills

## Using a skill outside this checkout

Copy the desired folder's `SKILL.md` from `.agents/skills/`. Start with its standalone workflow. Project links, example episodes and helper commands provide additional context when available. Keep the same acceptance criteria when using another implementation. Source-specific edits, named voice clones, authenticated actions and playback checks still need their actual inputs or tools. Report any checks that could not run.

For the channel and storytelling guides below, edit the linked source, then run `python skills/sync_skills.py --write` from the studio root to refresh discovery copies. This replaces mirrored bodies and preserves their discovery metadata. Edit unmirrored skills directly. Run `python skills/sync_skills.py` to check for drift without writing.

| Skill | Use it for |
| --- | --- |
| [clay-video-animation](../stickman-skill-creator/skills/clay-video-animation/SKILL.md) | Direct character-driven clay stories through expressive acting, physical choices, cinematic shots and emotional payoffs. |
| [pawverse](../.agents/skills/pawverse/SKILL.md) | Pitch everyday dog sitcoms and produce a finished Pawverse Reel with Google Flow and local editing. |
| [unwritten-stories](../.agents/skills/unwritten-stories/SKILL.md) | Start here to create or resume an episode from scriptwriting through quality review. |
| [google-colab](../.agents/skills/google-colab/SKILL.md) | Design a voice from text or clone an authorized speaker, preview narration and verify session shutdown. |
| [character-from-image](../.agents/skills/character-from-image/SKILL.md) | Reconstruct and verify editable Three.js characters against artwork. |
| [unwritten-stories-scriptwriting](scriptwriting/storytelling/unwritten-stories-scriptwriting/SKILL.md) | Outline, draft, and revise Unwritten Stories narration. |
| [unwritten-stories-storyboarding](../channels/unwritten-stories/skills/unwritten-stories-storyboarding/SKILL.md) | Plan shots against the recorded narration and reviewed word timing. |
| [unwritten-stories-hyperframes-animation](../channels/unwritten-stories/skills/unwritten-stories-hyperframes-animation/SKILL.md) | Animate, caption, mix, and review Unwritten Stories HyperFrames compositions. |
| [unwritten-stories-visual-direction](../channels/unwritten-stories/skills/unwritten-stories-visual-direction/SKILL.md) | Design stylized 3D art, camera language, lighting, captions and graphics. |
| [unwritten-stories-sound-design](../channels/unwritten-stories/skills/unwritten-stories-sound-design/SKILL.md) | Score, synchronize and audition dialogue, ambience, music, Foley and featured effects. |
| [unwritten-stories-quality-review](../channels/unwritten-stories/skills/unwritten-stories-quality-review/SKILL.md) | Audit rendered storytelling, choreography, continuity, synchronization and delivery independently. |
| [bakit-nga-ba-remotion-cartoon](../channels/bakit-nga-ba/skills/bakit-nga-ba-remotion-cartoon/SKILL.md) | Build Bakit Nga Ba vertical shorts with Remotion, Three.js, and the channel's templates. |
| [facebook-page-replies](../.agents/skills/facebook-page-replies/SKILL.md) | Find unanswered Bakit Nga Ba Facebook comments and post tailored replies through the Graph API. |
| [bnb-3d-scriptwriting](scriptwriting/storytelling/bnb-3d-scriptwriting/SKILL.md) | Write third-person Tagalog stories with a character, an earned twist and a practical discovery. |
| [bnb-3d-animation](../channels/bnb-3d/skills/bnb-3d-animation/SKILL.md) | Animate fully modeled characters and sets for Bakit Nga Ba 3D. |
| [bnb-pro-animation](../channels/bnb-pro/skills/bnb-pro-animation/SKILL.md) | Animate Bakit Nga Ba Pro (`bnb-pro`) shorts using `storybook-toon-stickman`, Three.js, and Remotion. |
| [storybook-toon-stickman](../channels/bnb-pro/skills/storybook-toon-stickman/SKILL.md) | Storybook toon-PBR 3D stickman characters, careers, expressions, village sets, and continuous drone camera for `bnb-pro`. |
| [pawverse-3d-scriptwriting](scriptwriting/storytelling/pawverse-3d-scriptwriting/SKILL.md) | Write wholesome, emotional English stories about dogs and cats with a fair twist. |
| [pawverse-3d-animation](../channels/pawverse-3d/skills/pawverse-3d-animation/SKILL.md) | Animate fully modeled dogs, cats and sets for Pawverse 3D. |

Use the [shared scriptwriting guides](scriptwriting/README.md) to write narration. Channel skills contain animation-specific direction and resources. Discover workspace skills through `.agents/skills/`.

The original `untold-stories` and `claude-animated` skill folders now use local Windows junctions to these packages. Existing paths are still available in this workspace, including the path used by older Bakit Nga Ba mix scripts.
