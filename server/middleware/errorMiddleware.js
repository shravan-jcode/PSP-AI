// middleware/errorMiddleware.js
import multer from 'multer';

// 1. Handles routes that don't exist (404)
const notFound = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error);
};

// 2. Generic error handler
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
    let message = err.message || 'Server error';

    // Bad ObjectId in a URL, e.g. /submissions/not-an-id
    if (err.name === 'CastError') {
        statusCode = 404;
        message = 'Resource not found';
    }

    // Mongoose schema validation
    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = Object.values(err.errors).map((val) => val.message).join('. ');
    }

    // Upload problems (file too big, wrong field name...) are the client's fault
    if (err instanceof multer.MulterError) {
        statusCode = 400;
        message =
            err.code === 'LIMIT_FILE_SIZE'
                ? 'File is too large. The maximum size is 10 MB.'
                : `Upload error: ${err.message}`;
    }

    res.status(statusCode).json({
        message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};

export { notFound, errorHandler };
