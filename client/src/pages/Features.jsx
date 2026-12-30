import React from 'react';

const AUDIENCES = [
    {
        title: 'For teachers',
        text: 'Enter the college details once, create practicals with a checklist, and review every submission from one list. Approve it, or send it back with feedback the student can read.',
    },
    {
        title: 'For students',
        text: 'Join a class with its code, pick a practical your teacher created, upload a PDF, and check every submission status in your account.',
    },
    {
        title: 'For the college',
        text: 'Files are stored in the cloud and tied to the class, subject and student, so approved practicals are easy to find later.',
    },
];

const STEPS = [
    { title: 'Teacher creates a class', text: 'The teacher enters the college, subjects and other details once. The portal generates a class code.' },
    { title: 'Students join with the code', text: 'The class and its subjects appear in their account.' },
    { title: 'Student uploads a practical', text: 'Choose one of the practicals the teacher created and attach a PDF file.' },
    { title: 'Teacher reviews it', text: 'The teacher opens the file and approves it, or rejects it with a written reason.' },
    { title: 'Student sees the result', text: 'Approved practicals are final. Rejected ones can be uploaded again.' },
];

const AI_FEATURES = [
    { title: 'Checklist builder', text: 'Describe a practical and AI suggests what the submission must show. You edit it and confirm it.' },
    { title: 'Evidence reviewer', text: 'AI reads the submitted PDF, screenshots included, and reports what it can and cannot find, criterion by criterion.' },
    { title: 'Feedback assistant', text: 'AI drafts a kind, specific comment. You edit it, and nothing is sent until you save.' },
];

const Features = () => {
    return (
        <>
            <section className="bg-background py-14 md:py-20">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    <h2 className="text-2xl font-semibold text-foreground">Built around the practical workflow</h2>
                    <div className="mt-7 grid gap-4 md:grid-cols-3">
                        {AUDIENCES.map((a) => (
                            <div key={a.title} className="rounded-2xl border border-border bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
                                <span className="mb-4 block h-1 w-10 rounded-full bg-primary/70" />
                                <h3 className="text-base font-semibold text-foreground">{a.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="border-y border-border bg-[#edf4f0] py-14 md:py-20">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    <h2 className="text-2xl font-semibold text-foreground">AI that helps the teacher, and never decides</h2>
                    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Powered by Google Gemini. AI findings are suggestions: approving or rejecting is always the teacher's choice.
                    </p>
                    <div className="mt-7 grid gap-4 md:grid-cols-3">
                        {AI_FEATURES.map((a) => (
                            <div key={a.title} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                                <h3 className="text-base font-semibold text-foreground">{a.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-white py-14 md:py-20">
                <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_2fr] lg:px-8">
                    <div>
                        <h2 className="text-2xl font-semibold text-foreground">How a practical moves through PracticalHub AI</h2>
                        <p className="mt-3 max-w-sm text-sm text-muted-foreground">
                            Every submission follows the same five steps, so students and teachers always know what comes next.
                        </p>
                    </div>
                    <ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white px-5 shadow-sm sm:px-6">
                        {STEPS.map((s, i) => (
                            <li key={s.title} className="flex gap-4 py-4">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-input text-sm font-medium text-muted-foreground">
                                    {i + 1}
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-foreground">{s.title}</p>
                                    <p className="mt-0.5 text-sm text-muted-foreground">{s.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>
        </>
    );
};

export default Features;
