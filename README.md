# PracticalHub AI

A React, Express, and MongoDB portal for college practical submissions. Teachers create classes and subject records, publish practical requirements and reference files, then review student PDFs. Students join with a teacher-issued class code, submit work, see feedback, and resubmit corrections. Cloudinary stores uploaded documents.

AI support has three teacher-controlled features: practical requirement suggestions, evidence review against a confirmed checklist, and feedback drafts. AI output is advisory; the teacher makes every review decision. AI is optional and the manual workflow remains available when no API key or quota is available.

## Project decisions

- Student signup asks for name, email, password, and role. It does not ask for roll number or college/class/subject details.
- Teachers enter the shared college, department, class, semester/year, and subject information when creating a class. Students inherit this context by joining with the class code; they do not type competing versions of the same academic details.
- A student roll number can be added later in Profile for teacher rosters and reports. It is not required to register or submit.
- Teachers define practicals and checklists once per subject. Students choose from those practicals rather than typing subject or practical names.
- Each resubmission keeps the previous PDF and its review outcome in version history.
- Teachers can attach up to five reference files to a practical; students can download them and AI checklist suggestions can use them.
- Teachers can issue a subject completion report after all of the student's practicals are approved. It has a unique ID, online verification page, QR code, and print layout.
- The QR image is requested from the free QRServer image endpoint and contains only the report verification URL; an internet connection is needed to load it.
- Student practical submissions must be PDFs. Reference materials may be PDFs or Word documents.

## Requirements

- Node.js 20 or newer
- MongoDB (local or Atlas)
- Cloudinary account for file storage
- Optional: Gemini API key from Google AI Studio for the three AI features

## Run locally

1. Configure and start the server:

   ```powershell
   cd server
   npm install
   Copy-Item .env.example .env
   # Fill in MONGO_URI, JWT_SECRET, and CLOUDINARY_* values in .env
   npm run dev
   ```

2. In a second terminal, configure and start the client:

   ```powershell
   cd client
   npm install
   Copy-Item .env.example .env
   npm run dev
   ```

3. Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). The server defaults to port 5000.

Cloudinary PDF delivery must be enabled for PDF previews and AI review. In Cloudinary settings, allow delivery of PDF and ZIP files. Keep all credentials in `server/.env`; do not put them in the client or commit `.env` files.

## Real email verification and notifications

Signup sends a six-digit code to the address entered. The account cannot log in until that code is verified. Codes expire after ten minutes, allow five guesses, and can be resent after a 60-second cooldown. Students receive an email when a teacher approves their work or requests a correction.

For a free local/demo sender, use a Gmail account with a Google App Password:

1. Turn on 2-Step Verification for the sender Google account.
2. Create an App Password in Google Account security. Google requires 2-Step Verification for App Passwords; see [Google Account Help](https://support.google.com/accounts/answer/185833).
3. Copy `server/.env.example` to `server/.env` and set `SMTP_USER` to that Gmail address, `SMTP_PASS` to the App Password, and `MAIL_FROM` to the same address.
4. Keep the App Password private. Do not commit `server/.env` or share its contents.
5. Restart the backend and test signup using an inbox you can open. Check Spam/Junk if the code does not appear.

The app uses Nodemailer SMTP transport; see its [Gmail setup guide](https://nodemailer.com/guides/using-gmail). Personal Gmail sending limits and delivery to Spam may apply. For a class deployment, use an address/domain you control and verify delivery and sending limits before relying on it.
## Gemini AI setup

AI calls run only from the Express server. The app uses Gemini's `generateContent` REST endpoint and sends PDFs as document data for multimodal review. The model name and optional fallback list are configurable in `server/.env.example`:

```env
GEMINI_API_KEY=your_key_from_google_ai_studio
GEMINI_MODEL=gemini-3.8-flash
GEMINI_FALLBACK_MODELS=gemini-3.5-flash-lite
AI_RATE_LIMIT_PER_MIN=6
```

Create a key in Google AI Studio, add it to `server/.env`, and restart the backend. Do not expose the key in React. AI Studio availability, model access, free quotas, regional eligibility, and data terms can change; check the current model list and limits in AI Studio before relying on a model. If AI is unavailable or quota is exhausted, teachers can continue reviewing manually.

### The three AI workflows

1. **Requirement builder:** the teacher gives a practical title, aim, instructions, and optionally its manual. AI suggests criteria. The teacher edits and confirms the checklist; only confirmed criteria are used for submissions.
2. **Evidence reviewer:** a teacher can ask AI to check a submitted PDF against the confirmed criteria. Results include findings and evidence hints. The output is stored as an advisory analysis and does not alter submission status.
3. **Feedback assistant:** AI drafts constructive feedback from the practical context, findings, and an optional teacher note. The teacher edits and submits the actual decision and comment.

Treat uploaded documents as untrusted evidence. AI output can be incorrect or incomplete. The teacher must inspect the original work and retain the final decision.

## Main workflow

### Teacher

1. Register with a teacher account and log in.
2. Create a class, entering the authoritative college and class details and its subjects. Share the generated class code.
3. Open a subject and create practicals with aim, instructions, deadline, reference files, and a confirmed checklist.
4. Review submissions, optionally use AI, and approve or request a correction with feedback.
5. Open a practical's class report to see every enrolled student, overdue work, and status counts; download the report as CSV.

### Student

1. Register without a roll number or academic details.
2. Join the teacher's class with its code.
3. Open a subject practical, read the requirements, and upload a PDF.
4. Check the result and teacher feedback. If correction is requested, upload a new version; earlier PDFs and decisions remain in history.

## Structure

```text
client/  React + Vite frontend, pages, reusable components, and API state
server/  Express API, MongoDB models, access middleware, Cloudinary and AI services
```

## Configuration reference

See `server/.env.example` and `client/.env.example`. MongoDB must be reachable from the backend. `CLIENT_URL` controls allowed browser origins. Use a long, unique `JWT_SECRET` outside local demos.
"# PSP-AI" 
