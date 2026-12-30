// utils/APIError.js
// Small helper so controllers can `throw httpError(404, 'Not found')` and let the
// error middleware turn it into a JSON response with the right status code.
export class APIError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.name = 'APIError';
        this.statusCode = statusCode;
    }
}

export const httpError = (statusCode, message) => new APIError(statusCode, message);

export default APIError;
