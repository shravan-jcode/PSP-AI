// utils/AIError.js
// Errors from the AI layer. They carry an HTTP status and a message that is safe
// (and useful) to show to the teacher.
export class AIError extends Error {
    constructor(message, statusCode = 502) {
        super(message);
        this.name = 'AIError';
        this.statusCode = statusCode;
    }
}
