// Load environment variables before anything else
import 'dotenv/config';

import connectDB from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';
import { isAIConfigured, getModelList } from './services/aiService.js';
import app from './app.js';

// Fail fast with a clear message if the essentials are missing
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    console.error('Copy server/.env.example to server/.env and fill in the values.');
    process.exit(1);
}

const PORT = process.env.PORT || 5000;

// ------------------ Start ------------------
const start = async () => {
    await connectDB(); // only start listening once the database is reachable
    configureCloudinary();

    if (isAIConfigured()) {
        console.log(`AI features enabled (Gemini model: ${getModelList()[0]})`);
    } else {
        console.warn('AI features are OFF: add GEMINI_API_KEY to server/.env (free key: https://aistudio.google.com/apikey). The rest of the portal works normally.');
    }

    app.listen(PORT, () =>
        console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`)
    );
};

start();
