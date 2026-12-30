import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";

const BEFORE = [
    "Students print long Word files, which costs money and paper.",
    "Teachers check, sign and stack the printouts by hand.",
    "It is hard to tell who has submitted and who has not.",
    "Finding an old practical means searching through physical files.",
];

const AFTER = [
    "Students upload a PDF or Word file directly.",
    "Teachers approve or reject online, with a written reason.",
    "Every practical shows Pending, Approved or Rejected.",
    "Files are stored digitally and can be opened at any time.",
];

const FEATURES = [
    { title: "Digital submission", text: "Students upload practicals as PDF or Word files, with no printing involved." },
    { title: "Review in one place", text: "Teachers open each file, then approve it or reject it with feedback." },
    { title: "Approved means final", text: "Approved practicals are marked as digitally approved and are locked against further uploads." },
    { title: "Live status", text: "Students see whether each practical is pending, approved or rejected as soon as it changes." },
    { title: "Role-based access", text: "Students and teachers can only see the classes and subjects assigned to them." },
    { title: "Filtering", text: "Teachers can filter submissions by subject, class and student to manage their workload." },
    { title: "One set of college details", text: "The teacher enters the college, subjects and class details once, so every student sees the same data." },
    { title: "AI checklist builder", text: "Gemini suggests what each practical must show. The teacher edits and confirms it." },
    { title: "AI evidence review and feedback", text: "AI reports what it can find in a submitted PDF and drafts feedback. The teacher always decides." },
];

const STEPS = [
    { title: "Student upload", text: "Choose a practical your teacher created, then upload the file. The status becomes Pending." },
    { title: "Teacher evaluation", text: "The teacher views the file, optionally runs the AI review, and chooses Approved or Rejected. A rejection needs feedback." },
    { title: "Completion and tracking", text: "Approved practicals are locked and marked complete. Rejected ones are returned to the student to upload again." },
];

const LearnMore = () => {
    return (
        <div id="learn-more" className="bg-background">
            <section className="border-b border-border bg-white">
                <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
                    <h1 className="max-w-3xl text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
                        Replace printed practical files with an online submission process
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
                        PracticalHub AI lets students upload practical work and lets teachers review it without handling paper. This page explains what changes and how the process works.
                    </p>
                </div>
            </section>

            <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                <h2 className="text-xl font-semibold text-foreground">What changes</h2>
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                    <div className="rounded-lg border border-border bg-card p-6">
                        <h3 className="text-base font-semibold text-foreground">Paper-based process</h3>
                        <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                            {BEFORE.map((t) => (
                                <li key={t} className="flex gap-3">
                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" aria-hidden="true" />
                                    {t}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="rounded-lg border border-primary/30 bg-card p-6">
                        <h3 className="text-base font-semibold text-foreground">With PracticalHub AI</h3>
                        <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                            {AFTER.map((t) => (
                                <li key={t} className="flex gap-3">
                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                                    {t}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section className="border-y border-border bg-white">
                <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                    <h2 className="text-xl font-semibold text-foreground">What you can do</h2>
                    <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                        {FEATURES.map((f) => (
                            <div key={f.title} className="border-t border-border pt-4">
                                <h3 className="text-sm font-semibold text-foreground">{f.title}</h3>
                                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
                <h2 className="text-xl font-semibold text-foreground">The workflow</h2>
                <ol className="mt-6 max-w-3xl divide-y divide-border border-y border-border">
                    {STEPS.map((s, i) => (
                        <li key={s.title} className="flex gap-4 py-5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-input text-sm font-medium text-muted-foreground">
                                {i + 1}
                            </span>
                            <div>
                                <h3 className="text-sm font-semibold text-foreground">{s.title}</h3>
                                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
                <div className="mt-10 flex flex-wrap gap-3">
                    <Button asChild>
                        <Link to="/signup">Create an account</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link to="/login">Log in</Link>
                    </Button>
                </div>
            </section>
        </div>
    );
};

export default LearnMore;
