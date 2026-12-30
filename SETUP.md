# Setup guide

The full guide (including the **free Gemini AI setup**) is in [README.md](./README.md).

## Short version
```bash
cd server && npm install && cp .env.example .env   # fill MONGO_URI, JWT_SECRET, CLOUDINARY_*, GEMINI_API_KEY
npm run dev

cd ../client && npm install && cp .env.example .env
npm run dev                                         # http://localhost:5173
```

* Free Gemini key: https://aistudio.google.com/apikey (no billing). Without a key everything works except the AI buttons.
* Cloudinary → Settings → Security → tick **Allow delivery of PDF and ZIP files** (needed for previews and AI).
* Requirements: Node.js 20+, MongoDB (Atlas free tier is fine), free Cloudinary account.

See the Troubleshooting table in the README, and CHANGELOG.md for what changed.
