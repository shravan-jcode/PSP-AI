// src/pages/Teacher/CreateClass.jsx
import React, { useState } from 'react';
import { useCreateClassMutation, useGetClassesQuery } from '../../features/teacher/teacherApi';
import { Link } from 'react-router-dom';

import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';

import { Loader2, Copy, Plus, Trash2 } from 'lucide-react';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { LoadingState, ErrorState, EmptyState, Notice } from '../../components/common/Feedback';
import { classMeta } from '../../lib/format';

const blankSubject = () => ({ name: '', subjectCode: '' });

const CreateClass = () => {
    // The teacher enters ALL college related details once, here. Students never
    // type them, so everyone sees the same consistent data.
    const [form, setForm] = useState({
        collegeName: '',
        department: '',
        className: '',
        semester: '',
        academicYear: '',
    });
    const [subjects, setSubjects] = useState([blankSubject()]);
    const [message, setMessage] = useState(null);

    const [createClass, { isLoading }] = useCreateClassMutation();
    const { data: classes = [], isLoading: fetching, error } = useGetClassesQuery();

    const onChange = (e) => setForm({ ...form, [e.target.id]: e.target.value });

    const setSubject = (index, patch) =>
        setSubjects((list) => list.map((s, i) => (i === index ? { ...s, ...patch } : s)));

    const onSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);

        const cleanSubjects = subjects
            .map((s) => ({ name: s.name.trim(), subjectCode: s.subjectCode.trim() }))
            .filter((s) => s.name);

        if (!form.collegeName.trim() || !form.className.trim()) {
            return setMessage({ type: 'error', text: 'College name and class name are required.' });
        }
        if (cleanSubjects.length === 0) {
            return setMessage({ type: 'error', text: 'Add at least one subject.' });
        }

        try {
            await createClass({ ...form, subjects: cleanSubjects }).unwrap();
            setMessage({ type: 'success', text: 'Class created. Share its code with your students.' });
            setForm((f) => ({ ...f, department: '', className: '', semester: '', academicYear: '' }));
            setSubjects([blankSubject()]);
        } catch (err) {
            setMessage({ type: 'error', text: err.data?.message || 'Failed to create class. Please try again.' });
        }
    };

    const copyCode = async (code) => {
        try {
            await navigator.clipboard.writeText(code);
            setMessage({ type: 'success', text: `Copied class code ${code}` });
        } catch {
            setMessage({ type: 'error', text: `Could not copy automatically. Your class code is ${code}.` });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    return (
        <Page>
            <PageHeader
                title="Classes"
                description="Enter the college details once and get a class code. Students join with the code and see exactly what you entered."
            />

            {message && <Notice type={message.type}>{message.text}</Notice>}

            <section className="rounded-lg border border-border bg-card">
                <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">New class</h2>
                <form onSubmit={onSubmit} className="space-y-5 p-5">
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="collegeName">College name</Label>
                            <Input id="collegeName" value={form.collegeName} onChange={onChange} placeholder="ABC College of Science" disabled={isLoading} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="department">Department <span className="font-normal text-muted-foreground">(optional)</span></Label>
                            <Input id="department" value={form.department} onChange={onChange} placeholder="Computer Science" disabled={isLoading} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="className">Class name</Label>
                            <Input id="className" value={form.className} onChange={onChange} placeholder="TYCS, FYIT or CS501" disabled={isLoading} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="semester">Semester <span className="font-normal text-muted-foreground">(optional)</span></Label>
                                <Input id="semester" value={form.semester} onChange={onChange} placeholder="Sem 4" disabled={isLoading} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="academicYear">Year <span className="font-normal text-muted-foreground">(optional)</span></Label>
                                <Input id="academicYear" value={form.academicYear} onChange={onChange} placeholder="2026-27" disabled={isLoading} />
                            </div>
                        </div>
                    </div>

                    <fieldset className="space-y-3">
                        <legend className="text-sm font-medium text-foreground">Subjects</legend>
                        {subjects.map((s, i) => (
                            <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[2fr_1fr_auto]">
                                <Input
                                    value={s.name}
                                    onChange={(e) => setSubject(i, { name: e.target.value })}
                                    placeholder="Subject name, e.g. Database Management Systems"
                                    aria-label={`Subject ${i + 1} name`}
                                    disabled={isLoading}
                                />
                                <Input
                                    className="order-3 col-span-2 sm:order-none sm:col-span-1"
                                    value={s.subjectCode}
                                    onChange={(e) => setSubject(i, { subjectCode: e.target.value })}
                                    placeholder="Code, e.g. DBMS-SEM4 (optional)"
                                    aria-label={`Subject ${i + 1} code`}
                                    disabled={isLoading}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setSubjects((list) => (list.length > 1 ? list.filter((_, idx) => idx !== i) : list))}
                                    disabled={subjects.length === 1 || isLoading}
                                    aria-label={`Remove subject ${i + 1}`}
                                >
                                    <Trash2 />
                                </Button>
                            </div>
                        ))}
                        <Button type="button" variant="outline" size="sm" onClick={() => setSubjects((l) => [...l, blankSubject()])} disabled={isLoading}>
                            <Plus /> Add another subject
                        </Button>
                    </fieldset>

                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Creating…</>) : 'Create class and get code'}
                    </Button>
                </form>
            </section>

            <section>
                <h2 className="mb-3 text-sm font-semibold text-foreground">Your classes ({classes.length})</h2>

                {fetching && <LoadingState label="Loading your classes…" />}

                {error && <ErrorState title="Failed to load classes.">{error.data?.message || 'Server error.'}</ErrorState>}

                {!fetching && classes.length === 0 && !error && (
                    <EmptyState title="No classes yet">Use the form above to create your first class.</EmptyState>
                )}

                {classes.length > 0 && (
                    <div className="overflow-x-auto rounded-lg border border-border bg-card">
                        <table className="w-full min-w-[40rem] text-left text-sm">
                            <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                                <tr>
                                    <th className="px-5 py-2.5 font-medium">Class</th>
                                    <th className="px-5 py-2.5 font-medium">Subjects</th>
                                    <th className="px-5 py-2.5 font-medium">Class code</th>
                                    <th className="px-5 py-2.5 text-right font-medium"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {classes.map((cls) => (
                                    <tr key={cls._id}>
                                        <td className="px-5 py-3">
                                            <p className="font-medium text-foreground">{cls.className}</p>
                                            <p className="text-xs text-muted-foreground">{classMeta(cls)}</p>
                                        </td>
                                        <td className="px-5 py-3 text-muted-foreground">{cls.subjects.map((s) => s.name).join(', ')}</td>
                                        <td className="px-5 py-3">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span className="select-all rounded border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">{cls.classCode}</span>
                                                <Button variant="ghost" size="icon-sm" onClick={() => copyCode(cls.classCode)} aria-label={`Copy class code ${cls.classCode}`}>
                                                    <Copy />
                                                </Button>
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            <span className="inline-flex gap-4">
                                                <Link to={`/teacher/class/${cls._id}`} className="font-medium text-primary hover:underline">Manage</Link>
                                                <Link to={`/teacher/submissions?classId=${cls._id}`} className="font-medium text-primary hover:underline">Submissions</Link>
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </Page>
    );
};

export default CreateClass;
