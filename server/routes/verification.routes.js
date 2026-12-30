import express from 'express';
import { verifyCompletionReport } from '../controllers/completionReport.controller.js';

const router = express.Router();
router.get('/:reportId', verifyCompletionReport);

export default router;
