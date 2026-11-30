# CivicMesh - Round 2

Mobile-first React/Vite + Express civic reporting prototype for Bengaluru. **All departments, receipts and tracking are simulated. Nothing is submitted to government.**

## Run locally

Install Docker Desktop and start its Linux engine, then from this folder:

```sh
docker compose up --build
```

Open http://localhost:3000. No `.env`, keys, Supabase account or external API is needed. The first start installs pgvector and the schema, then seeds 50 demo incidents at distinct Bengaluru locations (17 Low, 17 Medium, 16 High). Existing installations replace the old demo fixtures once, preserving submitted complaints and any legacy incidents linked to other complaints or tracking requests. Docker named volume `civicmesh-data` preserves records on normal restarts. `docker compose down` retains data; deleting the volume destroys records.

Local demo officer password: `civicmesh-demo`. Click **Officer workspace**. The sign-in is enabled only when `DEMO_MODE=true` (Compose default). For public deployment set `DEMO_MODE=false`, a strong `OFFICER_PASSWORD`, and `COOKIE_SECURE=true` behind HTTPS; do not expose this prototype publicly without a security review. Add COOKIE_SECURE to the app environment if deploying. Sessions are server-side, expire after eight hours and clear on restart.

## Four judge cases

For a guided voice walkthrough, choose a language and select **Start voice report**. Say “Blocked drain for four days at Indiranagar 100 Feet Road,” then answer the safety and access questions. After the readback, say **change duration** and give the corrected number of days, or say **confirm** to review nearby reports. Say **link one** to link the first numbered match, **separate** to file independently, or **unsure** to file separately for review. When there is no match, say **submit**. The receipt is read aloud when playback is available. **Use the form** carries the draft into the existing report form.

1. Select English, Report an Issue, type `Blocked drain for 4 days`; use text; duration 4; select **Indiranagar 100 Feet Road**, explicitly confirm; confirm no immediate hazard and blocked access; review and check nearby issues. Choose **Link my report** on the seeded drain. Save the private link.
2. Repeat in Kannada with `ಚರಂಡಿ ಮುಚ್ಚಿದೆ 4 ದಿನ` and Hindi with `नाली बंद है 4 दिन`, selecting the same location and linking each complaint to the same drain. Each receipt has a unique CM reference; officers see the drain's complaint count rise by three. These supplied phrases exercise the deterministic vocabulary, not general language understanding.
3. Report `pothole` at that location. The drain cannot appear because categories differ. Choose **Submit report** when there is no match. On a matching drain, **Report separately** creates its own incident and **I’m not sure, send for review** files it separately for officer review.
4. Report `Exposed wire`, duration 0, same location, mark immediate danger. The UI shows **Call 112 now**. Submit separately. Sign in as officer: High incidents precede Medium and Low regardless of complaint count. Filter Drainage, find the original `Blocked drain for 4 days`, set In Progress and Save. Open the first private link: stored status updates within five seconds or via Refresh. Escalation/reopen buttons record requests for officer review.

No resident account registration is needed; complaint registration issues a private 256-bit token. Reference numbers alone cannot retrieve a report. Keep tracking links private.

The officer workspace plots stored incident coordinates on OpenStreetMap. Switch between priority pins and a weighted heatmap. The department filter and **Refresh queue** apply to both the map and the queue. Street tiles need internet access and require no API key. Demo pins use approximate locations adapted from [KSRSAC Bengaluru ward data published by DataMeet](https://github.com/datameet/Municipal_Spatial_Data/tree/master/Bangalore) under [CC BY-SA 2.5 India](https://creativecommons.org/licenses/by-sa/2.5/in/). See the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/).

## Implementation

- `src/main.jsx`, `src/style.css`: accessible responsive resident wizard, editable transcript, one-question stages, corrections and reconfirmation, localStorage drafts, explicit duplicate choice, tracking and officer workspace.
- `server/index.js`: same-port static/API server, PostgreSQL transactions, idempotency payload hashes, candidate revalidation, role enforcement, signed-in officer updates, private tracking and requests, server-only speech calls.
- `server/domain.js`: multilingual issue vocabulary, eight-dimensional deterministic semantic basis, safety priority, validation and seeded places.
- `db/schema.sql`, `db/seed.js`: durable schema and one-time transactional synthetic data.
- `tests/`: domain tests and opt-in real PostgreSQL HTTP integration test.

Candidate search requires same category, open status, spherical distance <=100 m AND pgvector cosine similarity >=0.80. English/Kannada/Hindi issue terms share a category axis; blocked access and hazard add smaller components. These are transparent demo vectors, **not learned multilingual embeddings**. Optional learned multilingual embeddings use an OpenAI-compatible endpoint returning eight dimensions (see below). Unknown terms route to Manual Review. Hazard > blocked access or >=3 days > routine. Counts never change safety rank. A higher-risk linked complaint can raise incident priority and shorten its stored demo deadline. Deadlines are prototype targets, not municipal SLAs.

Locations are confirmed against three seeded places; device location can suggest the nearest seeded place after permission, but raw device coordinates are never persisted. This limits location accuracy and duplicate resolution in the demo.

## Optional speech and database

See `.env.example`. `SARVAM_API_KEY` enables server-side REST transcription (`saaras:v4`, codemix) and TTS (`bulbul:v3`, shubh). With Sarvam, recordings last up to 29 seconds and can be replayed locally. Initial transcription uses auto-detection unless a language has been selected. Without a key, compatible browsers can use their speech recognition service in the selected language. This may require internet access and microphone permission. Use the editable text field if speech is unavailable or fails. Review the transcript before continuing. A recognised seeded place is suggested for explicit confirmation, and duration remains editable. Status speech reads stored values; it is button-triggered rather than a spoken query parser. UI labels and sample issue terms support three languages; some explanatory and officer copy remains English.

Integration reviewed against official docs on 2026-11-30:
- https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api
- https://docs.sarvam.ai/api-reference/text-to-speech/convert

A private tracking link opens in the complaint's saved language. The language selector changes the displayed status and team and the spoken tracking update for that page. Without Sarvam, **Hear status** uses a matching on-device voice when the browser exposes one. The translated status stays readable on devices without a matching local voice. Audio is processed in memory and sent to Sarvam only when recording is enabled; local replay URLs are browser-local. Typed report text and its extracted fields remain in localStorage until submission; use a private device. See VERIFICATION.md for the speech checks.

Guided reporting speaks prompts and opens the microphone after each turn. It uses Sarvam for playback when configured and a matching on-device voice when available. Without a matching voice, the question stays visible and the form remains available. Browser speech recognition and installed voices vary by device and language. Rehearse live audio on the device you plan to use.

Optional `DATABASE_URL` may point to a Supabase PostgreSQL session pooler with `sslmode=require`. The role needs permission to enable vector and initialize tables. This connection was not credential-tested. The bundled local DB is the default.

## Development and checks

```sh
npm ci
npm run build
npm test
# with Compose running, real database integration tests:
TEST_URL=http://localhost:3000 npm test
```

PowerShell integration test: `$env:TEST_URL='http://localhost:3000'; npm test`.
The integration test creates persistent test complaints. It covers three-language linking, rejection, unsure review, idempotency/conflict, category separation, safety rank, authorization, officer updates, tracking and escalation.

For frontend development run `npm run dev`; Vite proxies `/api` to port 3000. Start the server separately with DATABASE_URL configured. Production serves frontend and API together on port 3000.

## Scope and next steps

This is a prototype with keyword extraction, fixed reporting locations and deterministic vectors. It has no government integration, real notification delivery, live geocoding or learned embeddings. Officer review can clear uncertain flags and correct routing; it does not merge incidents. Escalation/reopen requests are stored, and officers decide the status change. Sarvam speech is optional. Browser speech recognition depends on browser and language availability. Before a real pilot: validate translations, evaluate configured multilingual vectors, add audit history, durable sessions, stronger abuse controls, privacy/retention policies and actual municipal authorization.

Planned research: 10-15 resident usability sessions, then a one-ward pilot with about 100 residents and 3-5 municipal staff. These are plans, not completed studies. See the pitch deck and DEMO_SCRIPT.md. Recording, YouTube upload, public publishing and deployment remain with the team.

### Optional learned embeddings
Set `EMBEDDING_URL` to the full embeddings endpoint, `EMBEDDING_MODEL` to a multilingual model supporting eight output dimensions, and optionally `EMBEDDING_API_KEY`. The server sends `{input, model, dimensions:8}` and expects `{data:[{embedding:[...]}]}`. Configure before first initialization; seed and new reports use the same provider. Startup rejects a changed provider/model on an existing database to avoid mixed vector spaces. No fallback silently mixes remote and demo vectors. Provider errors preserve the client draft. This optional contract is implemented but was not tested with external credentials; eight dimensions trades retrieval quality for demo schema simplicity.
