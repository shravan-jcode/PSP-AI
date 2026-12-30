// routes/student.routes.js
import express from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import uploadPracticalFile from '../middleware/upload.middleware.js';
import {
    joinClass,
    uploadPractical,
    getStudentPracticals,
    getStudentSubjects,
    getSubjectPracticals,
} from '../controllers/student.controller.js';
import { getMyCompletionReports, getMyCompletionReport } from '../controllers/completionReport.controller.js';

const router = express.Router();

router.use(protect, restrictTo('Student'));

router.post('/join-class', joinClass);
router.get('/my-subjects', getStudentSubjects);
router.get('/practical-tasks/:classId/:subjectId', getSubjectPracticals);
router.post('/upload-practical/:classId', uploadPracticalFile, uploadPractical);
router.get('/practicals', getStudentPracticals);
router.get('/completion-reports', getMyCompletionReports);
router.get('/completion-reports/:reportId', getMyCompletionReport);

export default router;
