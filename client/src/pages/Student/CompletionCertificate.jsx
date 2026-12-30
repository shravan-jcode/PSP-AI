import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useGetCompletionReportQuery } from '../../features/student/studentApi';
import Page from '../../components/common/Page';
import { Button } from '../../components/ui/button';
import { ErrorState, LoadingState } from '../../components/common/Feedback';

const CompletionCertificate = () => {
  const { reportId } = useParams();
  const { data, isLoading, error } = useGetCompletionReportQuery(reportId);
  if (isLoading) return <Page><LoadingState label="Loading your report…" /></Page>;
  if (error || !data) return <Page><ErrorState title="Could not open this report">This report may not belong to your account.</ErrorState></Page>;

  const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(data.reportId)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(verifyUrl)}`;

  return (
    <Page>
      <style>{'@media print { body * { visibility: hidden !important; } .certificate-print, .certificate-print * { visibility: visible !important; } .certificate-print { position: absolute; inset: 0; width: 100%; border: 0 !important; box-shadow: none !important; } .no-print { display: none !important; } }'}</style>
      <div className="no-print flex items-center justify-between">
        <Link to="/student/completion-reports" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Reports</Link>
        <Button onClick={() => window.print()} disabled={!data.verified}><Printer className="h-4 w-4" /> Print / save as PDF</Button>
      </div>
      <article className="certificate-print mx-auto max-w-4xl border-4 border-double border-slate-400 bg-white p-8 text-center shadow-sm sm:p-12">
        {!data.verified && <p className="mb-5 rounded border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-800">This report has been revoked and is no longer valid.</p>}
        <p className="text-xs uppercase tracking-[0.25em] text-slate-600">Subject completion report</p>
        <h1 className="mt-3 text-3xl font-semibold">{data.collegeName || 'College Practical Record'}</h1>
        <p className="mt-1 text-sm text-slate-600">{[data.department, data.className, data.semester, data.academicYear].filter(Boolean).join(' · ')}</p>
        <div className="mx-auto my-8 max-w-2xl border-y border-slate-300 py-7">
          <p>This document records that</p>
          <h2 className="my-3 text-2xl font-semibold">{data.studentName}{data.rollNumber ? ` · Roll no. ${data.rollNumber}` : ''}</h2>
          <p>has completed the approved practical work for</p>
          <h3 className="mt-2 text-xl font-semibold">{data.subjectName}{data.subjectCode ? ` (${data.subjectCode})` : ''}</h3>
        </div>
        <div className="mx-auto max-w-2xl text-left">
          <h4 className="mb-2 text-sm font-semibold">Approved practicals</h4>
          <ol className="list-inside list-decimal space-y-1 text-sm">
            {data.practicals.map((practical) => <li key={`${practical.number}-${practical.title}`}>Practical {practical.number} — {practical.title}</li>)}
          </ol>
        </div>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-8 text-left text-xs">
          <div><p>Issued {new Date(data.issuedAt).toLocaleDateString()}</p><p className="mt-1 font-mono">Report ID: {data.reportId}</p><a className="mt-1 block underline" href={verifyUrl}>{verifyUrl}</a></div>
          <img src={qrUrl} alt="QR code to verify this report" width="128" height="128" className="h-32 w-32" />
        </div>
        <div className="mt-14 grid grid-cols-2 gap-10 text-xs sm:grid-cols-4">
          {['Subject teacher', 'HOD', 'College seal', 'External examiner'].map((label) => <div key={label} className="border-t border-slate-500 pt-2">{label}</div>)}
        </div>
      </article>
    </Page>
  );
};

export default CompletionCertificate;
