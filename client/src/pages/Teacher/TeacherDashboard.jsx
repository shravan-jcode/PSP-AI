// src/pages/Teacher/TeacherDashboard.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useGetClassesQuery, useGetSubmissionsQuery } from '../../features/teacher/teacherApi';

import { Button } from '../../components/ui/button';
import { Loader2, AlertTriangle, ChevronRight } from 'lucide-react';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/Feedback';

const Stat = ({ label, value, loading, error, to, linkText }) => (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
        <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <div className="mt-1 h-10">
                {loading ? (
                    <Loader2 className="mt-2 h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" />
                ) : error ? (
                    <span className="mt-2 inline-flex items-center gap-1.5 text-sm text-red-700">
                        <AlertTriangle className="h-4 w-4" /> Could not load
                    </span>
                ) : (
                    <p className="text-3xl font-semibold text-foreground">{value}</p>
                )}
            </div>
        </div>
        <Link to={to} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            {linkText} <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
    </div>
);

const TeacherDashboard = () => {
    const { user } = useSelector((state) => state.auth);

    // 1. Fetch Teacher's Classes
    const {
        data: classes = [],
        isLoading: classesLoading,
        error: classesError
    } = useGetClassesQuery();

    // 2. Fetch Pending Submissions
    const {
        data: submissionsData,
        isLoading: submissionsLoading,
        error: submissionsError
    } = useGetSubmissionsQuery();

    const pendingSubmissionsCount = submissionsData?.data?.length || 0;

    const recentClasses = classes.slice(0, 3);
    const totalClasses = classes.length;

    return (
        <Page>
            <PageHeader
                title={user?.name ? `Welcome, ${user.name}` : 'Dashboard'}
                description="Review pending practicals and manage your classes."
                actions={
                    <Button asChild size="sm">
                        <Link to="/teacher/create-class">Create a class</Link>
                    </Button>
                }
            />

            <div className="grid gap-4 sm:grid-cols-3">
                <Stat
                    label="Waiting for review"
                    value={pendingSubmissionsCount}
                    loading={submissionsLoading}
                    error={submissionsError}
                    to="/teacher/submissions"
                    linkText="Review practicals"
                />
                <Stat
                    label="Classes"
                    value={totalClasses}
                    loading={classesLoading}
                    error={classesError}
                    to="/teacher/create-class"
                    linkText="Manage classes"
                />
                <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <div>
                        <p className="text-sm text-muted-foreground">Approved practicals</p>
                        <p className="mt-2 text-sm text-foreground">Search approved work by student, subject or class.</p>
                    </div>
                    <Link to="/teacher/all-practicals" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                        Open approved list <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            <section>
                <h2 className="mb-3 text-sm font-semibold text-foreground">Recent classes</h2>

                {classesError && <p className="text-sm text-red-700">Error fetching classes.</p>}

                {!classesLoading && !classesError && totalClasses === 0 && (
                    <EmptyState
                        title="You have not created any classes"
                        action={
                            <Button asChild>
                                <Link to="/teacher/create-class">Create your first class</Link>
                            </Button>
                        }
                    >
                        Create a class to get a code you can share with your students.
                    </EmptyState>
                )}

                {recentClasses.length > 0 && (
                    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                        {recentClasses.map((cls) => (
                            <li key={cls._id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-emerald-50/40">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-foreground">{cls.className}</p>
                                    <p className="text-sm text-muted-foreground">{cls.subjects.map((s) => s.name).join(', ') || 'No subject'}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                                        {cls.classCode}
                                    </span>
                                    <Link to={`/teacher/class/${cls._id}`} className="text-sm font-medium text-primary hover:underline">
                                        Manage
                                    </Link>
                                    <Link
                                        to={`/teacher/submissions?classId=${cls._id}`}
                                        className="text-sm font-medium text-primary hover:underline"
                                    >
                                        Submissions
                                    </Link>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {totalClasses > 3 && (
                    <p className="mt-3 text-sm">
                        <Link to="/teacher/create-class" className="font-medium text-primary hover:underline">
                            View all {totalClasses} classes
                        </Link>
                    </p>
                )}
            </section>
        </Page>
    );
};

export default TeacherDashboard;
