// Base URL of the backend. Set VITE_API_URL in client/.env (see .env.example).
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
