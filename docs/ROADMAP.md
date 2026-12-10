# Roadmap

1. **P0** builds the local database, shell, inbox, channel configuration, production tracking, engine registry and audit history.
2. **P1** adds filesystem skill management, versioned scripts, agent-assisted writing and artifact-specific approvals. Depends on channel profiles and the workflow stage model.
3. **P2** adds voice profiles, Colab manual handoff, imported audio, measured alignment and validated packages. Depends on approved script versions.
4. **P3** connects package handoff, storyboard manifests and central visual review. Depends on package validation and per-engine adapter verification.
5. **P4** adds the persistent job worker, supervised CLI adapters, live logs and recovery. Depends on typed input/output contracts from P1–P3.
6. **P5** adds the publishing calendar, metadata and asset management. Direct platform publishing is optional.
