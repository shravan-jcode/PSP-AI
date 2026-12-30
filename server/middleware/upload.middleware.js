// middleware/upload.middleware.js
import multer from 'multer';
import path from 'path';

// Keep the file in memory so it can be streamed straight to Cloudinary.
const storage = multer.memoryStorage();

const ALLOWED_MIME = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/msword', // .doc
];
const ALLOWED_EXT = ['.pdf', '.doc', '.docx'];

export const MAX_FILE_SIZE_MB = 10;

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();

    if (ALLOWED_MIME.includes(file.mimetype) && ALLOWED_EXT.includes(ext)) {
        cb(null, true);
    } else {
        const err = new Error('Invalid file type. Only PDF and DOC/DOCX files are allowed.');
        err.statusCode = 400;
        cb(err, false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
});

// The form field must be named 'practicalFile'
const uploadPracticalFile = upload.single('practicalFile');

// Teachers upload manuals / reference files with the field name 'referenceFile'
export const uploadReferenceFile = upload.single('referenceFile');

export default uploadPracticalFile;
