import React from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Button } from '../components/ui/button';
import StatusBadge from '../components/common/StatusBadge';
import { ArrowRight, ClipboardCheck, ShieldCheck, Sparkles } from 'lucide-react';

const SAMPLE_ROWS = [
    { subject: 'Database Systems', practical: 'Practical 4', status: 'Approved' },
    { subject: 'Operating Systems', practical: 'Practical 2', status: 'Pending' },
    {
        subject: 'Computer Networks',
        practical: 'Practical 3',
        status: 'Rejected',
        reason: 'Output screenshots for step 3 are missing. Add them and resubmit.',
    },
];

const SampleList = () => (
    <figure className="relative w-full max-w-lg">
        <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-emerald-100/80 via-transparent to-teal-100/70 blur-xl" aria-hidden="true" />
        <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-white shadow-[0_24px_70px_rgba(24,64,48,0.13)]">
            <div className="flex items-center justify-between border-b border-border bg-[#f9fbfa] px-5 py-4">
                <div><p className="text-sm font-semibold text-foreground">My submissions</p><p className="mt-0.5 text-xs text-muted-foreground">A clear view of your practical work</p></div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-primary"><ClipboardCheck className="h-5 w-5" /></span>
            </div>
            <ul className="divide-y divide-border">
                {SAMPLE_ROWS.map((r) => (
                    <li key={r.subject} className="px-5 py-4">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-foreground">{r.subject}</p>
                                <p className="text-xs text-muted-foreground">{r.practical}</p>
                            </div>
                            <StatusBadge status={r.status} />
                        </div>
                        {r.reason && (
                            <p className="mt-2.5 border-l-2 border-red-300 pl-3 text-xs text-muted-foreground">{r.reason}</p>
                        )}
                    </li>
                ))}
            </ul>
        </div>
        <figcaption className="relative mt-3 flex items-center justify-center gap-2 text-xs font-medium text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> Private student work, teacher-led review</figcaption>
    </figure>
);

const HeroSection = () => {
    const { user, isAuthenticated } = useSelector((state) => state.auth);
    const signedIn = isAuthenticated && user;
    const dashboard = signedIn && user.role === 'Teacher' ? '/teacher/dashboard' : '/student/dashboard';

    return (
        <section className="overflow-hidden border-b border-border bg-[radial-gradient(ellipse_at_80%_10%,rgba(203,232,216,0.55),transparent_40%),linear-gradient(180deg,#ffffff_0%,#f9fbfa_100%)]">
            <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-24">
                <div>
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm"><Sparkles className="h-3.5 w-3.5" /> A simpler practical workflow for colleges</div>
                    <h1 className="max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.65rem]">
                        Practical work, organised from <span className="text-primary">submission to review.</span>
                    </h1>
                    <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                        Teachers set shared class requirements and review student work in one place. Students submit PDFs, track feedback, and resubmit corrections. AI can assist the teacher while the final decision stays with them.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        {signedIn ? (
                            <Button asChild size="lg">
                                <Link to={dashboard}>Go to dashboard</Link>
                            </Button>
                        ) : (
                            <>
                                <Button asChild size="lg">
                                    <Link to="/signup">Create an account</Link>
                                </Button>
                                <Button asChild size="lg" variant="outline">
                                    <Link to="/login">Log in</Link>
                                </Button>
                            </>
                        )}
                        <Link to="/learn-more" className="inline-flex items-center gap-1 px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                            See how it works <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                    <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground"><span>Teacher-controlled reviews</span><span>·</span><span>Cloud file storage</span><span>·</span><span>AI is optional</span></div>
                </div>

                <div className="flex lg:justify-end">
                    <SampleList />
                </div>
            </div>
        </section>
    );
};

export default HeroSection;
