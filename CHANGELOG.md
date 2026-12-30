# Changelog

## v2.0 – AI + consistent data
* **Signup** asks only for name, e-mail, password and role. No college, no roll number.
* **Roll number** is added later in Profile (required before submitting, unique inside a class).
* **Teacher enters all college data** when creating a class: college, department, class, semester, academic year, subjects and subject codes. Students inherit it by joining.
* **Teacher-defined practicals** (`PracticalTask`): number, title, aim, instructions, deadline, optional manual. Students choose a practical instead of typing one.
* **AI (Gemini free tier):** checklist builder, multimodal evidence reviewer, feedback drafting assistant. Advisory only.
* Teacher comment on approval, full-screen document viewer, class roster page, per-practical status counts.
* `server/app.js` split from `server.js`; automated tests added (`npm test`).
* Empty `utils/APIError.js` filled in.

## v1.1 – earlier fixes (kept)

**Server**
* `package.json` was missing `"type": "module"` and a `start`/`dev` script, so the server could not start. Added both.
* CORS origin was hard-coded; it now reads `CLIENT_URL` (the old `.env.example` also pointed to the wrong port, 3000).
* Server now waits for the database connection, validates required env vars and logs clear errors.
* Cookie settings work in development *and* on separate production domains; logout clears the cookie with the same options.
* Login / signup trim and lower-case the e-mail, so `User@Mail.com` and `user@mail.com` are the same account.
* College names are compared case-insensitively when creating / joining classes.
* **Resubmission** now works: the API returns `classId` and `subjectId`, and a resubmitted practical updates the rejected record (status back to Pending, upload counter +1, old file deleted) instead of creating a duplicate. Re-submitting a practical that is pending or already approved is blocked.
* Files are streamed to Cloudinary and keep their `.pdf` / `.docx` extension, so previews work.
* Upload limit corrected to 10 MB (code said 70 MB), file extension is checked as well as MIME type, and upload errors return 400 with a readable message.
* A teacher could previously open any submission by ID; it is now limited to the assigned teacher.
* Internal error messages are no longer leaked to the client; null-safe handling for deleted users / classes.

**Client**
* Refreshing the page no longer kicks a logged-in user to the login page (auth state is restored before routes render).
* Logging out / in as someone else no longer shows the previous user's cached data.
* API URL comes from `VITE_API_URL` instead of being hard-coded in three files.
* `/profile` is protected; unknown URLs show the 404 page; wrong-role users are redirected to their own dashboard.
* Profile page reads the logged-in user from the store (it showed stale data before) and shows the real class count.
* Resubmit button now works and pre-fills the practical number; the chosen subject is pre-selected on the submit page.
* Teachers can create a class with several subjects (comma separated); "Submissions" links on the dashboard now filter by class.
* Document preview always offers an "Open file in a new tab" link.
* All ESLint errors fixed; production build passes.

---

