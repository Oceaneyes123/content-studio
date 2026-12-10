# Architecture

Content Studio owns production records, workflow state, briefs, research and the handoff boundary. Animation repositories own storyboards, visual direction, assets, their renderers and render verification. A channel can use several engines and an engine can serve several channels.

The studio dashboard lives in `dashboard/`. Next.js App Router server components read SQLite through Prisma. Server Actions validate mutations with Zod and run related writes in a single transaction. Tailwind and the shadcn/ui Radix button share the studio’s design tokens. Zustand holds sidebar state, TanStack Query loads command-palette suggestions, and dnd-kit handles inbox board gestures. The inbox cards also support changing research status with a native select. Use URL parameters for shareable filters. The workspace remains usable without paid services.

## Existing workspace

Reuse the root scriptwriting skill catalog, Colab runner and final-WAV timing tools when their workflows enter the application. Existing episode folders remain the source of their original files. P0 stores production records independently. It does not infer which folders should become records or start legacy tools.

## Route and component map

| Route | Component and purpose |
| --- | --- |
| `/` | Overview, summary, filter bar, pipeline, attention and activity |
| `/ideas`, `/ideas/[id]` | Inbox views, capture, archive and conversion |
| `/productions`, `/productions/[id]` | Filtered work queue and persistent production header with tabs |
| `/channels`, `/channels/[id]` | Channel list and editable creative profiles |
| `/engines`, `/engines/[id]` | Manual engine registry |
| `/activity`, `/settings` | Audit feed and shared workspace settings |
| `/search` | Cross-workspace search |
| `/resources/[feature]` | Availability details for future phases |

The shell is shared by every route. Keep reads and workflow rules server-side, feature forms near their routes, and reusable labels and controls small.

## Design system

Use graphite canvas `#101113`, inset surface `#17181c`, line `#2b2d34`, text `#f0f1f4`, secondary text `#a2a6b1`, and a restrained lavender `#c7b8ff`. System UI typography works offline. Use tabular figures for counts and dates. Keep row padding compact, corners modest and focus rings visible. The working surface is the pipeline. Stage rails, aligned counts and channel dots encode real status. Keep other dashboard sections in a flat ledger rather than wrapping every metric in a card. Collapse navigation and preserve pipeline scrolling on phones.

## Assumptions and integration risks

P0 assumes one trusted operator and one local database. Bind to loopback by default. For private network access, use a private authenticated proxy or tailnet and restrict access to trusted operators. SQLite and artifact storage belong on local disks. Keep credentials outside the database and registry.

P0 treats unverified external capabilities as manual. Colab is a manual import workflow in P2 unless an unattended integration is independently verified. The existing timing schema uses seconds. Future package import must convert existing measured times explicitly to integer milliseconds. Plan schema versioning before connecting a renderer.
