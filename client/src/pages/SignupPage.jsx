// src/pages/SignupPage.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { startSession } from '../features/auth/session';
import { useSignupMutation, useVerifyEmailMutation, useResendVerificationMutation } from '../features/auth/authApi';

import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Notice } from '../components/common/Feedback';
import { Loader2 } from 'lucide-react';
import { getErrorMessage } from '../lib/errors';

const SignupPage = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'Student',
    });

    const [localError, setLocalError] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [verificationEmail, setVerificationEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [verificationMessage, setVerificationMessage] = useState('');
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user } = useSelector((state) => state.auth);
    const [signup, { isLoading, error }] = useSignupMutation();
    const [verifyEmail, { isLoading: verifying, error: verificationError }] = useVerifyEmailMutation();
    const [resendVerification, { isLoading: resending }] = useResendVerificationMutation();
    const shownError = localError || (submitted && error ? getErrorMessage(error, 'Registration failed.') : '') || (verificationError ? getErrorMessage(verificationError, 'Email verification failed.') : '');

    useEffect(() => {
        if (user) {
            const dashboard = user.role === 'Teacher' ? '/teacher/dashboard' : '/student/dashboard';
            navigate(dashboard, { replace: true });
        }
    }, [user, navigate]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleRoleChange = (value) => {
        setFormData((prev) => ({ ...prev, role: value }));
    };

    const validateForm = () => {
        const { name, email, password } = formData;

        if (!name.trim() || !email.trim() || !password) return 'All fields required.';
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter a valid email, e.g. name@gmail.com.';
        if (password.length < 6) return 'Password must be 6+ chars.';

        return null;
    };

    const submitHandler = async (e) => {
        e.preventDefault();
        setLocalError('');
        setSubmitted(true);

        const msg = validateForm();
        if (msg) return setLocalError(msg);

        try {
            const res = await signup(formData).unwrap();
            setVerificationEmail(res.email);
            setVerificationMessage(res.message);
        } catch {
            // the error message is shown from the mutation state
        }
    };

    const verifyHandler = async (e) => {
        e.preventDefault();
        setLocalError('');
        try {
            const res = await verifyEmail({ email: verificationEmail, code: verificationCode }).unwrap();
            dispatch(startSession(res.user));
        } catch {
            // The verification API error is shown in the form.
        }
    };

    const resendCode = async () => {
        setLocalError('');
        try {
            const res = await resendVerification(verificationEmail).unwrap();
            setVerificationMessage(res.message);
        } catch (err) {
            setLocalError(getErrorMessage(err, 'Could not send another code.'));
        }
    };

    const roleBtn = (value) =>
        `flex-1 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
            formData.role === value ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
        }`;

    return (
        <div>
            <div className="mb-6">
                <h1 className="text-2xl font-semibold text-foreground">{verificationEmail ? 'Verify your email' : 'Create your account'}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{verificationEmail ? `Enter the six-digit code sent to ${verificationEmail}.` : 'Create an account to submit or review practicals.'}</p>
            </div>

            {verificationEmail ? <form onSubmit={verifyHandler} className="space-y-4" noValidate>
                {shownError && <Notice type="error">{shownError}</Notice>}
                {verificationMessage && <Notice>{verificationMessage}</Notice>}
                <div className="space-y-1.5">
                    <Label htmlFor="verificationCode">Email code</Label>
                    <Input id="verificationCode" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={verificationCode} onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))} disabled={verifying} className="text-center font-mono text-xl tracking-[0.35em]" />
                </div>
                <Button type="submit" className="w-full" disabled={verifying || verificationCode.length !== 6}>{verifying ? 'Verifying…' : 'Verify email and continue'}</Button>
                <Button type="button" variant="outline" className="w-full" onClick={resendCode} disabled={resending}>{resending ? 'Sending…' : 'Send another code'}</Button>
            </form> : <form onSubmit={submitHandler} className="space-y-4" noValidate>
                {shownError && <Notice type="error">{shownError}</Notice>}

                <div className="space-y-1.5">
                    <Label>I am a</Label>
                    <div className="flex gap-1 rounded-md bg-muted p-1" role="group" aria-label="Role">
                        <button type="button" className={roleBtn('Student')} aria-pressed={formData.role === 'Student'}
                            onClick={() => handleRoleChange('Student')} disabled={isLoading}>
                            Student
                        </button>
                        <button type="button" className={roleBtn('Teacher')} aria-pressed={formData.role === 'Teacher'}
                            onClick={() => handleRoleChange('Teacher')} disabled={isLoading}>
                            Teacher
                        </button>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input id="name" type="text" autoComplete="name" value={formData.name}
                        onChange={handleChange} disabled={isLoading} />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" autoComplete="email" value={formData.email}
                        onChange={handleChange} disabled={isLoading} />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" autoComplete="new-password" value={formData.password}
                        onChange={handleChange} disabled={isLoading} />
                    <p className="text-xs text-muted-foreground">At least 6 characters.</p>
                </div>

                <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                    {formData.role === 'Teacher'
                        ? 'Set up your college, class and subjects after you create your account.'
                        : 'No roll number or academic details are needed to register. Your teacher sets the shared college, class and subject details.'}
                </p>

                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</> : 'Create account'}
                </Button>
            </form>}

            <p className="mt-6 text-center text-sm text-muted-foreground">
                Already have an account?
                <Link to="/login" className="ml-1 font-medium text-primary hover:underline">
                    Log in
                </Link>
            </p>
        </div>
    );
};

export default SignupPage;
