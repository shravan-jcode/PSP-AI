import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import { createHttpOnlyCookie, clearAuthCookie } from '../utils/cookieHandler.js';
import { ROLL_NUMBER_PATTERN, rollNumberTaken } from '../utils/rollNumber.js';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { sendVerificationCode } from '../services/emailService.js';

// Helper function to generate JWT and set cookie
const generateToken = (res, userId) => {
    const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
    createHttpOnlyCookie(res, token);
};

const hashVerificationCode = (code) => createHmac('sha256', process.env.JWT_SECRET).update(code).digest('hex');

const publicUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerified: user.emailVerified,
    rollNumber: user.rollNumber,
});

// @desc    Register a new user
// @route   POST /api/auth/signup
// @access  Public
// Only name, e-mail, password and role are asked at signup.
//  - College details are entered by the teacher when creating a class.
//  - Students add their roll number later, from the Profile page.
const signup = async (req, res) => {
    const { name, password, role } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (!name?.trim() || !email || !password || !role) {
        return res.status(400).json({ message: 'Please fill all required fields.' });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ message: 'Please enter a valid email address, e.g. name@gmail.com.' });
    }

    if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    if (!['Student', 'Teacher'].includes(role)) {
        return res.status(400).json({ message: 'Role must be either Student or Teacher.' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
        return res.status(400).json({ message: 'User with this email already exists.' });
    }

    // Validation errors from the schema are turned into 400s by the error middleware
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const now = new Date();
    await User.create({
        name: name.trim(),
        email,
        password, // hashed in the pre-save hook
        role,
        emailVerified: false,
        emailVerificationCodeHash: hashVerificationCode(code),
        emailVerificationExpiresAt: new Date(now.getTime() + 10 * 60 * 1000),
        emailVerificationLastSentAt: now,
        emailVerificationAttempts: 0,
    });
    try {
        await sendVerificationCode({ to: email, name: name.trim(), code });
    } catch (error) {
        await User.deleteOne({ email, emailVerified: false });
        return res.status(error.statusCode || 502).json({ message: error.message || 'Could not send the verification email. Check SMTP settings and try again.' });
    }
    res.status(202).json({ verificationRequired: true, email, message: 'We sent a six-digit verification code to your email address.' });
};

const verifyEmail = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    const code = String(req.body.code || '').trim();
    if (!email || !/^\d{6}$/.test(code)) return res.status(400).json({ message: 'Enter the email address and six-digit code.' });
    const user = await User.findOne({ email }).select('+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts');
    if (!user) return res.status(404).json({ message: 'Account not found. Please sign up again.' });
    if (user.emailVerified) return res.status(409).json({ message: 'This email address is already verified. Please log in.' });
    if (!user.emailVerificationExpiresAt || user.emailVerificationExpiresAt < new Date()) return res.status(410).json({ message: 'That code has expired. Request a new code.' });
    if (user.emailVerificationAttempts >= 5) return res.status(429).json({ message: 'Too many incorrect codes. Request a new code.' });
    const submittedHash = hashVerificationCode(code);
    const matches = timingSafeEqual(Buffer.from(submittedHash), Buffer.from(user.emailVerificationCodeHash || ''.padEnd(64, '0')));
    if (!matches) {
        user.emailVerificationAttempts += 1;
        await user.save();
        return res.status(400).json({ message: 'That verification code is incorrect.' });
    }
    user.emailVerified = true;
    user.emailVerificationCodeHash = null;
    user.emailVerificationExpiresAt = null;
    user.emailVerificationAttempts = 0;
    await user.save();
    generateToken(res, user._id);
    res.json({ user: publicUser(user) });
};

const resendVerification = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) return res.status(400).json({ message: 'Enter the email address used to sign up.' });
    const user = await User.findOne({ email }).select('+emailVerificationLastSentAt +emailVerificationAttempts');
    if (!user) return res.status(404).json({ message: 'Account not found. Please sign up again.' });
    if (user.emailVerified) return res.status(409).json({ message: 'This email address is already verified. Please log in.' });
    const waitMs = 60_000 - (Date.now() - new Date(user.emailVerificationLastSentAt || 0).getTime());
    if (waitMs > 0) return res.status(429).json({ message: `Please wait ${Math.ceil(waitMs / 1000)} seconds before requesting another code.` });
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const now = new Date();
    user.emailVerificationCodeHash = hashVerificationCode(code);
    user.emailVerificationExpiresAt = new Date(now.getTime() + 10 * 60 * 1000);
    user.emailVerificationLastSentAt = now;
    user.emailVerificationAttempts = 0;
    await user.save();
    try {
        await sendVerificationCode({ to: user.email, name: user.name, code });
    } catch (error) {
        return res.status(error.statusCode || 502).json({ message: error.message || 'Could not send the verification email.' });
    }
    res.json({ message: 'A new verification code was sent.' });
};

// @desc    Log a user in
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
    const { password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+password');

    if (user && (await user.matchPassword(password))) {
        if (!user.emailVerified) return res.status(403).json({ code: 'EMAIL_NOT_VERIFIED', message: 'Verify your email address before logging in.' });
        generateToken(res, user._id);
        res.json({ user: publicUser(user) });
    } else {
        res.status(401).json({ message: 'Invalid email or password.' });
    }
};

const logout = (req, res) => {
    clearAuthCookie(res);
    res.status(200).json({ message: 'Logged out successfully' });
};

const getMe = async (req, res) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Not authenticated' });
    }
    res.json({ user: req.user });
};

// @desc    Update own profile (name, and the roll number for students)
// @route   PATCH /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
    const user = await User.findById(req.user._id);
    const { name } = req.body;

    if (name !== undefined) {
        if (!String(name).trim()) {
            return res.status(400).json({ message: 'Name cannot be empty.' });
        }
        user.name = String(name).trim();
    }

    if (req.body.rollNumber !== undefined) {
        if (user.role !== 'Student') {
            return res.status(400).json({ message: 'Only students have a roll number.' });
        }

        const rollNumber = String(req.body.rollNumber).trim();
        if (!ROLL_NUMBER_PATTERN.test(rollNumber)) {
            return res.status(400).json({
                message: 'Enter a roll number of up to 20 letters, numbers, spaces or - _ / . characters.',
            });
        }

        const taken = await rollNumberTaken({
            rollNumber,
            classIds: user.classes,
            excludeUserId: user._id,
        });
        if (taken) {
            return res.status(409).json({
                message: 'Another student in one of your classes already uses this roll number.',
            });
        }
        user.rollNumber = rollNumber;
    }

    await user.save();
    res.json({ user: publicUser(user), message: 'Profile updated.' });
};

export { signup, verifyEmail, resendVerification, login, logout, getMe, updateProfile };
