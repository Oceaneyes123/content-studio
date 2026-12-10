# Troubleshooting

- Missing database tables. Run `npm run db:migrate` from `dashboard/` and restart.
- Database path needs changing. Set `CONTENT_STUDIO_DB` to an absolute path before migrating and launching. The parent directory for a custom path must exist.
- Port in use. Choose another port with `npm run dev -- --port 4311`.
- A stage is blocked. Open the production overview and finish or skip its preceding applicable stage.
- An engine folder is missing here. Check its registered absolute path on the machine running the studio. A registry record alone does not verify local access or rendering.
