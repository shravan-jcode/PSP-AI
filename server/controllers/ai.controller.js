// controllers/ai.controller.js
// HTTP layer for the three AI features. AI is only ever ADVISORY here: nothing in
// this file changes a submission's status.
import Practical from '../models/Practical.model.js';
import PracticalTask from '../models/PracticalTask.model.js';
import { getTeacherTask, getAssignedSubmission } from '../utils/access.js';
import { httpError } from '../utils/APIError.js';
import { isAIConfigured, getModelList } from '../services/aiService.js';
import { generateChecklist } from '../services/checklistService.js';
import { reviewSubmission } from '../services/reviewService.js';
import { draftFeedback } from '../services/feedbackService.js';

// @route GET /api/teacher/ai/status
export const aiStatus = (req, res) => {
    res.json({ configured: isAIConfigured(), model: getModelList()[0] });
};

// Feature 1 - @route POST /api/teacher/practical-tasks/:id/ai/checklist
export const suggestChecklist = async (req, res) => {
    const { task, subject } = await getTeacherTask(req.params.id, req.user._id);

    const result = await generateChecklist({
        task,
        subjectName: subject.name,
        useManual: Boolean(req.body.useManual),
    });

    // Not saved. The teacher edits it and confirms it with PUT .../criteria
    res.json(result);
};

const loadTaskWithChecklist = async (submission) => {
    if (!submission.task) {
        throw httpError(
            400,
            'This is an older submission that is not linked to a practical with a checklist, so the AI cannot review it. Please review it manually.'
        );
    }
    const task = await PracticalTask.findById(submission.task);
    if (!task || !task.criteriaConfirmed || task.criteria.length === 0) {
        throw httpError(400, 'Confirm a checklist for this practical first (Classes → subject → practical → Checklist).');
    }
    return task;
};

// Feature 2 - @route POST /api/teacher/submissions/:id/ai-analysis
export const analyzeSubmission = async (req, res) => {
    const submission = await getAssignedSubmission(req.params.id, req.user._id);
    const task = await loadTaskWithChecklist(submission);

    const aiAnalysis = await reviewSubmission({ submission, task });

    // timestamps:false -> the student's "last updated" date is not touched by an AI run
    await Practical.updateOne({ _id: submission._id }, { $set: { aiAnalysis } }, { timestamps: false });

    res.json({ aiAnalysis });
};

// Feature 3 - @route POST /api/teacher/submissions/:id/feedback-draft
export const createFeedbackDraft = async (req, res) => {
    const submission = await getAssignedSubmission(req.params.id, req.user._id, { withAnalysis: true });
    const task = submission.task ? await PracticalTask.findById(submission.task) : null;

    const decision = ['approve', 'revision'].includes(req.body.decision) ? req.body.decision : undefined;

    const result = await draftFeedback({
        submission,
        task,
        analysis: submission.aiAnalysis || null,
        teacherNote: typeof req.body.teacherNote === 'string' ? req.body.teacherNote : '',
        decision,
    });

    // Only returned - the teacher edits it and sends it with the normal review action
    res.json(result);
};
