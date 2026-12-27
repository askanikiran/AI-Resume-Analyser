# ResumeAI backend

Run from this directory with `npm run build` then `npm start`. The API defaults to port 5000 and requires MongoDB.
If port 5000 is already in use, check whether this backend is already running before starting another instance. The health endpoint is `GET /api/health`.

## Configuration
Set `MONGODB_URI`, `CLIENT_URL` and a `JWT_SECRET` of at least 64 characters in `.env`. `PORT` and `NODE_ENV` are optional. Do not commit secrets.
Email verification and password reset require `RESEND_API_KEY` and `MAIL_FROM`. The client must implement `/verify-email` and `/reset-password` pages that POST the token from the URL fragment to the API.
AI analysis is disabled unless `AI_PROVIDER_ENABLED=true` and `OPENAI_API_KEY` are set. Enabling it sends extracted resume text and the job description to OpenAI.

## API
Auth under `/api/auth`: POST `/register` (name, email, password), `/verify-email` (token), `/resend-verification` (email), `/login` (email, password), `/logout`, `/forgot-password` (email), and `/reset-password` (token, password); GET `/me`. POST requests use JSON.
Login sets an HttpOnly session cookie. Browser requests must include credentials. The frontend origin must match `CLIENT_URL`. Verification is required before login.
POST `/api/analyses` requires a signed-in verified user and multipart form data: one `resume` PDF or DOCX (maximum 5 MB) and optional `jobDescription` (maximum 20,000 characters). GET `/api/analyses` returns the latest 50; GET and DELETE `/api/analyses/:id` operate only on the current user's records.
The raw file and extracted resume text are not stored. Filename, job description and analysis result are stored in MongoDB. Results include a score, summary, strengths, improvements and missing keywords.

## Integration and testing
The existing frontend is not yet connected to these endpoints. Configure email and AI services and test verification, reset, upload, analysis and history end-to-end before deployment. The build and unauthenticated analysis guard have been checked; live email and AI flows have not.