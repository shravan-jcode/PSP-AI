import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { startSession } from '../features/auth/session';
import { useResendVerificationMutation, useVerifyEmailMutation } from '../features/auth/authApi';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Notice } from '../components/common/Feedback';
import Page from '../components/common/Page';
import PageHeader from '../components/common/PageHeader';
import { getErrorMessage } from '../lib/errors';

const VerifyEmailPage = () => {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') || '');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [verify, { isLoading: verifying }] = useVerifyEmailMutation();
  const [resend, { isLoading: resending }] = useResendVerificationMutation();

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const result = await verify({ email: email.trim(), code }).unwrap();
      dispatch(startSession(result.user));
      navigate(result.user.role === 'Teacher' ? '/teacher/dashboard' : '/student/dashboard', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Email verification failed.'));
    }
  };

  const sendAgain = async () => {
    setError('');
    setMessage('');
    try {
      const result = await resend(email.trim()).unwrap();
      setMessage(result.message);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not send another code.'));
    }
  };

  return <Page narrow>
    <PageHeader title="Verify your email" description="We’ll send a six-digit code to your actual inbox. It expires after 10 minutes." />
    {error && <Notice type="error">{error}</Notice>}
    {message && <Notice>{message}</Notice>}
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
      <div className="space-y-1.5"><Label htmlFor="email">Email address</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
      <div className="space-y-1.5"><Label htmlFor="code">Six-digit code</Label><Input id="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="font-mono tracking-[0.3em]" /></div>
      <Button type="submit" className="w-full" disabled={verifying || code.length !== 6}>{verifying ? 'Verifying…' : 'Verify email'}</Button>
      <Button type="button" variant="outline" className="w-full" disabled={resending || !email} onClick={sendAgain}>{resending ? 'Sending…' : 'Resend code'}</Button>
    </form>
    <p className="text-sm text-muted-foreground">Already verified? <Link to="/login" className="font-medium text-primary hover:underline">Log in</Link></p>
  </Page>;
};

export default VerifyEmailPage;
