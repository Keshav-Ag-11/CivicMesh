# CivicMesh - Round 2

Voice-first civic reporting prototype for Bengaluru. Residents can report an issue in Kannada, Hindi or English, link it to an existing incident, and hear its stored status. Officers can review and route incidents, update their status, and see them on a map. **All departments, receipts and tracking are simulated.**

## Run locally

With Docker Compose available, run this from the repository root. On Windows, start Docker Desktop's Linux engine first.

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). Compose starts the app and PostgreSQL 17 with pgvector. The app initializes its schema and seeds **50 demo incidents at 50 distinct Bengaluru locations (17 Low, 17 Medium, 16 High)**. Existing installations replace old standalone demo fixtures once, preserving submitted complaints and legacy incidents with linked complaints or tracking requests.

The core demo runs without an `.env` file, API keys or a Supabase account. Street tiles and browser speech recognition may require internet access. Run `docker compose down` to stop the app. The `civicmesh-data` volume retains database records across restarts.

Click **Officer workspace** and use `civicmesh-demo`, the local password when `DEMO_MODE=true` (the Compose default). When demo mode is off, officer sign-in uses `OFFICER_PASSWORD`. For a public deployment, use a strong officer password, `COOKIE_SECURE=true`, HTTPS and a security review. Officer sessions expire after eight hours and clear on restart.

## Four judge cases

For a guided walkthrough, select **English** and **Start voice report**. Wait for **Listening** and say “Blocked drain for four days at Indiranagar 100 Feet Road.” Answer **no** to immediate danger and **yes** to blocked access. On the readback, say **change duration** and give the corrected number of days when prompted. Say **confirm** to review nearby reports. Say **link one** if the seeded drain is match 1, or use the number shown. Say **separate** to file independently or **unsure** to file separately for review. When there is no match, say **submit**. The receipt is read aloud when playback is available. **Use the form** carries the draft into the report form.

1. **Link a report.** In the form, select **Report an Issue**, enter `Blocked drain for 4 days` and click **Use this text**. Confirm four days and **Indiranagar 100 Feet Road**. Select **No immediate danger**, tick **Access is blocked**, and click **Review**, then **Confirm summary & check nearby issues**. Choose **Link my report** on the seeded drain and open **Track this complaint**.
2. **Link across languages.** Repeat with `ಚರಂಡಿ ಮುಚ್ಚಿದೆ 4 ದಿನ` in Kannada and `नाली बंद है 4 दिन` in Hindi. Select the same location and link both reports to the same drain. Each new receipt has a unique CM reference and private link. After three new reports, a fresh seeded drain shows four linked complaints.
3. **File a different issue.** Report `pothole` at the same location. The drain is in a different category and stays separate. Choose **Submit report** when there is no match. To try other duplicate choices on a matching drain, use **Report separately** or **I’m not sure, send for review**.
4. **Check safety and status.** Report `Exposed wire` at the same location with a duration of zero days and confirm immediate danger. The app displays **Call 112 now**. File a separate report. In **Officer workspace**, filter by **Electrical** and find the wire marked **High**. Switch to **Drainage**, set the original drain to **In Progress**, and click **Save incident**. On the first private link, click **Refresh status** and **Hear status** if audio is available. The tracking page also checks for updates every five seconds. It offers **Request escalation** on open incidents and **Request reopening** on resolved incidents.

Residents can file without an account. Each tracking link contains a private 256-bit token and gives its holder access to that complaint. Keep tracking links private.

## Officer map and reporting locations

The **Bengaluru incident desk** shows priority pins and a weighted heatmap on OpenStreetMap. Incidents at identical coordinates share a pin. The department filter and **Refresh queue** apply to both the map and the queue. Pins and the queue remain available if the street tiles fail to load. OpenStreetMap tiles require internet access and use no API key. See the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/).

Demo pins use approximate locations adapted from [KSRSAC Bengaluru ward data published by DataMeet](https://github.com/datameet/Municipal_Spatial_Data/tree/master/Bangalore) under [CC BY-SA 2.5 India](https://creativecommons.org/licenses/by-sa/2.5/in/). New reports can use three confirmed intake locations: **Indiranagar 100 Feet Road**, **Koramangala 5th Block**, and **Jayanagar 4th Block**. The form can suggest the nearest of these places using device location. CivicMesh stores the confirmed place's coordinates.

## Implementation

- [`src/GuidedReport.jsx`](src/GuidedReport.jsx) handles the turn-by-turn voice flow. [`src/main.jsx`](src/main.jsx) handles the form, receipts, private tracking and officer workspace. [`src/IncidentMap.jsx`](src/IncidentMap.jsx) renders the Leaflet map.
- [`server/index.js`](server/index.js) serves the frontend and API, revalidates duplicate choices during registration, handles retries and officer authorization, and makes server-side speech requests.
- [`server/domain.js`](server/domain.js) handles multilingual keyword extraction, deterministic vectors, safety priority and validation.
- [`db/schema.sql`](db/schema.sql) defines the database. [`db/seed.js`](db/seed.js) installs and upgrades demo fixtures in a transaction.

Duplicate candidates must be open, in the same category, within 100 metres, and have a cosine similarity of at least 0.80. The default eight-dimensional vectors share issue categories across the three languages. Unrecognised issues route to **Manual Review**. Immediate danger ranks **High**, blocked access or a duration of at least three days ranks **Medium**, and routine issues rank **Low**. Higher-risk linked reports can raise an incident's priority and shorten its demo deadline. The queue sorts by priority and then deadline.

## Optional speech and database

To enable Sarvam in Compose, copy [`.env.example`](.env.example) to `.env`, set `SARVAM_API_KEY`, and rerun `docker compose up --build`. The JavaScript backend uses direct REST requests with one key for both models. Keep the key in the local environment.

- **Speech input** uses Saaras v4 (`saaras:v4`) in `codemix` mode. Guided recording uses the selected language. The form can request auto-detection before a language is explicitly selected. Sarvam recordings last up to 29 seconds, and the report form offers local replay. [Sarvam speech-to-text docs](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api)
- **Speech output** uses Bulbul v3 (`bulbul:v3`) with the `shubh` voice to read prompts, summaries, receipts and the stored status. [Sarvam text-to-speech docs](https://docs.sarvam.ai/api-reference/text-to-speech/convert)

The keyless demo uses browser recognition and matching on-device voices where available. Allow microphone access and test both input and playback on the device you plan to use. The editable report form and written questions are available as fallbacks. The landing page, guided prompts, duplicate review, tracking status and officer workspace labels support Kannada, Hindi and English. Some controls and explanatory text remain in English.

A private tracking link opens in the complaint's saved language. The language selector changes the displayed status and team and the language used by **Hear status**. The page reads the stored update when the resident presses that button. Report drafts are kept in the browser's local storage until submission.

For an external database, set `DATABASE_URL` to a PostgreSQL connection string with pgvector support and permission to initialize the schema. The example also documents using a Supabase session pooler with `sslmode=require`. Without an override, Compose uses its own PostgreSQL service.

## Development and checks

Use Node.js 24 for local development and tests.

```sh
npm ci
npm run build
npm test
```

`npm test` runs the domain, voice-command and seed checks. With a clean Compose demo running, set `TEST_URL` to enable the HTTP integration test. Use a disposable demo database because the test creates complaints and updates stored incidents.

```sh
TEST_URL=http://localhost:3000 npm test
```

In PowerShell, set `$env:TEST_URL = 'http://localhost:3000'` and then run `npm test`. The integration test covers multilingual linking, separate reports, retries, officer permissions, status updates and escalation. The [GitHub Docker smoke workflow](.github/workflows/compose-smoke.yml) starts the app without credentials and runs these checks.

For frontend development, leave the Compose app running and run `npm run dev`. Vite proxies `/api` to the backend on port 3000. To run the built app directly, configure `DATABASE_URL` for a reachable pgvector database and run `npm start` after `npm run build`. Set `DEMO_MODE=true` in the server environment if you want the local demo sign-in.

## Scope and next steps

The default prototype uses keyword extraction, fixed reporting locations and deterministic vectors. Officers can review uncertain reports, clear the review flag, correct routing and update status. Residents decide whether to link at intake. Escalation and reopening requests are stored for simulated officer review. A municipal pilot would require a department partner, translation and matching evaluation, and operational privacy and security controls.

The proposed evaluation starts with 10–15 resident usability sessions, followed by a one-ward pilot with about 100 residents and 3–5 municipal staff. See the [idea deck](CivicMesh_Pitch_Deck.pdf).

### Optional learned embeddings

Set `EMBEDDING_URL` to the full OpenAI-compatible embeddings endpoint, `EMBEDDING_MODEL` to a multilingual model supporting eight output dimensions, and `EMBEDDING_API_KEY` if the provider requires one. The server sends `{input, model, dimensions:8}` and expects `{data:[{embedding:[...]}]}`. Configure this before the database's first startup so demo incidents and resident reports use the same vector space. Switching providers or models on an initialized database requires reindexing. This optional integration has yet to be verified with external credentials.
