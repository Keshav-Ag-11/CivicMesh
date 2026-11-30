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

## Tracking language branch

Checked on 2026-11-30 with a clean source checkout. The app used a temporary PGlite database with pgvector over a local PostgreSQL socket. The checkout had no `.env` or speech and embedding credentials.

- The production Vite build passed. Express then served the home page on port 3000 with speech disabled.
- All 13 tests passed with the real HTTP integration suite enabled. Three complaints shared one incident. Each private link returned the officer's new status and retained its complaint language. The suite also exercised separate incidents, retry handling, safety ranking and officer permissions.
- In Chromium, two residents filed typed reports and received different private links. One officer update appeared on both links. The Kannada link defaulted to Kannada.
- Chromium sent localized status and team text with the matching Kannada, Hindi and English language codes. This button check used a mocked speech response.

Docker was unavailable in this workspace. The container boot and its named volume still need a check on a Docker machine. A live Sarvam check also remains pending. Use a team key locally to check an actual Kannada-English recording and its spoken status reply.

## Round 2 startup branch

The build passed from the feature branch with no `.env` or provider credentials. Express served the production frontend using a temporary PGlite database with pgvector. All nine tests passed with the integration suite enabled. Three reports in Kannada, Hindi and English had separate tracking links and showed the same officer update.

A Chromium run used simulated browser recognition to check editable transcripts, spoken duration, suggested location, explicit location confirmation and complaint registration. The Kannada complaint opened in Kannada. The three localized tracking speech requests used mocked audio replies.

The Keyless Docker smoke test on GitHub Actions checks a clean Compose boot, the home page, the disabled Sarvam flag and the full integration suite. This workspace has no Docker engine, so the container run remains pending. Live microphone recognition and live Sarvam audio remain unverified.
