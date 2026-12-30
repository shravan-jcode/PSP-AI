// controllers/college.controller.js
import Class from '../models/Class.model.js';
import College from '../models/College.model.js';
import User from '../models/User.model.js';
import generateUniqueCode from '../utils/generateCode.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Find a college by name, ignoring case and surrounding spaces, so
// "ABC College" and "abc college" are treated as the same college.
export const findCollegeByName = (name) =>
    College.findOne({ name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') });

const generateCode = async () => {
    let code;
    let exists = true;

    while (exists) {
        code = generateUniqueCode();
        exists = await Class.findOne({ classCode: code });
    }

    return code;
};

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// The teacher enters ALL college-related data here, once. Students never type
// college, subject or class details, so everybody sees the same consistent data.
export const createClass = async (req, res) => {
    const className = text(req.body.className, 80);
    const collegeName = text(req.body.collegeName, 120);
    const department = text(req.body.department, 100);
    const semester = text(req.body.semester, 30);
    const academicYear = text(req.body.academicYear, 20);
    const { subjects } = req.body;
    const teacherId = req.user._id;

    if (!className || !collegeName) {
        return res.status(400).json({ message: 'Class name and college name are required.' });
    }

    const cleanSubjects = Array.isArray(subjects)
        ? subjects
              .map((s) => ({ name: text(s?.name, 100), subjectCode: text(s?.subjectCode, 30) }))
              .filter((s) => s.name)
        : [];

    if (cleanSubjects.length === 0) {
        return res.status(400).json({ message: 'Add at least one subject.' });
    }

    const lowerNames = cleanSubjects.map((s) => s.name.toLowerCase());
    if (new Set(lowerNames).size !== lowerNames.length) {
        return res.status(400).json({ message: 'Each subject name can only be used once in a class.' });
    }

    try {
        // Auto-create the college the first time someone from it creates a class
        let college = await findCollegeByName(collegeName);
        if (!college) {
            college = await College.create({ name: collegeName });
        }

        const classCode = await generateCode();

        const newClass = await Class.create({
            className,
            classCode,
            college: college._id,
            department,
            semester,
            academicYear,
            subjects: cleanSubjects.map((s) => ({ ...s, teachers: [teacherId] })),
        });

        await User.findByIdAndUpdate(teacherId, { $addToSet: { classes: newClass._id } });

        const created = await Class.findById(newClass._id).populate('college', 'name');
        res.status(201).json({ message: 'Class created', class: created });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error while creating the class.' });
    }
};

export const getTeacherClasses = async (req, res) => {
    try {
        const classes = await Class.find({ 'subjects.teachers': req.user._id })
            .populate('college', 'name')
            .sort({ createdAt: -1 });
        res.status(200).json({ classes });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch classes' });
    }
};

// @desc    One class with its roster (names + roll numbers)
// @route   GET /api/teacher/classes/:classId
export const getClassDetail = async (req, res) => {
    const cls = await Class.findById(req.params.classId)
        .populate('college', 'name')
        .populate('students', 'name email rollNumber');

    if (!cls) {
        return res.status(404).json({ message: 'Class not found.' });
    }

    const teaches = cls.subjects.some((s) => s.teachers.some((t) => t.equals(req.user._id)));
    if (!teaches) {
        return res.status(403).json({ message: 'You do not teach in this class.' });
    }

    res.status(200).json({ class: cls });
};
