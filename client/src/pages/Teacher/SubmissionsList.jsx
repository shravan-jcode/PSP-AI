// src/pages/Teacher/SubmissionsList.jsx
import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useGetSubmissionsQuery } from '../../features/teacher/teacherApi';

import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/Feedback';

const getStudentKey = (submission) => submission.studentId
    ? `id:${submission.studentId}`
    : `legacy:${submission.studentName || 'unknown'}:${submission.studentRollNumber || ''}`;

const SubmissionsList = () => {
    const { data, isLoading, error } = useGetSubmissionsQuery();
    const [searchParams, setSearchParams] = useSearchParams();
    const classIdFilter = searchParams.get('classId');

    const allSubmissions = useMemo(() => data?.data || [], [data]);
    const submissions = useMemo(
        () => (classIdFilter ? allSubmissions.filter((s) => String(s.classId) === classIdFilter) : allSubmissions),
        [allSubmissions, classIdFilter]
    );
    const filteredClassName = classIdFilter ? allSubmissions.find((s) => String(s.classId) === classIdFilter)?.className : null;

    const [selectedSubject, setSelectedSubject] = useState('all');
    const [selectedStudentKey, setSelectedStudentKey] = useState('all');

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const uniqueSubjects = useMemo(() => {
        if (!submissions.length) return [];
        return [...new Set(submissions.map((s) => s.subject?.trim()).filter(Boolean))];
    }, [submissions]);

    const uniqueStudents = useMemo(() => {
        const studentsMap = new Map();
        submissions.forEach(s => {
            const key = getStudentKey(s);
            if (!studentsMap.has(key)) {
                studentsMap.set(key, {
                    key,
                    name: s.studentName || 'Unknown student',
                    roll: s.studentRollNumber,
                });
            }
        });
        return Array.from(studentsMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    }, [submissions]);

    const filteredSubmissions = useMemo(() => {
        let filtered = submissions;

        if (selectedSubject !== 'all') {
            filtered = filtered.filter(s => s.subject === selectedSubject);
        }

        if (selectedStudentKey !== 'all') {
            filtered = filtered.filter((s) => getStudentKey(s) === selectedStudentKey);
        }

        return filtered;
    }, [submissions, selectedSubject, selectedStudentKey]);

    return (
        <Page>
            <PageHeader
                title="Pending review"
                description={`${filteredSubmissions.length} ${filteredSubmissions.length === 1 ? 'practical is' : 'practicals are'} waiting for your decision.`}
                actions={
                    <>
                        <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                            <SelectTrigger className="w-44 bg-white" aria-label="Filter by subject">
                                <SelectValue placeholder="Subject" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All subjects</SelectItem>
                                {uniqueSubjects.map(subject => (
                                    <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={selectedStudentKey} onValueChange={setSelectedStudentKey}>
                            <SelectTrigger className="w-56 bg-white" aria-label="Filter by student">
                                <SelectValue placeholder="Student" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All students</SelectItem>
                                {uniqueStudents.map(student => (
                                    <SelectItem key={student.key} value={student.key}>
                                        {student.name}{student.roll ? ` (${student.roll})` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </>
                }
            />

            {classIdFilter && (
                <p className="text-sm text-muted-foreground">
                    Showing only {filteredClassName ? <span className="font-medium text-foreground">{filteredClassName}</span> : 'one class'}.{' '}
                    <button type="button" className="font-medium text-primary hover:underline" onClick={() => setSearchParams({})}>
                        Show all classes
                    </button>
                </p>
            )}

            {isLoading && <LoadingState label="Loading pending practicals…" />}

            {error && (
                <ErrorState title="Could not load submissions.">
                    {error.error || error.data?.message || 'Server error.'}
                </ErrorState>
            )}

            {!isLoading && !error && submissions.length === 0 && (
                <EmptyState title="Nothing to review">There are no pending submissions right now.</EmptyState>
            )}

            {!isLoading && submissions.length > 0 && filteredSubmissions.length === 0 && (
                <EmptyState title="No submissions match these filters">Change the subject or student filter to see more.</EmptyState>
            )}

            {filteredSubmissions.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-border bg-card">
                    <table className="w-full min-w-[44rem] text-left text-sm">
                        <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                            <tr>
                                <th className="px-5 py-2.5 font-medium">Student</th>
                                <th className="px-5 py-2.5 font-medium">Subject</th>
                                <th className="px-5 py-2.5 font-medium">Practical</th>
                                <th className="px-5 py-2.5 font-medium">Submitted</th>
                                <th className="px-5 py-2.5 text-right font-medium"><span className="sr-only">Action</span></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {filteredSubmissions.map((submission) => (
                                <tr key={submission.practicalId}>
                                    <td className="px-5 py-3">
                                        <p className="font-medium text-foreground">{submission.studentName}</p>
                                        <p className="text-xs text-muted-foreground">Roll {submission.studentRollNumber || 'not added'}</p>
                                    </td>
                                    <td className="px-5 py-3">
                                        <p className="text-foreground">{submission.subject}</p>
                                        <p className="text-xs text-muted-foreground">{submission.className}</p>
                                    </td>
                                    <td className="px-5 py-3">
                                        <p className="text-foreground">{submission.practicalNumber}{submission.practicalTitle ? ` — ${submission.practicalTitle}` : ''}</p>
                                        {submission.isLate && <p className="text-xs text-red-700">Late</p>}
                                        {submission.submissionCount > 1 && (
                                            <p className="text-xs text-amber-700">
                                                Resubmitted (upload {submission.submissionCount})
                                            </p>
                                        )}
                                    </td>
                                    <td className="px-5 py-3 text-muted-foreground">{formatDate(submission.submittedOn)}</td>
                                    <td className="px-5 py-3 text-right">
                                        <Button asChild size="sm">
                                            <Link to={`/teacher/check-practical/${submission.practicalId}`}>Review</Link>
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </Page>
    );
};

export default SubmissionsList;
