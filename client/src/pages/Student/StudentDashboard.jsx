import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Building2, ClipboardCheck, Plus } from "lucide-react";
import { useSelector } from "react-redux";
import { useGetMySubjectsQuery, useGetPracticalsQuery } from "../../features/student/studentApi";
import Page from "../../components/common/Page";
import PageHeader from "../../components/common/PageHeader";
import { LoadingState } from "../../components/common/Feedback";

const ActionRow = ({ to, title, text }) => (
    <Link
        to={to}
        className="group flex items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-emerald-50/50 focus-visible:bg-emerald-50/50 focus-visible:outline-none sm:px-5"
    >
        <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary"><ArrowRight className="h-4 w-4" /></span>
            <div>
            <p className="text-sm font-semibold text-foreground">{title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
            </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
);

const StudentDashboard = () => {
    const { user } = useSelector((state) => state.auth);

    const { data, isLoading } = useGetMySubjectsQuery();
    const classes = data?.data || [];
    const { data: practicalData } = useGetPracticalsQuery();
    const needsRevision = (practicalData?.data || []).filter((p) => p.status === "Rejected").length;

    let totalSubjects = 0;
    classes.forEach((cls) => {
        totalSubjects += cls.subjects?.length || 0;
    });

    return (
        <Page>
            <PageHeader
                title={`Welcome, ${user?.name || "Student"}`}
                description="Join a class, submit practicals and check their status."
                actions={<Link to="/student/join-class" className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"><Plus className="h-4 w-4" /> Join a class</Link>}
            />

            {isLoading ? (
                <LoadingState label="Loading your classes…" />
            ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">Classes joined</p><Building2 className="h-5 w-5 text-primary" /></div>
                        <p className="mt-3 text-3xl font-bold text-foreground">{classes.length}</p>
                    </div>
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">Subjects to submit for</p><BookOpen className="h-5 w-5 text-primary" /></div>
                        <p className="mt-3 text-3xl font-bold text-foreground">{totalSubjects}</p>
                    </div>
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">Need corrections</p><ClipboardCheck className="h-5 w-5 text-amber-600" /></div>
                        <p className="mt-3 text-3xl font-bold text-foreground">{needsRevision}</p>
                    </div>
                </div>
            )}

            <section>
                <h2 className="mb-3 text-lg font-semibold text-foreground">Quick links</h2>
                <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    <ActionRow to="/student/my-classes" title="My subjects" text="Pick a subject, read each practical and submit it." />
                    <ActionRow to="/student/check-status" title="Submission status" text="See what is pending, approved or rejected." />
                    <ActionRow to="/student/completion-reports" title="Completion reports" text="Open and print reports issued by your teachers." />
                    <ActionRow to="/student/join-class" title="Join a class" text="Enter the code your teacher gave you." />
                    <ActionRow to="/profile" title="Profile" text="View your account details." />
                </div>
            </section>
        </Page>
    );
};

export default StudentDashboard;
