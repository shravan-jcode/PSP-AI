// config/cors.js
// Which browser origins may call the API.
//  - Origins listed in CLIENT_URL (comma separated) are always allowed.
//  - In development, ANY localhost / 127.0.0.1 port is allowed, so it does not
//    matter whether Vite starts on 5173, 5174, 3000...
const listed = () =>
    (process.env.CLIENT_URL || '')
        .split(',')
        .map((o) => o.trim().replace(/\/$/, ''))
        .filter(Boolean);

const isLocalhost = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

export const isOriginAllowed = (origin) => {
    if (!origin) return true; // curl / Postman / same-origin requests
    if (listed().includes(origin.replace(/\/$/, ''))) return true;
    if (process.env.NODE_ENV !== 'production' && isLocalhost(origin)) return true;
    return false;
};

export const corsOptions = {
    origin: (origin, callback) => {
        if (isOriginAllowed(origin)) return callback(null, true);
        console.warn(`CORS blocked origin: ${origin}. Add it to CLIENT_URL in server/.env`);
        return callback(null, false); // browser blocks it; no server crash
    },
    credentials: true,
};
