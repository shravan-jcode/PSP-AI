// utils/cookieHandler.js

const isProduction = () => process.env.NODE_ENV === 'production';

// Options are shared so that clearing the cookie uses exactly the same attributes as setting it.
// In production the frontend and API are normally on different domains, which needs
// SameSite=None (and therefore Secure). In development "lax" works fine on localhost.
export const cookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: isProduction() ? 'none' : 'lax',
    path: '/',
});

// Generate and set the JWT in an HTTP-Only cookie
export const createHttpOnlyCookie = (res, token) => {
    res.cookie('jwt', token, {
        ...cookieOptions(),
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days, matching the JWT expiry
    });
};

export const clearAuthCookie = (res) => {
    res.clearCookie('jwt', cookieOptions());
};
