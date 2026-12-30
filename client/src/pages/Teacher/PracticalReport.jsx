import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { useGetPracticalReportQuery } from '../../features/teacher/teacherApi';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { Button } from '../../components/ui/button';
import { ErrorState, LoadingState } from '../../components/common/Feedback';

const csvCell = (value) => {
  let text = String(value ?? '');
  if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

const downloadCsv = (report) => {
  const columns = ['Roll number', 'Student', 'Email', 'Status', 'Submitted at', 'Late'];
  const rows = report.rows.map((row) => [
    row.rollNumber,
    row.studentName,
    row.email,
    row.status,
    row.submittedOn ? new Date(row.submittedOn).toLocaleString() : '',
    row.isLate ? 'Yes' : 'No',
  ]);
  const content = [columns, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `practical-${report.practical.number}-report.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
};

const PracticalReport = () => {
  const { practicalId } = useParams();
  const { data, isLoading, error } = useGetPracticalReportQuery(practicalId);

  if (isLoading) return <Page><LoadingState label="Loading class report…" /></Page>;
  if (error || !data) return <Page><ErrorState title="Could not load this report">{error?.data?.message}</ErrorState></Page>;

  return (
    <Page>
      <Link to={`/teacher/class/${data.class._id}/subject/${data.subject._id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {data.subject.name}
      </Link>
      <PageHeader
        title={`Practical ${data.practical.number} report`}
        description={`${data.practical.title} · ${data.class.name} · ${data.rows.length} enrolled students`}
        actions={<Button onClick={() => downloadCsv(data)}><Download className="h-4 w-4" /> Download CSV</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['Approved', data.counts.approved],
          ['Pending', data.counts.pending],
          ['Revision required', data.counts.revisionRequired],
          ['Overdue', data.counts.overdue],
          ['Not submitted', data.counts.notSubmitted],
        ].map(([label, count]) => (
          <div key={label} className="rounded-lg border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{count}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
            <tr><th className="px-4 py-3">Roll number</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3">Deadline</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.rows.map((row) => (
              <tr key={row.studentId}>
                <td className="px-4 py-3">{row.rollNumber || '—'}</td>
                <td className="px-4 py-3"><span className="font-medium">{row.studentName}</span><span className="block text-xs text-muted-foreground">{row.email}</span></td>
                <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                <td className="px-4 py-3">{row.submittedOn ? new Date(row.submittedOn).toLocaleString() : '—'}{row.isLate && <span className="ml-2 text-xs text-red-700">Late</span>}</td>
                <td className="px-4 py-3">{data.practical.deadline ? new Date(data.practical.deadline).toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
};

export default PracticalReport;
