# Deploy ResumeAI as a hosted portfolio demonstration

## Architecture
Browser -> one HTTPS Render Docker web service -> Express API and compiled React frontend. MongoDB Atlas stores account data and reports; the existing email service and AI service receive requests from Express. A Python virtual environment built into the container runs report and document export. No Ollama, no separate local Python server, no laptop required after deployment.

## 1. Before pushing
Use the updated project root (where Dockerfile, frontend and backend are located). If your local Git repository already exists, apply the updated files in that root and keep its .git directory. Otherwise extract the project into a new root and copy your own backend/.env only for local testing. Keep all secrets out of Git. The provided example contains empty values only. Check git status and any committed history before pushing. If a secret was previously committed, revoke/rotate it; removing the file from the latest commit does not remove past exposure.

Optional final local check using Node 24 and Python:
    cd frontend
    npm ci
    npm run build
    npm run lint
    cd ../backend
    npm ci
    python -m pip install -r requirements.txt
    npm test

If dependencies are already installed with the same lockfiles, skip npm ci. Stop old servers before reinstalling. Run backend npm run dev and frontend npm run dev as before.

## 2. Push to GitHub
Create a new empty private GitHub repository named resumeai (no auto-created README if the local repo already contains files). From the project root check:

    git status
    git remote -v

If the project is not a Git repository yet:
    git init
    git branch -M main

Review files before adding. Confirm .env, local secrets, node_modules, and dist are ignored. Stage the selected project files:
    git add .
    git diff --cached --stat
    git status --short

If .env or credentials appear, STOP before committing. Remove them from staging and rotate any already-exposed secrets. When staged contents are safe:
    git commit -m "Prepare ResumeAI portfolio deployment"

If there is no existing origin:
    git remote add origin https://github.com/YOUR_USERNAME/resumeai.git
    git push -u origin main

For an existing correct origin and branch, use git push. Never replace another project's remote accidentally. Verify the remote repository shows Dockerfile and BOTH frontend and backend folders. Do not upload your local .env file.

## 3. Create one Render Web Service
Go to https://dashboard.render.com/ and select New > Web Service, connect your new GitHub repository, choose its branch. Choose Docker and the Free compute plan, leave Root Directory blank (repository root), Dockerfile path ./Dockerfile and Docker Command blank (uses the image CMD). Set health check path to /api/health. Choose a region appropriate for MongoDB and eligible AI use. No separate Vercel or Python service is needed. Do not use an older native Node-only render.yaml. No Blueprint is required.

Set the environment values privately in the Render dashboard:
- NODE_ENV=production
- MONGODB_URI: a dedicated least-privilege Atlas database user's connection string for the demo database. Avoid copying production/private-user data into the demo.
- JWT_SECRET: a private random value at least 64 characters. Generate locally with node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
- RESEND_API_KEY: your existing mail key.
- MAIL_FROM: approved sender. The test resend.dev sender is restricted to your own account email.
- PORTFOLIO_MODE=true
- DEMO_ALLOWED_EMAILS: your existing verified test login email, or comma-separated approved adult demo accounts.
- AI_PROVIDER=gemini
- AI_PROVIDER_ENABLED=false initially. Enable it only after checking the provider's free-tier requirements, billing disabled, and intended demo audience/use.
- GEMINI_API_KEY: your own private key, if using the eligible demo.
- GEMINI_DEBUG=false (temporarily set true for diagnostics if needed).

CLIENT_URL defaults to Render's RENDER_EXTERNAL_URL automatically. If you set it manually, use the exact deployed HTTPS origin, with no path, no localhost. In Docker, PORT and PYTHON_BIN already have defaults. Vite's production API base is /api. Do not set VITE_API_URL to localhost or put private keys in VITE_ variables.

The Docker image defaults to PORTFOLIO_MODE=true. It requires a nonempty list of invited accounts at startup. Guests can see the landing site. Only invited, email-verified accounts can use authenticated features. This is intentional for a controlled, zero-budget demo. Local development still defaults to open registration. An account allowlist does not verify age, location, identity or anonymity; the owner is responsible for checking eligibility of invited demo use.

## 4. Enable Atlas network access
Use Render service details > Connect > Outbound to get the region's outbound IP ranges. In MongoDB Atlas, add these ranges to the project's IP access list (and retain your local IP if needed). Avoid the global 0.0.0.0/0 rule. Use a strong separate DB user with read/write access only to the demo database. Render's regional IP ranges are shared; password and TLS remain important. Then redeploy or restart if the previous startup failed to connect.

## 5. Verify on the deployed HTTPS site
- /api/health must return 200 with database connected.
- Guest home and direct refresh on /dashboard work; uninvited accounts cannot use authenticated features.
- Sign in with invited verified test account and verify cookies and logout. Test mail delivery/reset with the actual deployed URL.
- Enable the AI provider only for eligible, fictional or fully anonymous demo data and run the bundled fresher and experienced samples in samples/ with their matching job descriptions. Check the experience-weighted breakdown and check depth and consistency of ATS report and writing suggestions, save a revision, open history, download and share report PDF, then export supported sample changes.
- Refresh the report URL and confirm the correct account owns it. Check mobile.
- Confirm deployed logs don't leak resume text, keys or credentials. Check free usage dashboards after the test.

## Costs and limits
A Free Render web service spins down after idle time and can cold-start slowly. Free instance hours and network/build quotas are limited. Do not upgrade or add paid instances. Check your workspace limits and spending settings before deploying. Keep Atlas and the AI project on eligible free-tier plans. The app cannot verify billing status or guarantee a zero invoice; don't link a billing-enabled AI project. Resend's test sender can only send to the account email; public email registration needs a verified domain or alternate configured email service.

The externally hosted free-tier demo is not an unrestricted real-resume production service. Free-tier model inputs must exclude personal, sensitive and confidential material. Use only fictional or fully anonymous inputs. The inline notice and screening are not proof of anonymity. Read https://ai.google.dev/gemini-api/terms before enabling, and restrict access to eligible adults, regions and professional/business purposes. For a real public production launch, revisit access, privacy, retention/deletion, abuse prevention and service capacity.

## What has been validated
Local frontend production build, frontend lint, 13 backend tests (including production SPA routes, health response without DB, auth guard, and invited account access), PDF generation and five document export checks. AI and database dependencies were mocked for the automated checks; no new live services or paid requests were used. Docker and Render CLI are not installed in the testing environment, so the actual image build, deployment, memory behavior, external DB and email service remain to be verified on Render.

References:
- https://render.com/docs/docker
- https://render.com/docs/free
- https://render.com/docs/outbound-ip-addresses
- https://resend.com/docs/knowledge-base/403-error-resend-dev-domain
- https://www.mongodb.com/docs/atlas/security/ip-access-list/
