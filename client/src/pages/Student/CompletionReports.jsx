import React from 'react';
import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import { useGetCompletionReportsQuery } from '../../features/student/studentApi';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/Feedback';

const CompletionReports = () => {
  const { data, isLoading, error } = useGetCompletionReportsQuery();
  if (isLoading) return <Page><LoadingState label="Loading your completion reports…" /></Page>;
  if (error) return <Page><ErrorState title="Could not load completion reports" /></Page>;
  const reports = data?.reports || [];

  return (
    <Page>
      <PageHeader title="Subject completion reports" description="Reports issued by your teachers after you complete a subject’s required practicals." />
      {reports.length === 0 ? <EmptyState title="No reports issued yet">Your teacher can issue a report after all required practicals are approved.</EmptyState> : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {reports.map((report) => <li key={report.reportId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div><p className="font-medium">{report.subjectName}</p><p className="text-sm text-muted-foreground">{report.className} · Issued {new Date(report.issuedAt).toLocaleDateString()}</p></div>
            <Button asChild size="sm"><Link to={`/student/completion-reports/${report.reportId}`}><Award /> Open report</Link></Button>
          </li>)}
        </ul>
      )}
    </Page>
  );
};

export default CompletionReports;
