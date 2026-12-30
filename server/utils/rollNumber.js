// utils/rollNumber.js
import Class from '../models/Class.model.js';
import User from '../models/User.model.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const ROLL_NUMBER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\-_/. ]{0,19}$/;

// Two students of the same class must never share a roll number, otherwise the
// teacher's lists and reports become confusing.
export const rollNumberTaken = async ({ rollNumber, classIds, excludeUserId }) => {
    if (!rollNumber || !classIds?.length) return false;

    const classes = await Class.find({ _id: { $in: classIds } }).select('students');
    const studentIds = [
        ...new Set(classes.flatMap((c) => c.students.map(String))),
    ].filter((id) => id !== String(excludeUserId));
    if (studentIds.length === 0) return false;

    const clash = await User.exists({
        _id: { $in: studentIds },
        role: 'Student',
        rollNumber: new RegExp(`^${escapeRegex(rollNumber)}$`, 'i'),
    });
    return Boolean(clash);
};
