import { randomUUID } from 'node:crypto';
import Practical from '../models/Practical.model.js';
import PracticalTask from '../models/PracticalTask.model.js';
import CompletionReport from '../models/CompletionReport.model.js';
import { getTeacherSubject } from '../utils/access.js';
import { httpError } from '../utils/APIError.js';

const eligibleStudents = async (classId, subjectId, teacherId) => {
    const { cls, subject } = await getTeacherSubject(classId, subjectId, teacherId);
    await cls.populate('students', 'name email rollNumber');
    await cls.populate('college', 'name');
    const tasks = await PracticalTask.find({ class: cls._id, subjectId: subject._id }).sort({ number: 1 });
    const taskIds = tasks.map((task) => task._id);
    const submissions = taskIds.length
        ? await Practical.find({ class: cls._id, subjectId: subject._id, task: { $in: taskIds } }).select('student task status reviewedAt')
        : [];
    const reports = await CompletionReport.find({ class: cls._id, subjectId: subject._id }).select('student reportId issuedAt revokedAt');

    const rows = cls.students.map((student) => {
        const work = tasks.map((task) => submissions.find((entry) => entry.student.equals(student._id) && entry.task.equals(task._id)));
        const complete = tasks.length > 0 && work.every((entry) => entry?.status === 'Approved');
        const report = reports.find((entry) => entry.student.equals(student._id));
        return {
            studentId: student._id,
            name: student.name,
            email: student.email,
            rollNumber: student.rollNumber || '',
            eligible: complete,
            completedCount: work.filter((entry) => entry?.status === 'Approved').length,
            practicalCount: tasks.length,
            reportId: report?.reportId || null,
            reportRevoked: Boolean(report?.revokedAt),
        };
    });
    return { cls, subject, tasks, rows, submissions };
};

export const listCompletionEligibility = async (req, res) => {
    const result = await eligibleStudents(req.params.classId, req.params.subjectId, req.user._id);
    res.json({ subject: { _id: result.subject._id, name: result.subject.name }, students: result.rows });
};

export const issueCompletionReport = async (req, res) => {
    const result = await eligibleStudents(req.params.classId, req.params.subjectId, req.user._id);
    const row = result.rows.find((entry) => String(entry.studentId) === req.body.studentId);
    if (!row) throw httpError(404, 'Student is not enrolled in this class.');
    if (!row.eligible) throw httpError(409, 'The student must have every practical in this subject approved before a report can be issued.');
    if (row.reportId) throw httpError(409, 'A completion report has already been issued for this student and subject.');

    const student = result.cls.students.find((entry) => String(entry._id) === String(row.studentId));
    const report = await CompletionReport.create({
        reportId: randomUUID(),
        student: student._id,
        class: result.cls._id,
        subjectId: result.subject._id,
        subjectName: result.subject.name,
        subjectCode: result.subject.subjectCode || '',
        studentName: student.name,
        rollNumber: student.rollNumber || '',
        className: result.cls.className,
        collegeName: result.cls.college?.name || '',
        department: result.cls.department,
        semester: result.cls.semester,
        academicYear: result.cls.academicYear,
        teacher: req.user._id,
        practicals: result.tasks.map((task) => ({
            number: task.number,
            title: task.title,
            approvedAt: result.submissions.find((entry) => entry.student.equals(student._id) && entry.task.equals(task._id))?.reviewedAt || new Date(),
        })),
    });
    res.status(201).json({ reportId: report.reportId, issuedAt: report.issuedAt });
};

const reportPayload = (report) => ({
    reportId: report.reportId,
    studentName: report.studentName,
    rollNumber: report.rollNumber,
    collegeName: report.collegeName,
    department: report.department,
    className: report.className,
    semester: report.semester,
    academicYear: report.academicYear,
    subjectName: report.subjectName,
    subjectCode: report.subjectCode,
    practicals: report.practicals,
    issuedAt: report.issuedAt,
    verified: !report.revokedAt,
});

export const getMyCompletionReports = async (req, res) => {
    const reports = await CompletionReport.find({ student: req.user._id }).sort({ issuedAt: -1 });
    res.json({ reports: reports.map(reportPayload) });
};

export const getMyCompletionReport = async (req, res) => {
    const report = await CompletionReport.findOne({ reportId: req.params.reportId, student: req.user._id });
    if (!report) throw httpError(404, 'Completion report not found for this account.');
    res.json(reportPayload(report));
};

export const verifyCompletionReport = async (req, res) => {
    const report = await CompletionReport.findOne({ reportId: req.params.reportId });
    if (!report) throw httpError(404, 'No completion report matches this identifier.');
    res.json(reportPayload(report));
};

export const revokeCompletionReport = async (req, res) => {
    const report = await CompletionReport.findOne({ reportId: req.params.reportId });
    if (!report) throw httpError(404, 'Completion report not found.');
    await getTeacherSubject(report.class, report.subjectId, req.user._id);
    if (!report.revokedAt) {
        report.revokedAt = new Date();
        await report.save();
    }
    res.json({ reportId: report.reportId, revokedAt: report.revokedAt });
};
