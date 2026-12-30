// src/pages/Student/JoinClass.jsx
import React, { useState } from 'react';
import { useJoinClassMutation } from '../../features/student/studentApi';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';

import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Loader2 } from 'lucide-react';
import Page from '../../components/common/Page';
import { Notice } from '../../components/common/Feedback';

const JoinClass = () => {
    const [classCode, setClassCode] = useState('');
    const [message, setMessage] = useState(null); // { type: 'success' | 'error', text: string }
    const navigate = useNavigate();

    const [joinClass, { isLoading }] = useJoinClassMutation();

    const onChange = (e) => {
        // Codes are stored in uppercase
        setClassCode(e.target.value.toUpperCase());
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);

        if (!classCode) {
            return setMessage({ type: "error", text: "Please enter a class code." });
        }

        try {
            await joinClass(classCode).unwrap();

            setMessage({
                type: "success",
                text: "You have joined the class. Taking you to My subjects…"
            });

            setClassCode('');

            setTimeout(() => {
                navigate('/student/my-classes');
            }, 1000);

        } catch (err) {
            const errorText = err.data?.message || "Failed to join class. Please check the code and try again.";
            setMessage({
                type: "error",
                text: errorText,
            });
        }
    };

    return (
        <Page narrow>
            <div className="mx-auto max-w-md rounded-lg border border-border bg-card p-6 sm:p-8">
                <h1 className="text-2xl font-semibold text-foreground">Join a class</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Enter the class code your teacher shared with you.
                </p>

                <form onSubmit={onSubmit} className="mt-6 space-y-5">
                    {message && <Notice type={message.type}>{message.text}</Notice>}

                    <div className="space-y-1.5">
                        <Label htmlFor="classCode">Class code</Label>
                        <Input
                            id="classCode"
                            value={classCode}
                            onChange={onChange}
                            placeholder="For example, B4X9YZ"
                            disabled={isLoading}
                            className="h-11 text-center font-mono text-lg tracking-widest"
                            maxLength={8}
                            autoComplete="off"
                            autoFocus
                        />
                        <p className="text-xs text-muted-foreground">Codes are 6 to 8 characters and not case-sensitive.</p>
                    </div>

                    <Button type="submit" disabled={isLoading} className="w-full">
                        {isLoading ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Joining…
                            </>
                        ) : (
                            "Join class"
                        )}
                    </Button>
                </form>

                <p className="mt-6 text-center text-sm">
                    <Link to="/student/dashboard" className="text-muted-foreground hover:text-foreground hover:underline">
                        Back to dashboard
                    </Link>
                </p>
            </div>
        </Page>
    );
};

export default JoinClass;
