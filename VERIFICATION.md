# Verification record

Initial build verification executed locally on 2026-11-30, before the subsequent user-authorized GitHub publication. No deployment was performed.

Passed:
- npm install: lockfile generated; audit reported zero vulnerabilities.
- npm run build: Vite production assets generated successfully.
- npm test: seven domain tests passed; one database integration suite skipped without TEST_URL.
- node --check on server/index.js, server/embeddings.js and db/seed.js.
- docker compose config --quiet: Compose configuration validates without .env.
- Pitch PDF: six pages rendered and visually inspected. pypdf extracted selectable text from all six pages.

Blocked/unverified:
- docker compose up --build -d failed before image build: Docker Linux engine pipe //./pipe/dockerDesktopLinuxEngine was unavailable. Docker CLI exists; daemon is not running. No live PostgreSQL server was available.
- Consequently full complaint registration, database seed execution, duplicate acceptance/rejection, persisted idempotency, officer-to-resident updates, restart persistence and API integration tests are implemented but not runtime verified here. Run TEST_URL=http://localhost:3000 npm test after starting Docker.
- Live Sarvam and external multilingual embedding providers were not tested; no credentials supplied. Sarvam request formats checked against official documentation linked in README.
- Supabase optional connection was not tested.
- Browser interaction, microphone permissions and cross-device accessibility have not been manually tested.

Prototype limits: seeded places and schematic map; keyword extraction; some English-only copy; optional learned embeddings require a compatible 8-dimensional endpoint; staff review clears uncertain flags but does not merge incidents. No government integration.
