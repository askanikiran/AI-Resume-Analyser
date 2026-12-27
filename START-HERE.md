# ResumeAI Studio
## Upgrade on Windows
1. Extract this full project into a fresh folder. Keep your old project as a backup. Copy your own backend/.env from the old project into backend/.env here. Keep any external LOCAL_SECRETS_PATH accessible. Never share keys or commit .env. Stop old dev servers.
2. Use Node 24 and Python 3.11 or 3.12. The new report PDF requires ReportLab. From the extracted root in VS Code PowerShell run

    cd backend
    npm ci
    python -m pip install -r requirements.txt
    npm test
    npm run dev

3. In a second terminal from the extracted root

    cd frontend
    npm ci
    npm run lint
    npm run build
    npm run dev

Open http://localhost:5173. Match CLIENT_URL exactly. The backend defaults to http://localhost:5000. Use PYTHON_BIN in backend/.env if python3 or python cannot be found. For additional export tests install python-docx then run python tests/export_test.py from backend.

## Included in this release
- Redesigned responsive dashboard, ATS report, upload and saved reports pages.
- Dedicated writing editor, profile and settings pages, with the existing sidebar and mobile drawer.
- Full report PDF, sharing, draft history and best-effort original-file export.
- One initial Gemini request for eligible uncached text, with stricter report parsing and safer per-edit validation.
- Updated backend profile endpoint, automated tests, fictional sample and UI screenshots using mock data.

Both TypeScript builds and frontend lint passed. The one-step flow removes the payload confirmation dialog and uses provider-neutral UI, while retaining the data-use notice and internal debugging logs. The backend test suite passed 13 tests and Python export checks passed. Browser checks used mocked API responses, not a new live Gemini or MongoDB session. No external AI requests were made during these tests.

## Configuration
Keep MONGODB_URI, JWT_SECRET (64+ characters), CLIENT_URL, RESEND_API_KEY and MAIL_FROM. Use NODE_ENV=development locally. A verified sender is needed to email other users. Existing login and verification remain in place. My profile lets signed-in users update their name and target role; email remains read-only. Settings includes device-local appearance preferences and password reset using the existing mail flow. If you used VITE_API_URL keep it pointing to the backend with /api.

## Gemini
No credentials are bundled. Set these backend environment variables and restart

    GEMINI_DEBUG=true
    AI_PROVIDER=gemini
    AI_PROVIDER_ENABLED=true
    GEMINI_API_KEY=your_private_key

The app does not check billing or enforce a spending cap. Leave billing disabled. Review https://ai.google.dev/gemini-api/terms and https://ai.google.dev/gemini-api/docs/pricing for region, audience and usage requirements before enabling. If unsure use AI_PROVIDER_ENABLED=false. This disables fresh analyses. No local scoring or writing fallback is installed. Enabled Gemini mode reports errors and allows manual retry rather than silently switching. One call per uncached submission, including manual reanalysis. No promise of continuous availability.

## One-click analysis and data use
The app server receives the original upload and optional job description. The exact bundled demo with the sample role or blank role sends all fictional lines directly to Google, including synthetic contact details. Other inputs must also be fictional or fully anonymised before upload. Check the original document and job description before choosing Analyse. The single action confirms eligibility and submits the analysis request; no extracted-text preview is returned to the browser before analysis. Google may use free-tier inputs and outputs to improve products and human reviewers may see them. Permission alone does not make prohibited data eligible.

Start with fictional or already anonymous material. The app skips likely contact and identifying lines on the server, but cannot identify every person or organization. Use only non-identifiable inputs. The provider-neutral inline notice informs users of external AI processing, with data-use details in the FAQs; the filter is an additional precaution, not proof of anonymity. There is no vocabulary list or minimum word count. Technical terms and percentages can pass. Work titles, explicit anonymous duration statements and approximate duration derived locally from clearly formatted work-period ranges can contribute to the experience category. Derived lines omit calendar dates and organization names and are never edited. A date range does not prove relevant or continuous tenure. Scores reflect only eligible lines, up to 200 per input and 900 characters per line. The original searchable file still needs 40 extracted characters. Scans need conversion first.

Use Gemini only for eligible professional or business projects for adults in supported locations. Do not enable it for a consumer service, for an audience likely to include minors or in regions requiring paid service such as the EEA, UK and Switzerland. This app does not independently verify age, location, audience or billing status. Restrict access before deployment. See Google's linked terms above.

After the user selects Analyse, the backend extracts, filters and analyses the text in one request. One Gemini 3.1 Flash-Lite request returns five weighted marks: relevant work/practical experience (30), skills/qualifications (25), keywords (20), achievements/impact (15), writing (10), evidence, strengths, improvements, missing keywords and sentence edits. The backend checks each category against its own maximum and sums the marks. The same prompt evaluates experienced professionals and freshers according to the documented career and target role. Entry-level applicants get credit for internships and practical projects; explicit required experience remains a real gap when not evidenced. No automatic retries. Opening a saved report, reviewing suggestions, saving and downloading use no Gemini calls. The full text stays available in your own editor. Verify every suggested edit. AI can change meaning or miss mistakes.

## Experience-weighted ATS rubric
The new report has five expandable categories out of 30, 25, 20, 15 and 10. To test both career stages, use the included samples/Fresher-Sample.pdf and samples/Experienced-Sample.pdf with their matching fictional role descriptions in samples/TEST-JOBS.md. Scores are model estimates and not guaranteed employer ATS results. The same single structured-response request generates the complete score and writing suggestions. Do not upload personal, confidential or sensitive information.

## Try it
Sign in and open New analysis with empty fields. Click Try sample resume. This uses Sample.pdf and the role React, TypeScript, Docker. The sample contains intentional mistakes such as “teh dashboard”. You can also upload Sample.pdf manually with that role or a blank role.

Check the backend terminal after npm run dev. Ignore npm test logs, which use mocks. Match the run ID across gemini.request, gemini.response (status 200), gemini.finish, gemini.validated and report.saved. The validated event should contain calls=1, atsScore and writingSuggestions. writingSuggestions is a count. skippedSuggestions counts malformed, unsafe or unmappable edits discarded without rejecting a valid ATS report. An invalid core report still fails. If zero, the model supplied no actionable changes. Check Review now for actual corrections. A saved report should match the logged score. Accepting suggestions and reopening reports should leave processCalls unchanged. That counter measures attempted Gemini fetches since this server process started, not billing. Debug logs default on in development. Set GEMINI_DEBUG=false to turn them off.

Repeated identical submissions return cache.hit with calls=0. To test a fresh request without deleting anything, upload the sample once with the job blank instead of the preset role. A modified document or different role uses the same one-step analysis with the eligibility confirmation at the action. A canceled request may already have consumed quota.

Save before navigating. Writing review now highlights the original sentences and pairs them with selectable corrections. Accept or dismiss individual suggestions, filter them, undo or redo changes, and save, compare or restore versions. Manual draft edits can be undone; anchored suggestions are paused in manual mode. Reanalyse after edits for a separate score. Identical documents with matching file name, job, owner and scoring rubric reuse a stored report. The new experience-weighted rubric uses a separate cache identity; older four-category reports remain intact and score comparisons use the same rubric only. Version limit is 20 per analysis. Reports from before this update may lack source text; upload again for review.

Download PDF generates an evaluation, including suggested edits and accepted indexes. Share uses your device's native share panel or downloads a copy. No public links. For a corrected document choose Export with original file and reselect the source with identical extracted text. DOCX and PDF export is best effort. Complex fonts, text split across runs, changed line counts and overflow can require TXT export. Verify the final document. Save drafts before leaving.

## Hosted portfolio demo
See DEPLOYMENT.md for the Docker-based hosting instructions, GitHub setup and private environment variables. The hosted Docker setup defaults to invited-account mode. Local development is unchanged unless you explicitly enable it. Docker and live deployment remain unverified.

## Before public release
This release stores extracted text, job descriptions, scored reports and drafts in MongoDB under the authenticated account until report deletion. Raw source files are not stored. Disclose retention, protect database access and backups, establish account deletion procedures and review privacy and library licences including PyMuPDF before launch. For production use HTTPS and same-origin /api, build both projects with dev dependencies, install Python requirements on the host and run npm start in backend with NODE_ENV=production and the public CLIENT_URL. Verify existing users, email links, MongoDB, browser sharing and Gemini with your own configuration. No cloud deployment is included.
