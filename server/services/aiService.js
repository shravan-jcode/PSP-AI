// services/aiService.js
// The ONLY file that talks to Google Gemini. The rest of the app calls
// generateJson(), so switching to another model/provider later means changing
// this one file.
//
// Uses the free Gemini API (https://aistudio.google.com/apikey) over plain REST,
// so there is no extra SDK to install or keep up to date.
import { AIError } from '../utils/AIError.js';

const DEFAULT_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
// GEMINI_API_BASE is only used by the automated tests (to point at a fake server)
const apiBase = () => process.env.GEMINI_API_BASE || DEFAULT_API_BASE;
const REQUEST_TIMEOUT_MS = 120_000;

export const isAIConfigured = () => Boolean(process.env.GEMINI_API_KEY?.trim());

export const getModelList = () => {
    const main = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
    const fallbacks = (process.env.GEMINI_FALLBACK_MODELS ?? 'gemini-3.5-flash-lite')
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
    return [...new Set([main, ...fallbacks])];
};

export const getChecklistModelList = () => {
    const primary = process.env.GEMINI_CHECKLIST_MODEL?.trim() || 'gemini-3.5-flash-lite';
    const fallbacks = (process.env.GEMINI_CHECKLIST_FALLBACK_MODELS || '').split(',').map((model) => model.trim()).filter(Boolean);
    return [...new Set([primary, ...fallbacks])];
};

// The model sometimes wraps JSON in ```json fences or adds a sentence around it
export const parseJsonLoose = (text) => {
    if (typeof text !== 'string') return null;
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try {
        return JSON.parse(cleaned);
    } catch {
        const start = cleaned.indexOf('{');
        const end = cleaned.lastIndexOf('}');
        if (start !== -1 && end > start) {
            try {
                return JSON.parse(cleaned.slice(start, end + 1));
            } catch {
                return null;
            }
        }
        return null;
    }
};

const friendlyHttpError = (status, apiMessage = '') => {
    const msg = apiMessage.toLowerCase();
    if (status === 400 && (msg.includes('api key') || msg.includes('api_key'))) {
        return new AIError('The Gemini API key is invalid. Check GEMINI_API_KEY in server/.env.', 502);
    }
    if (status === 400 && (msg.includes('pdf') || msg.includes('document') || msg.includes('password') || msg.includes('no pages'))) {
        return new AIError('Gemini could not read this PDF (it may be corrupt or password-protected). Review it manually.', 422);
    }
    if (status === 400) {
        return new AIError(`Gemini rejected the request: ${apiMessage || 'bad request'}`, 502);
    }
    if (status === 401 || status === 403) {
        return new AIError('Gemini refused the request. Check that GEMINI_API_KEY is correct and the key is allowed to use the Gemini API.', 502);
    }
    if (status === 429) {
        return new AIError('The free Gemini quota is used up for now (per-minute or daily limit). Wait a minute and try again, or review manually.', 429);
    }
    if (status === 404) {
        return new AIError('The configured Gemini model was not found. Update GEMINI_MODEL in server/.env.', 502);
    }
    return new AIError('Gemini is temporarily unavailable. Please try again, or review manually.', 503);
};

// Statuses worth trying the next model for (quota / overload / retired model)
const SHOULD_FALL_BACK = new Set([404, 429, 500, 502, 503, 504]);

const callModel = async (model, body, apiKey, timeoutMs = REQUEST_TIMEOUT_MS) => {
    let response;
    try {
        response = await fetch(`${apiBase()}/${encodeURIComponent(model)}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(timeoutMs),
        });
    } catch (err) {
        const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
        return {
            ok: false,
            status: timedOut ? 504 : 503,
            error: new AIError(
                timedOut ? 'Gemini took too long to answer. Please try again.' : 'Could not reach Gemini. Check the server\'s internet connection.',
                timedOut ? 504 : 503
            ),
        };
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        return { ok: false, status: response.status, error: friendlyHttpError(response.status, payload?.error?.message) };
    }
    return { ok: true, payload };
};

const extractText = (payload) => {
    if (payload?.promptFeedback?.blockReason) {
        throw new AIError('Gemini blocked this request for safety reasons. Review the submission manually.', 422);
    }
    const parts = payload?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts) ? parts.map((p) => p.text || '').join('') : '';
    return text;
};

/**
 * Ask Gemini for a JSON answer.
 * @param {object}   opts
 * @param {string}   opts.systemInstruction  rules for the model
 * @param {object[]} opts.parts              Gemini "parts": {text} and/or {inline_data}
 * @returns {Promise<{data: object, model: string}>}
 */
export const generateJson = async ({ systemInstruction, parts, temperature = 0.2, maxOutputTokens = 8192, models = getModelList(), timeoutMs = REQUEST_TIMEOUT_MS, jsonAttempts = 2 }) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
        throw new AIError('AI is not set up. Add GEMINI_API_KEY to server/.env (a free key is available from Google AI Studio).', 503);
    }

    const body = {
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
            temperature,
            maxOutputTokens,
            responseMimeType: 'application/json',
        },
    };

    let lastError;
    for (const model of models) {
        for (let attempt = 0; attempt < jsonAttempts; attempt += 1) {
            const result = await callModel(model, body, apiKey, timeoutMs);

            if (!result.ok) {
                lastError = result.error;
                break; // go to the next model
            }

            const data = parseJsonLoose(extractText(result.payload));
            if (data && typeof data === 'object') return { data, model };
            lastError = new AIError('The AI returned an answer that could not be read. Please try again.', 502);
        }

        // Only keep going to other models for errors another model could fix
        if (lastError && !SHOULD_FALL_BACK.has(lastError.statusCode) && lastError.statusCode !== 502) break;
    }

    throw lastError || new AIError('The AI request failed.', 502);
};
