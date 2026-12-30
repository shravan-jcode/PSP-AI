// routes/teacher.routes.js
import express from "express";
import { protect, restrictTo } from "../middleware/auth.middleware.js";
import { uploadReferenceFile } from "../middleware/upload.middleware.js";
import { aiRateLimit } from "../middleware/aiRateLimit.js";
import { createClass, getTeacherClasses, getClassDetail } from "../controllers/college.controller.js";
import { getTeacherSubmissions, checkPractical, getSingleSubmission, getApprovedSubmissions } from "../controllers/practical.controller.js";
import {
    listSubjectTasks,
    createTask,
    getPracticalReport,
    getTask,
    updateTask,
    deleteTask,
    uploadReference,
    removeReference,
    confirmCriteria,
} from "../controllers/task.controller.js";
import { aiStatus, suggestChecklist, analyzeSubmission, createFeedbackDraft } from "../controllers/ai.controller.js";
import { listCompletionEligibility, issueCompletionReport, revokeCompletionReport } from "../controllers/completionReport.controller.js";

const router = express.Router();

router.use(protect, restrictTo("Teacher"));

// Classes (college details are entered here by the teacher)
router.post("/classes", createClass);
router.get("/classes", getTeacherClasses);
router.get("/classes/:classId", getClassDetail);
router.get("/classes/:classId/subjects/:subjectId/completion-reports", listCompletionEligibility);
router.post("/classes/:classId/subjects/:subjectId/completion-reports", issueCompletionReport);
router.patch("/completion-reports/:reportId/revoke", revokeCompletionReport);

// Teacher-defined practicals
router.get("/classes/:classId/subjects/:subjectId/practicals", listSubjectTasks);
router.post("/practical-tasks", createTask);
router.get("/practical-tasks/:id", getTask);
router.get("/practical-tasks/:id/report", getPracticalReport);
router.put("/practical-tasks/:id", updateTask);
router.delete("/practical-tasks/:id", deleteTask);
router.post("/practical-tasks/:id/reference", uploadReferenceFile, uploadReference);
router.delete("/practical-tasks/:id/reference", removeReference);
router.put("/practical-tasks/:id/criteria", confirmCriteria);

// Submissions + review
router.get("/submissions", getTeacherSubmissions);
router.put("/submissions/:practicalId", checkPractical);
router.get("/submissions/:id", getSingleSubmission);
router.get("/approved-submissions", getApprovedSubmissions);

// AI helpers (Gemini). Advisory only - the teacher always decides.
router.get("/ai/status", aiStatus);
router.post("/practical-tasks/:id/ai/checklist", aiRateLimit, suggestChecklist);
router.post("/submissions/:id/ai-analysis", aiRateLimit, analyzeSubmission);
router.post("/submissions/:id/feedback-draft", aiRateLimit, createFeedbackDraft);

export default router;
