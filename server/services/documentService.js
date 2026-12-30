// services/documentService.js
// Turns a file stored on Cloudinary into the "parts" Gemini understands.
//  - PDF  -> sent as-is, so Gemini sees text, screenshots, tables and diagrams
//  - DOCX -> the text is extracted (pictures inside Word files are NOT visible)
//  - DOC  -> not supported by AI (the teacher reviews it manually)
import mammoth from 'mammoth';
import { AIError } from '../utils/AIError.js';

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_TEXT_CHARS = 60_000;

export const fileTypeFromUrl = (url = '') => {
    const pathname = url.split('?')[0].toLowerCase();
    if (pathname.endsWith('.pdf')) return 'pdf';
    if (pathname.endsWith('.docx')) return 'docx';
    if (pathname.endsWith('.doc')) return 'doc';
    return 'unknown';
};

export const isAIReadable = (url) => ['pdf', 'docx'].includes(fileTypeFromUrl(url));

// Files only ever come from our own Cloudinary uploads. Refuse anything else so
// this can never be turned into "fetch any URL" on the server.
const assertCloudinaryUrl = (url) => {
    let host = '';
    try {
        const parsed = new URL(url);
        host = parsed.protocol === 'https:' ? parsed.hostname : '';
    } catch {
        host = '';
    }
    if (!host || !(host === 'res.cloudinary.com' || host.endsWith('.cloudinary.com'))) {
        throw new AIError('The stored file location is not valid.', 400);
    }
};

const download = async (url) => {
    assertCloudinaryUrl(url);

    let response;
    try {
        response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    } catch {
        throw new AIError('Could not download the file from storage. Please try again.', 503);
    }

    if (response.status === 401 || response.status === 403) {
        throw new AIError(
            'The file could not be read from Cloudinary. In Cloudinary go to Settings → Security and tick "Allow delivery of PDF and ZIP files".',
            502
        );
    }
    if (!response.ok) {
        throw new AIError('Could not download the file from storage. Please try again.', 502);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_BYTES) {
        throw new AIError('This file is too large for AI analysis.', 413);
    }
    return buffer;
};

/**
 * @returns {Promise<{ parts: object[], type: 'pdf'|'docx' }>}
 */
export const buildDocumentParts = async (url, label) => {
    const type = fileTypeFromUrl(url);

    if (type === 'doc') {
        throw new AIError('AI review works with PDF and DOCX files. This is an old .doc file, so please review it manually.', 422);
    }
    if (type !== 'pdf' && type !== 'docx') {
        throw new AIError('AI review works with PDF and DOCX files only.', 422);
    }

    const buffer = await download(url);

    if (type === 'pdf') {
        if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
            throw new AIError('This file is not a valid PDF, so it cannot be analysed.', 422);
        }
        return {
            type,
            parts: [
                { text: `Attached PDF: ${label}` },
                { inline_data: { mime_type: 'application/pdf', data: buffer.toString('base64') } },
            ],
        };
    }

    let text = '';
    try {
        ({ value: text } = await mammoth.extractRawText({ buffer }));
    } catch {
        throw new AIError('Could not read this Word file. Please review it manually.', 422);
    }
    text = text.trim();
    if (!text) {
        throw new AIError('This Word file contains no readable text (it may contain only pictures). Please review it manually.', 422);
    }
    return {
        type,
        parts: [
            {
                text:
                    `Attached Word document: ${label}\n` +
                    `NOTE: this is a plain-text extract. Pictures, screenshots and layout are NOT visible.\n` +
                    `<document>\n${text.slice(0, MAX_TEXT_CHARS)}\n</document>`,
            },
        ],
    };
};
