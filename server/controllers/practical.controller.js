import Practical from '../models/Practical.model.js';
import PracticalTask from '../models/PracticalTask.model.js';
import { isAIReadable } from '../services/documentService.js';
import User from '../models/User.model.js';
import { sendReviewNotification } from '../services/emailService.js';

// Shape shared by the list and detail responses
const formatSubmission = (p) => ({
    practicalId: p._id,
    studentId: p.student?._id?.toString() ?? '',
    studentName: p.student?.name ?? 'Deleted user',
    studentRollNumber: p.student?.rollNumber ?? '',
    classId: p.class?._id,
    className: p.class?.className ?? 'Deleted class',
    classCode: p.class?.classCode,
    subject: p.subjectName,
    practicalNumber: p.practicalNumber,
    practicalTitle: p.practicalTitle || '',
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
    fileUrl: p.cloudinaryFile.url,
    status: p.status,
    submissionCount: p.submissionCount,
    isLate: p.isLate,
});

// @desc    Get all pending practical submissions assigned to the logged-in teacher
// @route   GET /api/teacher/submissions
// @access  Private/Teacher
const getTeacherSubmissions = async (req, res) => {
    try {
        const pending = await Practical.find({
            teacherAssigned: req.user._id,
            status: { $in: ['Pending', 'Re-uploaded'] },
        })
            .populate('student', 'name email rollNumber')
            .populate('class', 'className classCode')
            .sort({ latestSubmittedAt: 1, createdAt: 1 }); // oldest waiting submission first

        res.status(200).json({
            message: `Found ${pending.length} pending practicals.`,
            data: pending.map(formatSubmission),
        });
    } catch (error) {
        console.error('Error fetching teacher submissions:', error);
        res.status(500).json({ message: 'Server error while fetching submissions.' });
    }
};

// @desc    Approve or reject a submission
// @route   PUT /api/teacher/submissions/:practicalId
// @access  Private/Teacher
// The teacher always makes the final decision. AI findings and AI feedback drafts
// are only suggestions - the text the teacher sends here is what the student sees.
const checkPractical = async (req, res) => {
    const { practicalId } = req.params;
    const { status } = req.body;
    const rejectionReason = req.body.rejectionReason?.trim();
    const teacherComment = req.body.teacherComment?.trim();

    if (!['Approved', 'Rejected'].includes(status)) {
        return res.status(400).json({ message: 'Invalid or missing status provided.' });
    }

    if (status === 'Rejected' && !rejectionReason) {
        return res.status(400).json({ message: 'Rejection reason is mandatory when rejecting a practical.' });
    }

    try {
        const practical = await Practical.findById(practicalId);

        if (!practical) {
            return res.status(404).json({ message: 'Practical submission not found.' });
        }

        if (!practical.teacherAssigned.equals(req.user._id)) {
            return res.status(403).json({ message: 'Forbidden. You are not assigned to check this submission.' });
        }

        if (!['Pending', 'Re-uploaded'].includes(practical.status)) {
            return res.status(400).json({ message: `Practical status is already set to ${practical.status}.` });
        }

        practical.status = status;
        practical.rejectionReason = status === 'Rejected' ? rejectionReason : null;
        practical.teacherComment = status === 'Approved' && teacherComment ? teacherComment.slice(0, 2000) : null;
        practical.reviewedAt = new Date();
        await practical.save();

        const student = await User.findById(practical.student).select('name email emailVerified');
        if (student?.emailVerified) {
            sendReviewNotification({
                to: student.email,
                name: student.name,
                subjectName: practical.subjectName,
                practicalTitle: practical.practicalTitle || `Practical ${practical.practicalNumber}`,
                status,
                comment: status === 'Rejected' ? rejectionReason : teacherComment,
            }).catch((emailError) => console.error('Review email notification failed:', emailError.message));
        }

        res.status(200).json({
            message: `Practical status updated to ${status}.`,
            data: {
                practicalId: practical._id,
                status: practical.status,
                rejectionReason: practical.rejectionReason,
                teacherComment: practical.teacherComment,
                student: practical.student,
            },
        });
    } catch (error) {
        console.error('Error checking practical:', error);
        res.status(500).json({ message: 'Server error while checking practical.' });
    }
};

// @desc    Get one submission (only the assigned teacher may see it)
// @route   GET /api/teacher/submissions/:id
// @access  Private/Teacher
export const getSingleSubmission = async (req, res) => {
    try {
        const practical = await Practical.findById(req.params.id)
            .select('+aiAnalysis')
            .populate('student', 'name rollNumber')
            .populate('class', 'className classCode');

        if (!practical) {
            return res.status(404).json({ message: 'Submission not found' });
        }

        if (!practical.teacherAssigned.equals(req.user._id)) {
            return res.status(403).json({ message: 'Forbidden. This submission is not assigned to you.' });
        }

        const task = practical.task ? await PracticalTask.findById(practical.task) : null;

        res.status(200).json({
            ...formatSubmission(practical),
            rejectionReason: practical.rejectionReason,
            teacherComment: practical.teacherComment,
            reviewedAt: practical.reviewedAt,
            aiSupported: isAIReadable(practical.cloudinaryFile.url),
            aiAnalysis: practical.aiAnalysis || null,
            task: task
                ? {
                      _id: task._id,
                      number: task.number,
                      title: task.title,
                      aim: task.aim,
                      instructions: task.instructions,
                      deadline: task.deadline,
                      criteriaConfirmed: task.criteriaConfirmed,
                      criteriaVersion: task.criteriaVersion,
                      criteria: task.criteria,
                  }
                : null,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get all approved submissions for the logged-in teacher
// @route   GET /api/teacher/approved-submissions
// @access  Private/Teacher
export const getApprovedSubmissions = async (req, res) => {
    try {
        const approved = await Practical.find({
            teacherAssigned: req.user._id,
            status: 'Approved',
        })
            .populate('student', 'name email rollNumber')
            .populate('class', 'className classCode')
            .sort({ updatedAt: -1 });

        res.status(200).json({
            success: true,
            data: approved.map(formatSubmission),
        });
    } catch (error) {
        console.error('Error fetching approved submissions:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching approved practicals.',
        });
    }
};

export { getTeacherSubmissions, checkPractical };
