# OpenBrain

**A free, local-first second brain.** Capture notes, ideas, decisions, projects and tasks. Search and revisit your knowledge without an account, subscription or paid AI API.


## Live demo

The current production build is hosted on Vercel: https://openbrain-rust.vercel.app/ . It is publicly accessible over HTTPS. This deployment was created from the repository's static files; GitHub-to-Vercel automatic redeployment is not connected yet. New repository commits will not automatically update this live deployment until the Git provider integration is installed and linked.

## Current MVP
- Create, edit and delete notes with categories and tags
- Inbox and searchable notes library
- Tasks with completion state
- Projects list
- Daily notes
- JSON export and import
- Responsive mobile-first interface
- Local browser storage; no analytics or external AI calls

## Run locally
Serve this directory over HTTP:
```bash
python3 -m http.server 8080
```
Open http://localhost:8080.

## Free deployment
This is a static site. Enable GitHub Pages in repository Settings → Pages and select **GitHub Actions** as the deployment source. The included workflow publishes the repository root.

## Privacy and limitations
Data is stored in this browser using localStorage. It is not synchronized between devices and may be lost if browser/site data is cleared. Export regular JSON backups. Do not store sensitive information on shared devices.

This MVP does not yet provide LLM chat, automatic web/PDF ingestion, voice transcription, encrypted cloud sync or automatic AI organization. No AI feature is claimed where none exists.

## Roadmap
1. Verify deployment and mobile browser behavior.
2. Improve data integrity, accessibility and automated tests.
3. Add optional, opt-in AI integrations with clear privacy disclosures.
4. Add importers and source-linked knowledge retrieval.
5. Consider encrypted sync only after a sound threat model.

## License
MIT. See [LICENSE](LICENSE).
