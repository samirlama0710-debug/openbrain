# OpenBrain

**A free, local-first second brain.** Capture notes, ideas, decisions, projects and tasks. Search and revisit your knowledge without an account, subscription or paid AI API.


## Live demo

The current production build is hosted on Vercel: https://openbrain-rust.vercel.app/ . The production project is connected to the public GitHub repository `samirlama0710-debug/openbrain` on the `main` branch. Vercel reports the production deployment as `READY`. Automatic GitHub-to-Vercel production deployment is verified: a commit pushed to `main` triggered a Git-sourced Vercel production build and reached `READY`.

## Current MVP
- Create, edit and delete notes with categories and tags
- Capture source URLs and reopen original sources
- Inbox and searchable notes library
- Tasks with completion state
- Structured project planning: goals, status, decisions, open questions and next action
- Link notes to projects; see linked-note counts and safely detach notes when a project is deleted
- Wiki-style `[[Note title]]` links with clickable navigation and automatic backlinks
- Connections explorer showing explicit note-to-note links, project-linked notes and unlinked notes
- Daily notes and a seven-day weekly review
- "Ask your brain": on-device keyword retrieval over saved notes, showing matching source notes
- Optional AI inbox organization: user-confirmed processing of up to 20 inbox notes per batch; preserves original note bodies and source metadata
- JSON backup/restore, Markdown export and local Markdown, text, sanitized HTML and PDF text import
- Responsive mobile-first interface and offline app shell
- IndexedDB-first browser storage with automatic migration from the previous localStorage MVP, a best-effort localStorage mirror and up to five previous local recovery snapshots; no analytics

**AI honesty:** "Ask your brain" always offers deterministic local retrieval. An optional OpenAI-compatible chat-completions adapter can generate answers from the top matching note excerpts only after per-question consent. Users supply their own endpoint, model and key; the key is held in tab session storage and is not included in backups. Provider costs, retention and privacy are controlled by that provider. No AI key is required for the free core.

## Automated checks

GitHub Actions runs the source-level smoke suite plus Playwright browser tests in Chromium and WebKit using a mobile-sized iPhone viewport. Browser coverage exercises note capture and persistence, task completion, Markdown import, JSON backup export, local retrieval without provider calls, explicit AI consent, note-free provider connection testing, delete-all recovery cleanup, and PWA manifest/service-worker responses.

Run locally after installing dependencies and browsers:

```bash
npm install
npx playwright install chromium webkit
npm run test:smoke
npm run test:browser
```

The WebKit mobile profile is a browser-engine/viewport test, not a substitute for testing on a physical iPhone with the installed Safari version.

## Run locally
Serve this directory over HTTP:
```bash
python3 -m http.server 8080
```
Open http://localhost:8080.

## Free deployment
This is a static site. Enable GitHub Pages in repository Settings → Pages and select **GitHub Actions** as the deployment source. The included workflow publishes the repository root.

## Privacy and limitations
Data is stored in this browser using IndexedDB (with a localStorage fallback). It is not synchronized between devices and may be lost if browser/site data is cleared or evicted. Export regular JSON backups. Do not store sensitive information on shared devices. Storage is also isolated by website origin: the main `openbrain-rust.vercel.app` address, a Vercel preview URL and any alternate domain have separate browser databases. Export a JSON backup before switching URLs, then import it on the destination URL.

The PDF.js browser assets are generated during `npm install` by the postinstall script and must be included in static deployment output. Automatic webpage clipping, voice transcription, OCR for scanned image-only PDFs, DOCX/EPUB import and encrypted cross-device sync are not yet implemented. PDF text import loads PDF.js 6.5.438 is installed from npm and copied into the same-origin `/vendor/pdfjs/` directory during deployment; text extraction runs locally in the browser and is limited to 20 MB, 100 pages and 100,000 extracted characters. AI-assisted inbox organization is opt-in and requires a user-supplied provider. Optional AI answers require a user-supplied compatible provider and explicit per-question consent.

## Roadmap
1. Complete physical-device iPhone Safari verification (file picker, PDF import, Home Screen launch, offline reload and storage recovery).
2. Improve data integrity, accessibility and automated tests.
3. Validate the optional AI adapter against real providers and their CORS behavior; the built-in connection test sends no saved notes.
4. Add more local import formats (such as DOCX/EPUB) and an optional, user-triggered webpage clipper.
5. Consider encrypted sync only after a sound threat model.

## License
MIT. See [LICENSE](LICENSE).
