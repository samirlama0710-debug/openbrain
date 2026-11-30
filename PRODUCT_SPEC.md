# OpenBrain — Product Specification

**Product promise:** Your knowledge. Your memory. Your system. Your control.

OpenBrain is a free, open-source AI second brain that anyone can use, including people who cannot afford subscriptions. It must be usable from an iPhone, work as a Progressive Web App, and remain useful without a paid AI subscription. This is a real product, not a prompt collection or a static mock-up.

## Non-negotiable principles

- Free core functionality for everyone; no subscription gate for capture, storage, search, export or basic organization.
- Open source (MIT unless a dependency requires a compatible alternative).
- Privacy-first and local-first by default. Do not send private notes to a model or third party without explicit user configuration and consent.
- iPhone-first responsive design; installation through Safari Add to Home Screen.
- Offline-capable for core capture, reading and search.
- User owns their data: portable export/import, clear deletion controls, no vendor lock-in.
- No fake AI claims. Clearly distinguish deterministic local features from actual model-powered features.
- Never require SSH deploy keys or ask the user to paste private credentials into chat.

## Product modules

| Feature | Required behavior |
|---|---|
| Smart Inbox | Capture text, links, files and ideas quickly; keep uncategorized items in an inbox until processed. |
| Knowledge Base | Organize notes, links, documents and files with tags, types, metadata and source references. |
| AI Assistant | Answer questions using the user's saved knowledge, show supporting source notes, and say when evidence is missing. |
| Projects | Track goals, status, open questions, decisions, next actions and linked knowledge. |
| Daily Brain | Daily notes, reflection prompts and an end-of-day review. |
| Weekly Review | Surface recurring ideas, contradictions, open loops and three useful priorities for the next week. |
| Search | Search across all saved knowledge quickly on-device. |
| Connections | Link related notes, projects, people, sources and ideas; make links inspectable and editable. |
| Import / Export | Portable JSON and Markdown, plain-text and sanitized HTML import plus Markdown export; never trap user data. |

## Capture and organization workflow

1. Capture everything into Inbox first; do not interrupt capture with excessive questions.
2. Preserve original content and source URL/file metadata.
3. Process each item into a concise title, three-line summary, key facts, tags, date and source link.
4. Split long sources into smaller linked notes without losing the original.
5. Suggest a project or related note only when there is evidence; never invent connections.
6. Keep an index of topics and links, with bounded size and no broken references.
7. If content conflicts, preserve both versions and surface the disagreement.
8. Ask up to five setup questions only during initial onboarding when genuinely necessary; otherwise infer safe defaults.

## Assistant behavior

- Answer from the user's own notes first.
- Cite/link the exact note or source used.
- If notes do not cover the question, explicitly say so; optionally separate external research from personal knowledge.
- If notes disagree, show both sides.
- Never fabricate facts, quotations, source URLs, tasks or memories.
- Projects should expose goal, status, open questions, decisions and next step.
- Daily review should summarize captured items, completed work, missing context and one next action.
- Weekly review should identify recurring ideas, contradictions, open loops and three priorities.
- A resurfacing feature should bring back one older note only when relevant to current work.
- Monthly maintenance should identify duplicates, broken links, unlinked notes and index growth; do not silently delete or overwrite user data.

## Technical direction

- Keep the first release static-hostable and manageable from an iPhone.
- Local-first storage with a migration path from the current localStorage MVP to IndexedDB.
- PWA manifest and service worker for installability and offline shell.
- Search and basic organization must work without network access.
- AI must be an optional adapter, not a mandatory paid dependency. Support user-selected OpenAI-compatible endpoints or locally available models only with explicit setup and clear privacy warnings. Do not ship a secret API key in public client code.
- Retrieval must be grounded in stored notes and return source IDs/links.
- Any future sync must be opt-in and designed around encryption and a documented threat model.
- Keep deployment reproducible from the public Git repository. Vercel production is connected to the GitHub `main` branch; Git-sourced commits trigger production deployments.

## Current verified baseline (2026-11-30)

- Public repository: https://github.com/samirlama0710-debug/openbrain
- Live static deployment: https://openbrain-rust.vercel.app/
- Existing MVP: create/edit/delete notes, categories/tags, inbox, note search, tasks, structured project planning, daily note, seven-day weekly review, JSON backup/restore, Markdown export, responsive layout, manifest and service worker.
- Browser storage is IndexedDB-first, with automatic migration from the previous localStorage MVP and a best-effort localStorage mirror. It remains device/browser-local and is not synced.
- The application includes an optional OpenAI-compatible grounded-answer adapter. It is inactive until the user supplies an endpoint, model and key and consents per question. Automatic PDF/web ingestion, automatic organization and cross-device sync remain unfinished.
- GitHub-to-Vercel production deployment is verified: commits to `main` trigger Git-sourced production deployments and reach `READY`.

## Delivery sequence

### Stage 1 — Stabilize the free local-first core
- Improve mobile navigation and accessibility.
- Add robust validation, schema versioning and safe migrations.
- Improve projects with status, goal, decisions, open questions and next actions.
- Add source/link capture and Markdown import/export.
- Add weekly review and inspectable note connections.
- Add automated smoke tests and document recovery/backup.

### Stage 2 — Grounded assistant
- Build retrieval over local notes.
- Show source-linked answers and explicit "not found in your notes" behavior.
- Add an optional AI provider adapter with user-controlled credentials/configuration.
- Never claim local AI or free unlimited model access where that is not actually available.

### Stage 3 — Ingestion and automation
- Add paste/link/document capture paths with clear source provenance.
- Add optional voice capture/transcription where a genuinely free/private path exists.
- Add daily/weekly automation only where supported by the user's device/browser or configured service.

### Stage 4 — Sharing and sync, only after privacy design
- Evaluate opt-in encrypted sync and multi-device restore.
- Keep the core usable without an account and without cloud sync.

## Definition of done

A feature is complete only when its behavior is implemented, tested on a mobile-sized viewport, its data survives reload/export/import, privacy implications are documented, and the live deployment is verified. A successful HTTP response alone does not prove the feature works.


## Implementation update (2026-11-30, project planning)

Structured project records are now implemented in the repository: goal/outcome, status (Planning, Active, Blocked, Completed, On hold), next action, open questions, decisions, timestamps, editing and deletion. Notes can be linked to projects; project cards show linked-note counts, and deleting a project safely clears note associations without deleting notes or tasks. Notes also support `[[Exact note title]]` wiki links with clickable navigation and automatic backlinks. Existing projects using the earlier `description` field remain readable.

## Implementation update (2026-11-30, after MVP stabilization)

The following Stage 1 features are now present in the repository:
- IndexedDB-first storage with automatic migration from the prior localStorage MVP and a localStorage fallback/mirror.
- Optional HTTP(S) source URL field on notes, with safe clickable source display.
- Markdown export and import for notes, in addition to JSON backup/restore.
- "Ask your brain" local keyword retrieval, ranking saved notes by title, tag and body matches and showing the exact matching notes. It is deliberately not described as generative AI.
- Seven-day weekly review showing recently updated notes, open tasks, inbox items and repeated tags.
- GitHub Pages deployment workflow runs on pushes to `main`.
- A Node.js syntax/feature smoke-check workflow is configured for pushes and pull requests.
- The service worker shell cache was bumped to `openbrain-shell-v3` to invalidate stale installed app shells.

Still outstanding:
- Playwright browser interaction suite added for Chromium and WebKit mobile viewport; await green CI before treating browser coverage as verified. Physical iPhone Safari verification remains outstanding.
- Schema-versioned IndexedDB v2 with up to five previous local snapshots and a manual recovery action; continue testing Safari storage failure and quota scenarios.
- A basic connections explorer for explicit wiki links, project associations and unlinked notes is implemented; a richer visual graph remains planned.
- A note-free provider connection test is implemented. Real provider interoperability, CORS and provider-specific behavior still require testing with a user-owned endpoint/key; no key is bundled.
- PDF file import is implemented using Mozilla PDF.js 6.5.438 loaded on demand from jsDelivr; text extraction occurs locally in the browser, with 20 MB, 100-page and 100,000-character limits. Scanned image-only PDFs require OCR and are not supported. Markdown, plain-text and sanitized HTML file import are also present.
- AI-assisted inbox organization is implemented: explicit confirmation before sending up to 20 note titles/excerpts to the user-configured provider; strict response validation; original note bodies, source URLs, project links and creation dates are preserved.
- Encrypted opt-in cross-device sync; no remote storage/auth backend is configured.
- Vercel Git integration: verified on 2026-11-30. Commits pushed to `main` trigger Git-sourced Vercel production deployments that reach `READY`. The canonical user-facing domain is `https://openbrain-rust.vercel.app/`. Browser data remains isolated by origin; preview and production URLs do not share local IndexedDB/localStorage.


## Implementation update (2026-11-30, reliability and browser QA)

- Added Playwright browser tests configured for Chromium and WebKit at an iPhone-sized viewport. Coverage includes note capture/persistence/search, tasks, Markdown import, JSON backup export, local-only retrieval, consent-gated AI requests, note-free provider connection tests, delete-all cleanup and PWA resource checks. CI results must be green before this suite is considered verified.
- Added an explicit AI provider connection test. It sends a minimal prompt without saved note content and is user-triggered.
- Added browser storage usage/quota and persistent-storage status diagnostics where supported.
- Added iPhone Safari Home Screen installation instructions.
- Corrected delete-all behavior so it clears IndexedDB recovery snapshots and this tab's AI provider settings in addition to current notes/tasks/projects.
- Confirmed that iPhone Safari physical-device verification cannot be completed by a Linux WebKit viewport runner. It remains a release checklist item.
- Confirmed that Blockworks crypto data is not relevant to this local-first personal knowledge product; no crypto market dependency was added.
