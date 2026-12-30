// utils/cloudinaryUpload.js
import path from 'path';
import { cloudinary } from '../config/cloudinary.js';

// Stream an in-memory file to Cloudinary as a "raw" asset.
// The extension is kept in the public_id so the URL ends in .pdf / .docx,
// which lets the browser (and the preview component) recognise the file type.
export const uploadBufferToCloudinary = (file, folder) =>
    new Promise((resolve, reject) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const base =
            path
                .basename(file.originalname, ext)
                .replace(/[^a-zA-Z0-9_-]/g, '_')
                .slice(0, 60) || 'file';

        const stream = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: 'raw',
                public_id: `${base}-${Date.now()}${ext}`,
            },
            (error, result) => (error ? reject(error) : resolve(result))
        );
        stream.end(file.buffer);
    });

export const deleteCloudinaryFile = (publicId) =>
    cloudinary.uploader
        .destroy(publicId, { resource_type: 'raw' })
        .catch((e) => console.warn('Could not delete old file:', e.message));
