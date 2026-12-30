// controllers/task.controller.js
// Teacher-defined practicals ("Practical 1", "Practical 2" ...) for a subject.
import PracticalTask from '../models/PracticalTask.model.js';
import Practical from '../models/Practical.model.js';
import { getTeacherSubject, getTeacherTask } from '../utils/access.js';
import { httpError } from '../utils/APIError.js';
import { uploadBufferToCloudinary, deleteCloudinaryFile } from '../utils/cloudinaryUpload.js';
import { normalizeCriteria } from '../validators/aiValidators.js';

// ---------- helpers ----------
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const parseDeadline = (value) => {
    if (value === undefined) return undefined; // not sent -> leave unchanged
    if (value === null || value === '') return null; // cleared
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw httpError(400, 'The deadline is not a valid date.');
    return date;
};

const parseNumber = (value) => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 99) throw httpError(400, 'Practical number must be a whole number from 1 to 99.');
    return n;
};

const handleDuplicate = (err) => {
    if (err?.code === 11000) {
        throw httpError(409, 'A practical with this number already exists in this subject.');
    }
    throw err;
};

// Older submissions were saved before teachers defined practicals; they are
// matched to a practical by its number so they are not lost.
const statusKey = (status) => (status === 'Re-uploaded' ? 'Pending' : status);

export const attachSubmissions = (tasks, submissions) => {
    const byTask = new Map();
    for (const task of tasks) byTask.set(String(task._id), []);

    for (const sub of submissions) {
        let match = sub.task ? byTask.get(String(sub.task)) : undefined;
        if (!match && !sub.task) {
            const legacy = tasks.find((t) => String(t.number) === String(sub.practicalNumber).trim());
            match = legacy ? byTask.get(String(legacy._id)) : undefined;
        }
        if (match) match.push(sub);
    }
    return byTask;
};

const subjectSubmissions = (cls, subject) =>
    Practical.find({ class: cls._id, $or: [{ subjectId: subject._id }, { subjectName: subject.name }] }).select(
        'task practicalNumber status student latestSubmittedAt createdAt isLate'
    );

const taskJson = (task) => ({
    _id: task._id,
    classId: task.class,
    subjectId: task.subjectId,
    number: task.number,
    title: task.title,
    aim: task.aim,
    instructions: task.instructions,
    deadline: task.deadline,
    referenceFile: task.referenceFile?.url
        ? { url: task.referenceFile.url, originalName: task.referenceFile.originalName, publicId: task.referenceFile.publicId }
        : task.referenceFiles?.length
            ? { url: task.referenceFiles.at(-1).url, originalName: task.referenceFiles.at(-1).originalName, publicId: task.referenceFiles.at(-1).publicId }
            : null,
    referenceFiles: [
        ...(task.referenceFile?.url ? [{ url: task.referenceFile.url, publicId: task.referenceFile.publicId, originalName: task.referenceFile.originalName }] : []),
        ...(task.referenceFiles || []).map((file) => ({ url: file.url, publicId: file.publicId, originalName: file.originalName })),
    ],
    criteria: task.criteria,
    criteriaConfirmed: task.criteriaConfirmed,
    criteriaVersion: task.criteriaVersion,
    criteriaConfirmedAt: task.criteriaConfirmedAt,
    createdAt: task.createdAt,
});

const buildCounts = (subs, totalStudents) => {
    const counts = { approved: 0, pending: 0, rejected: 0 };
    for (const s of subs) {
        const key = statusKey(s.status);
        if (key === 'Approved') counts.approved += 1;
        else if (key === 'Rejected') counts.rejected += 1;
        else counts.pending += 1;
    }
    counts.submitted = subs.length;
    counts.notSubmitted = Math.max(totalStudents - subs.length, 0);
    return counts;
};

// ---------- handlers ----------

// @route GET /api/teacher/classes/:classId/subjects/:subjectId/practicals
export const listSubjectTasks = async (req, res) => {
    const { classId, subjectId } = req.params;
    const { cls, subject } = await getTeacherSubject(classId, subjectId, req.user._id);

    const tasks = await PracticalTask.find({ class: cls._id, subjectId: subject._id }).sort({ number: 1 });
    const byTask = attachSubmissions(tasks, await subjectSubmissions(cls, subject));

    res.json({
        class: { _id: cls._id, className: cls.className, classCode: cls.classCode, studentCount: cls.students.length },
        subject: { _id: subject._id, name: subject.name, subjectCode: subject.subjectCode },
        practicals: tasks.map((t) => ({
            ...taskJson(t),
            counts: buildCounts(byTask.get(String(t._id)) || [], cls.students.length),
        })),
    });
};

// @route GET /api/teacher/practical-tasks/:id/report
// Includes every enrolled student, including students who have not submitted.
export const getPracticalReport = async (req, res) => {
    const { task, cls, subject } = await getTeacherTask(req.params.id, req.user._id);
    await cls.populate('students', 'name email rollNumber');
    const submissions = await subjectSubmissions(cls, subject);
    const matches = attachSubmissions([task], submissions).get(String(task._id)) || [];
    const rows = cls.students.map((student) => {
        const sub = matches
            .filter((entry) => entry.student?.equals(student._id))
            .sort((a, b) => new Date(b.latestSubmittedAt || b.createdAt) - new Date(a.latestSubmittedAt || a.createdAt))[0];
        return {
            studentId: student._id,
            studentName: student.name,
            email: student.email,
            rollNumber: student.rollNumber || '',
            status: sub ? statusKey(sub.status) : 'Not submitted',
            submittedOn: sub ? (sub.latestSubmittedAt || sub.createdAt) : null,
            isLate: Boolean(sub?.isLate),
        };
    });
    const isPastDeadline = Boolean(task.deadline && new Date() > task.deadline);
    res.json({
        class: { _id: cls._id, name: cls.className },
        subject: { _id: subject._id, name: subject.name, code: subject.subjectCode },
        practical: { _id: task._id, number: task.number, title: task.title, deadline: task.deadline },
        counts: {
            approved: rows.filter((row) => row.status === 'Approved').length,
            pending: rows.filter((row) => row.status === 'Pending').length,
            revisionRequired: rows.filter((row) => row.status === 'Rejected').length,
            notSubmitted: rows.filter((row) => row.status === 'Not submitted').length,
            overdue: isPastDeadline
                ? rows.filter((row) => row.status === 'Not submitted' || row.status === 'Rejected').length
                : 0,
        },
        rows,
    });
};

// @route POST /api/teacher/practical-tasks
export const createTask = async (req, res) => {
    const { classId, subjectId } = req.body;
    const { cls, subject } = await getTeacherSubject(classId, subjectId, req.user._id);

    const title = str(req.body.title, 150);
    const aim = str(req.body.aim, 1500);
    if (!title || !aim) throw httpError(400, 'Practical title and aim are required.');

    try {
        const task = await PracticalTask.create({
            class: cls._id,
            subjectId: subject._id,
            teacher: req.user._id,
            number: parseNumber(req.body.number),
            title,
            aim,
            instructions: str(req.body.instructions, 6000),
            deadline: parseDeadline(req.body.deadline) ?? null,
        });
        res.status(201).json({ message: 'Practical created.', practical: taskJson(task) });
    } catch (err) {
        handleDuplicate(err);
    }
};

// @route GET /api/teacher/practical-tasks/:id
export const getTask = async (req, res) => {
    const { task, cls, subject } = await getTeacherTask(req.params.id, req.user._id);
    const byTask = attachSubmissions([task], await subjectSubmissions(cls, subject));

    res.json({
        practical: taskJson(task),
        subject: { _id: subject._id, name: subject.name, subjectCode: subject.subjectCode },
        class: { _id: cls._id, className: cls.className },
        counts: buildCounts(byTask.get(String(task._id)) || [], cls.students.length),
    });
};

// @route PUT /api/teacher/practical-tasks/:id
export const updateTask = async (req, res) => {
    const { task } = await getTeacherTask(req.params.id, req.user._id);

    if (req.body.number !== undefined) task.number = parseNumber(req.body.number);
    if (req.body.title !== undefined) {
        task.title = str(req.body.title, 150);
        if (!task.title) throw httpError(400, 'Practical title cannot be empty.');
    }
    if (req.body.aim !== undefined) {
        task.aim = str(req.body.aim, 1500);
        if (!task.aim) throw httpError(400, 'Aim cannot be empty.');
    }
    if (req.body.instructions !== undefined) task.instructions = str(req.body.instructions, 6000);
    const deadline = parseDeadline(req.body.deadline);
    if (deadline !== undefined) task.deadline = deadline;

    try {
        await task.save();
    } catch (err) {
        handleDuplicate(err);
    }
    res.json({ message: 'Practical updated.', practical: taskJson(task) });
};

// @route DELETE /api/teacher/practical-tasks/:id
export const deleteTask = async (req, res) => {
    const { task } = await getTeacherTask(req.params.id, req.user._id);

    const hasSubmissions = await Practical.exists({ task: task._id });
    if (hasSubmissions) {
        throw httpError(409, 'Students have already submitted this practical, so it cannot be deleted.');
    }

    if (task.referenceFile?.publicId) deleteCloudinaryFile(task.referenceFile.publicId);
    for (const file of task.referenceFiles || []) deleteCloudinaryFile(file.publicId);
    await task.deleteOne();
    res.json({ message: 'Practical deleted.' });
};

// @route POST /api/teacher/practical-tasks/:id/reference   (multipart, field "referenceFile")
export const uploadReference = async (req, res) => {
    const { task, cls } = await getTeacherTask(req.params.id, req.user._id);
    if (!req.file) throw httpError(400, 'No file uploaded. Please choose a PDF or DOCX.');
    if ((task.referenceFiles?.length || 0) + (task.referenceFile?.url ? 1 : 0) >= 5) {
        throw httpError(409, 'A practical can have up to five reference files. Remove one before adding another.');
    }

    let result;
    try {
        result = await uploadBufferToCloudinary(req.file, `references/${cls.classCode}/${task.subjectId}`);
    } catch (err) {
        console.error('Cloudinary upload failed:', err);
        throw httpError(502, 'File upload failed. Please try again.');
    }

    task.referenceFiles.push({ url: result.secure_url, publicId: result.public_id, originalName: req.file.originalname });
    await task.save();

    res.json({ message: 'Manual uploaded.', practical: taskJson(task) });
};

// @route DELETE /api/teacher/practical-tasks/:id/reference
export const removeReference = async (req, res) => {
    const { task } = await getTeacherTask(req.params.id, req.user._id);
    const targetId = req.body?.publicId;
    if (targetId) {
        const removed = task.referenceFiles.find((file) => file.publicId === targetId) ||
            (task.referenceFile?.publicId === targetId ? task.referenceFile : null);
        if (removed) {
            task.referenceFiles = task.referenceFiles.filter((file) => file.publicId !== targetId);
            if (task.referenceFile?.publicId === targetId) task.referenceFile = undefined;
            await task.save();
            deleteCloudinaryFile(targetId);
            return res.json({ message: 'Reference file removed.', practical: taskJson(task) });
        }
        throw httpError(404, 'Reference file not found.');
    }
    const oldIds = [...(task.referenceFiles || []).map((file) => file.publicId), task.referenceFile?.publicId].filter(Boolean);
    task.referenceFiles = [];
    task.referenceFile = undefined;
    await task.save();
    for (const publicId of oldIds) deleteCloudinaryFile(publicId);
    res.json({ message: 'Manual removed.', practical: taskJson(task) });
};

// @route PUT /api/teacher/practical-tasks/:id/criteria
// Saves the checklist the teacher has edited and confirmed (from AI or written by hand).
export const confirmCriteria = async (req, res) => {
    const { task } = await getTeacherTask(req.params.id, req.user._id);

    const criteria = normalizeCriteria(req.body.criteria, { strict: true });

    task.criteria = criteria;
    task.criteriaConfirmed = true;
    task.criteriaVersion += 1;
    task.criteriaConfirmedAt = new Date();
    await task.save();

    res.json({ message: 'Checklist confirmed.', practical: taskJson(task) });
};
