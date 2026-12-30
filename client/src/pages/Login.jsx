// src/pages/Login.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { startSession } from '../features/auth/session';
import { useLoginMutation } from '../features/auth/authApi';

import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Notice } from '../components/common/Feedback';
import { Loader2 } from 'lucide-react';
import { getErrorMessage } from '../lib/errors';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [localError, setLocalError] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { user } = useSelector((state) => state.auth);
    const [login, { isLoading, error }] = useLoginMutation();
    // Server error is derived during render, so no effect/setState is needed
    const shownError = localError || (submitted && error ? getErrorMessage(error, 'Login failed.') : '');

    useEffect(() => {
        if (user) {
            const path = user.role === 'Teacher' ? '/teacher/dashboard' : '/student/dashboard';
            navigate(path, { replace: true });
        }
    }, [user, navigate]);

    const submitHandler = async (e) => {
        e.preventDefault();
        setLocalError('');
        setSubmitted(true);

        if (!email || !password)
            return setLocalError('Email and password required.');

        try {
            const res = await login({ email, password }).unwrap();
            dispatch(startSession(res.user));
        } catch {
            // the error message is shown from the mutation state
        }
    };

    return (
        <div>
            <div className="mb-6">
                <h1 className="text-2xl font-semibold text-foreground">Log in to PracticalHub AI</h1>
                <p className="mt-1 text-sm text-muted-foreground">Use the email and password you registered with.</p>
            </div>

            <form onSubmit={submitHandler} className="space-y-5" noValidate>
                {shownError && <Notice type="error">{shownError}</Notice>}
                {error?.data?.code === 'EMAIL_NOT_VERIFIED' && (
                    <Link to={`/verify-email?email=${encodeURIComponent(email)}`} className="block text-sm font-semibold text-primary hover:underline">Verify your email address</Link>
                )}

                <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isLoading}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                    />
                </div>

                <Button className="w-full" disabled={isLoading}>
                    {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Logging in…</> : "Log in"}
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
                Don't have an account?
                <Link to="/signup" className="ml-1 font-medium text-primary hover:underline">
                    Sign up
                </Link>
            </p>
        </div>
    );
};

export default Login;
