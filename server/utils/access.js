// utils/access.js
// "Does this teacher own this thing?" checks used by several controllers.
import Class from '../models/Class.model.js';
import PracticalTask from '../models/PracticalTask.model.js';
import Practical from '../models/Practical.model.js';
import { httpError } from './APIError.js';

const isTeacherOfSubject = (subject, userId) => subject.teachers.some((t) => t.equals(userId));

// A teacher may only work with subjects they teach
export const getTeacherSubject = async (classId, subjectId, teacherId) => {
    const cls = await Class.findById(classId);
    if (!cls) throw httpError(404, 'Class not found.');

    const subject = cls.subjects.id(subjectId);
    if (!subject) throw httpError(404, 'Subject not found in this class.');

    if (!isTeacherOfSubject(subject, teacherId)) {
        throw httpError(403, 'You do not teach this subject.');
    }
    return { cls, subject };
};

export const getTeacherTask = async (taskId, teacherId) => {
    const task = await PracticalTask.findById(taskId);
    if (!task) throw httpError(404, 'Practical not found.');

    const { cls, subject } = await getTeacherSubject(task.class, task.subjectId, teacherId);
    return { task, cls, subject };
};

export const getAssignedSubmission = async (submissionId, teacherId, { withAnalysis = false } = {}) => {
    let query = Practical.findById(submissionId);
    if (withAnalysis) query = query.select('+aiAnalysis');

    const submission = await query.populate('student', 'name rollNumber');
    if (!submission) throw httpError(404, 'Submission not found.');
    if (!submission.teacherAssigned.equals(teacherId)) {
        throw httpError(403, 'Forbidden. This submission is not assigned to you.');
    }
    return submission;
};
