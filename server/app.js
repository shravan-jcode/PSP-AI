// app.js - builds the Express app (no database or port here, so it is easy to test)
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';

import { corsOptions } from './config/cors.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/auth.routes.js';
import teacherRoutes from './routes/teacher.routes.js';
import studentRoutes from './routes/student.routes.js';
import verificationRoutes from './routes/verification.routes.js';

const app = express();

// Needed so secure cookies work behind a reverse proxy (Render, Railway, Heroku...)
app.set('trust proxy', 1);

// ------------------ CORS ------------------
app.use(cors(corsOptions));

// ------------------ Body / cookie parsers ------------------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ------------------ Routes ------------------
app.get('/', (req, res) => res.send('Practical Submission Portal API is running!'));
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/verify', verificationRoutes);

// ------------------ Error handling ------------------
app.use(notFound);
app.use(errorHandler);

export default app;
