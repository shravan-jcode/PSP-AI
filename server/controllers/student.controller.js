import Class from '../models/Class.model.js';
import User from '../models/User.model.js';
import Practical from '../models/Practical.model.js';
import PracticalTask from '../models/PracticalTask.model.js';
import { uploadBufferToCloudinary } from '../utils/cloudinaryUpload.js';
import { rollNumberTaken } from '../utils/rollNumber.js';

// @desc    Student joins a class using a unique class code
// @route   POST /api/student/join-class
// @access  Private/Student
const joinClass = async (req, res) => {
    const classCode = req.body.classCode?.trim();
    const studentId = req.user._id;

    if (!classCode) {
        return res.status(400).json({ message: 'Class code is required.' });
    }

    try {
        const targetClass = await Class.findOne({ classCode: classCode.toUpperCase() }).populate('college');

        if (!targetClass) {
            return res.status(404).json({ message: 'Invalid class code. Class not found.' });
        }

        if (targetClass.students.some((id) => id.equals(studentId))) {
            return res.status(409).json({ message: 'You are already enrolled in this class.' });
        }

        // If the student already added a roll number, make sure nobody in this class has it
        if (req.user.rollNumber) {
            const taken = await rollNumberTaken({
                rollNumber: req.user.rollNumber,
                classIds: [targetClass._id],
                excludeUserId: studentId,
            });
            if (taken) {
                return res.status(409).json({
                    message: `Another student in this class already uses roll number ${req.user.rollNumber}. Correct your roll number in Profile, then join again.`,
                });
            }
        }

        await Class.findByIdAndUpdate(targetClass._id, { $addToSet: { students: studentId } });
        const updatedUser = await User.findByIdAndUpdate(
            studentId,
            { $addToSet: { classes: targetClass._id } },
            { new: true }
        ).select('classes name email role');

        res.status(200).json({
            message: `Successfully joined class: ${targetClass.className}.`,
            classId: targetClass._id,
            className: targetClass.className,
            subjects: targetClass.subjects.map((subject) => ({
                name: subject.name,
                subjectId: subject._id,
            })),
            studentClasses: updatedUser.classes,
        });
    } catch (error) {
        console.error('Error joining class:', error);
        res.status(500).json({ message: 'Server error during class joining.' });
    }
};

// Pick one teacher at random from the subject's teachers
const selectRandomTeacher = (teacherList) => {
    if (!teacherList || teacherList.length === 0) return null;
    return teacherList[Math.floor(Math.random() * teacherList.length)];
};

// Find this student's submission for a teacher-defined practical. Submissions
// made before teachers defined practicals are matched by practical number.
const findMySubmission = (studentId, task, subjectName) =>
    Practical.findOne({
        student: studentId,
        class: task.class,
        $or: [
            { task: task._id },
            { task: null, subjectName, practicalNumber: String(task.number) },
        ],
    }).select('+aiAnalysis');

// @desc    Student uploads (or re-uploads after a rejection) a practical file
// @route   POST /api/student/upload-practical/:classId
// @access  Private/Student
// The student only CHOOSES a practical that the teacher created. Nothing about the
// subject, practical number or title is typed in by the student.
const uploadPractical = async (req, res) => {
    const studentId = req.user._id;
    const { classId } = req.params;
    const { taskId } = req.body;

    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded. Please upload a PDF or DOCX.' });
    }
    if (!taskId) {
        return res.status(400).json({ message: 'Please choose which practical you are submitting.' });
    }
    if (req.file.mimetype !== 'application/pdf' || req.file.buffer.subarray(0, 5).toString() !== '%PDF-') {
        return res.status(400).json({ message: 'Practical submissions must be valid PDF files.' });
    }

    try {
        const targetClass = await Class.findById(classId);
        if (!targetClass) {
            return res.status(404).json({ message: 'Class not found.' });
        }

        if (!targetClass.students.some((s) => s.equals(studentId))) {
            return res.status(403).json({ message: 'You are not enrolled in this class.' });
        }

        const task = await PracticalTask.findById(taskId);
        if (!task || !task.class.equals(targetClass._id)) {
            return res.status(404).json({ message: 'Practical not found in this class.' });
        }

        const subject = targetClass.subjects.id(task.subjectId);
        if (!subject) {
            return res.status(404).json({ message: 'Subject not found in this class.' });
        }

        // Has this student already submitted this practical?
        const existing = await findMySubmission(studentId, task, subject.name);

        if (existing && existing.status !== 'Rejected') {
            return res.status(409).json({
                message:
                    existing.status === 'Approved'
                        ? 'This practical has already been approved.'
                        : 'This practical is already waiting for review.',
            });
        }

        const teacherAssignedId = existing?.teacherAssigned ?? selectRandomTeacher(subject.teachers);
        if (!teacherAssignedId) {
            return res.status(400).json({ message: 'No teacher is assigned to this subject yet.' });
        }

        let uploadResult;
        try {
            uploadResult = await uploadBufferToCloudinary(
                req.file,
                `practicals/${targetClass.classCode}/${subject._id}`
            );
        } catch (uploadError) {
            console.error('Cloudinary upload failed:', uploadError);
            return res.status(502).json({ message: 'File upload failed. Please try again.' });
        }

        const fileInfo = { url: uploadResult.secure_url, publicId: uploadResult.public_id };
        const isLate = Boolean(task.deadline && new Date() > task.deadline);
        let practical;

        if (existing) {
            // Preserve the old file and its decision before replacing the current version.
            existing.versions.push({
                version: existing.submissionCount,
                cloudinaryFile: existing.cloudinaryFile,
                submittedAt: existing.latestSubmittedAt || existing.createdAt,
                status: existing.status,
                rejectionReason: existing.rejectionReason,
                teacherComment: existing.teacherComment,
                reviewedAt: existing.reviewedAt,
                aiAnalysis: existing.aiAnalysis || null,
            });
            existing.cloudinaryFile = fileInfo;
            existing.status = 'Pending';
            existing.rejectionReason = null;
            existing.teacherComment = null;
            existing.reviewedAt = null;
            existing.aiAnalysis = null; // the old AI review belongs to the old file
            existing.task = task._id;
            existing.practicalNumber = String(task.number);
            existing.practicalTitle = task.title;
            existing.subjectId = subject._id;
            existing.isLate = isLate;
            existing.submissionCount += 1;
            existing.latestSubmittedAt = new Date();
            practical = await existing.save();
        } else {
            practical = await Practical.create({
                student: studentId,
                class: targetClass._id,
                subjectId: subject._id,
                subjectName: subject.name,
                task: task._id,
                practicalNumber: String(task.number),
                practicalTitle: task.title,
                teacherAssigned: teacherAssignedId,
                cloudinaryFile: fileInfo,
                status: 'Pending',
                isLate,
                latestSubmittedAt: new Date(),
            });
        }

        res.status(201).json({
            message: existing ? 'Practical resubmitted successfully!' : 'Practical submitted successfully!',
            submission: {
                practicalId: practical._id,
                subject: practical.subjectName,
                status: practical.status,
                fileUrl: practical.cloudinaryFile.url,
            },
        });
    } catch (error) {
        console.error('Submission error:', error);
        res.status(500).json({ message: 'Server error during submission.' });
    }
};

// @desc    The practicals the teacher created for one subject, with MY status for each
// @route   GET /api/student/practical-tasks/:classId/:subjectId
// @access  Private/Student
const getSubjectPracticals = async (req, res) => {
    const { classId, subjectId } = req.params;

    const cls = await Class.findById(classId).populate('college', 'name');
    if (!cls || !cls.students.some((s) => s.equals(req.user._id))) {
        return res.status(403).json({ message: 'You are not enrolled in this class.' });
    }

    const subject = cls.subjects.id(subjectId);
    if (!subject) {
        return res.status(404).json({ message: 'Subject not found in this class.' });
    }

    const tasks = await PracticalTask.find({ class: cls._id, subjectId: subject._id }).sort({ number: 1 });
    const mine = await Practical.find({ student: req.user._id, class: cls._id });

    const now = new Date();
    const practicals = tasks.map((t) => {
        const sub = mine.find(
            (p) =>
                (p.task && p.task.equals(t._id)) ||
                (!p.task && p.subjectName === subject.name && p.practicalNumber === String(t.number))
        );

        return {
            _id: t._id,
            number: t.number,
            title: t.title,
            aim: t.aim,
            instructions: t.instructions,
            deadline: t.deadline,
            isOverdue: Boolean(t.deadline && now > t.deadline && (!sub || sub.status === 'Rejected')),
            referenceFile: t.referenceFile?.url
                ? { url: t.referenceFile.url, originalName: t.referenceFile.originalName }
                : null,
            referenceFiles: [
                ...(t.referenceFile?.url ? [{ url: t.referenceFile.url, originalName: t.referenceFile.originalName }] : []),
                ...(t.referenceFiles || []).map((file) => ({ url: file.url, originalName: file.originalName })),
            ],
            // Students may see the confirmed checklist (what the teacher will look for)
            criteria: t.criteriaConfirmed
                ? t.criteria.map((c) => ({ title: c.title, description: c.description, required: c.required }))
                : [],
            mySubmission: sub
                ? {
                      practicalId: sub._id,
                      status: sub.status,
                      rejectionReason: sub.rejectionReason,
                      teacherComment: sub.teacherComment,
                      submittedOn: sub.createdAt,
                      submissionCount: sub.submissionCount,
                  }
                : null,
        };
    });

    res.status(200).json({
        class: {
            _id: cls._id,
            className: cls.className,
            collegeName: cls.college?.name ?? '',
            department: cls.department,
            semester: cls.semester,
            academicYear: cls.academicYear,
        },
        subject: { _id: subject._id, name: subject.name, subjectCode: subject.subjectCode },
        practicals,
    });
};

// @desc    All practicals submitted by the logged-in student
// @route   GET /api/student/practicals
// @access  Private/Student
const getStudentPracticals = async (req, res) => {
    try {
        const practicals = await Practical.find({ student: req.user._id })
            .populate('class', 'className classCode subjects')
            .populate('teacherAssigned', 'name email')
            .sort({ createdAt: -1 });

        const data = practicals.map((p) => {
            // Older records were saved without subjectId, so fall back to matching by name
            const subjectId =
                p.subjectId ?? p.class?.subjects?.find((s) => s.name === p.subjectName)?._id;

            return {
                practicalId: p._id,
                classId: p.class?._id,
                subjectId,
                taskId: p.task ?? null,
                class: p.class?.className ?? 'Deleted class',
                classCode: p.class?.classCode,
                subject: p.subjectName,
                practicalNumber: p.practicalNumber,
                practicalTitle: p.practicalTitle || '',
                status: p.status,
                rejectionReason: p.rejectionReason,
                teacherComment: p.teacherComment,
                isLate: p.isLate,
                submittedOn: p.latestSubmittedAt || p.createdAt,
                versions: p.versions.map((version) => ({
                    version: version.version,
                    fileUrl: version.cloudinaryFile.url,
                    submittedOn: version.submittedAt,
                    status: version.status,
                    rejectionReason: version.rejectionReason,
                    teacherComment: version.teacherComment,
                    reviewedAt: version.reviewedAt,
                })),
                lastUpdated: p.updatedAt,
                submissionCount: p.submissionCount,
                teacherAssigned: p.teacherAssigned?.name ?? 'Unassigned',
                fileUrl: p.cloudinaryFile.url,
            };
        });

        res.status(200).json({ message: 'Practical submissions retrieved successfully.', data });
    } catch (error) {
        console.error('Error fetching student practicals:', error);
        res.status(500).json({ message: 'Server error while fetching practicals.' });
    }
};

// @desc    Subjects of every class the student has joined
// @route   GET /api/student/my-subjects
// @access  Private/Student
const getStudentSubjects = async (req, res) => {
    try {
        const student = await User.findById(req.user._id).populate({
            path: 'classes',
            select: 'className classCode subjects department semester academicYear college',
            populate: { path: 'college', select: 'name' },
        });

        const classList = (student?.classes ?? []).filter(Boolean).map((cls) => ({
            classId: cls._id,
            className: cls.className,
            classCode: cls.classCode,
            collegeName: cls.college?.name ?? '',
            department: cls.department,
            semester: cls.semester,
            academicYear: cls.academicYear,
            subjects: cls.subjects.map((sub) => ({ subjectId: sub._id, name: sub.name, subjectCode: sub.subjectCode })),
        }));

        res.status(200).json({ message: 'Subjects loaded successfully.', data: classList });
    } catch (error) {
        console.error('Error fetching student subjects:', error);
        res.status(500).json({ message: 'Server error while fetching subjects.' });
    }
};

export { joinClass, uploadPractical, getStudentPracticals, getStudentSubjects, getSubjectPracticals };
