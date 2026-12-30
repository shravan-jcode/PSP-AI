// middleware/aiRateLimit.js
// Small in-memory limiter so one teacher cannot burn the whole free Gemini quota.
// (Resets when the server restarts - fine for a college project.)
const hits = new Map(); // userId -> [timestamps]

export const aiRateLimit = (req, res, next) => {
    const limit = Number(process.env.AI_RATE_LIMIT_PER_MIN) || 6;
    const now = Date.now();
    const key = String(req.user._id);

    const recent = (hits.get(key) || []).filter((t) => now - t < 60_000);
    if (recent.length >= limit) {
        const wait = Math.ceil((60_000 - (now - recent[0])) / 1000);
        return res.status(429).json({ message: `You are using AI very quickly. Please wait about ${wait} seconds and try again.` });
    }

    recent.push(now);
    hits.set(key, recent);
    next();
};
