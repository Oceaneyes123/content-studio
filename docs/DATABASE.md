# Database

SQLite stores channels, platform accounts, content formats, ideas, productions, briefs, research sources, engines, workflow stages, stage runs and activity. Channel-to-engine compatibility is many-to-many. An idea can yield one production and remains linked after conversion. A production owns its brief, evidence and stage runs. Stage runs snapshot the channel's applicable ordered workflow when a production is created. Channel edits apply to newly created productions. A channel can opt out of research for fiction.

Activity records share a transaction with mutations and retain names after resources are removed. Restrict deletion of profiles in active use. Store media paths and metadata in future phase tables as needed. Add versioned scripts, artifacts, approvals and jobs through migrations when their corresponding flows are implemented.

For backup and restoration, stop the app, then copy the SQLite database and its adjacent sidecar files if present, plus the configured artifact workspace. Restore into a separate location first, verify with a read of the overview and apply pending migrations. Point `CONTENT_STUDIO_DB` at that database before launch.
