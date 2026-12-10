# Engine integration

P0 registers a local path and declared capabilities. The operator performs handoff manually. A future adapter accepts a validated, immutable package revision and a declared action, then returns versioned artifact references and structured diagnostics. Support environment check, package import, storyboard, assets, animation, preview, final render and visual QA as independent capabilities. Manual adapters report instructions and accept imported artifacts. Automated adapters will use explicit command/argument arrays, allowlisted working directories and approved permissions. No command is run by P0.

| Inspected repository | Evidence |
| --- | --- |
| chessmate | PGN, playable HTML and rendered media at the root |
| claude-animated | Remotion configuration and package metadata |
| claude-video | Episode-specific project folders |
| codex-animation | README describes Three.js/Canvas and episode-specific boards, preview and final commands |
| untold-stories | Episode, reference and tool directories, with existing HTML-first workflow documented in the studio |
| video-poc-codex | Remotion package and explicit narration, timing, render and QA scripts |

No package adapter was verified for these repositories. Register the paths you use and declare their capabilities after testing them.
