import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Loader2 } from 'lucide-react';
import { useGetCompletionEligibilityQuery, useIssueCompletionReportMutation, useRevokeCompletionReportMutation } from '../../features/teacher/teacherApi';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { ErrorState, LoadingState, Notice } from '../../components/common/Feedback';

const CompletionReports = () => {
  const { classId, subjectId } = useParams();
  const { data, isLoading, error } = useGetCompletionEligibilityQuery({ classId, subjectId });
  const [issue, { isLoading: issuing, error: issueError }] = useIssueCompletionReportMutation();
  const [revoke, { isLoading: revoking, error: revokeError }] = useRevokeCompletionReportMutation();

  if (isLoading) return <Page><LoadingState label="Checking practical completion…" /></Page>;
  if (error || !data) return <Page><ErrorState title="Could not load completion status">{error?.data?.message}</ErrorState></Page>;

  const issueFor = async (studentId) => {
    try {
      await issue({ classId, subjectId, studentId }).unwrap();
    } catch {
      // Mutation error is shown below the page heading.
    }
  };
  const revokeReport = async (reportId) => {
    if (!window.confirm('Revoke this completion report? Its verification page will show that it is no longer valid.')) return;
    try { await revoke(reportId).unwrap(); } catch { /* Error is shown above the table. */ }
  };

  return (
    <Page>
      <Link to={`/teacher/class/${classId}/subject/${subjectId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {data.subject.name}
      </Link>
      <PageHeader title="Completion reports" description="A student is eligible after every practical in this subject has been approved." />
      {issueError && <Notice type="error">{issueError?.data?.message || 'Could not issue the report.'}</Notice>}
      {revokeError && <Notice type="error">{revokeError?.data?.message || 'Could not revoke the report.'}</Notice>}
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
            <tr><th className="px-4 py-3">Roll number</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Approved practicals</th><th className="px-4 py-3">Report</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.students.map((student) => (
              <tr key={student.studentId}>
                <td className="px-4 py-3">{student.rollNumber || '—'}</td>
                <td className="px-4 py-3"><span className="font-medium">{student.name}</span><span className="block text-xs text-muted-foreground">{student.email}</span></td>
                <td className="px-4 py-3">{student.completedCount} / {student.practicalCount}</td>
                <td className="px-4 py-3">{student.reportId ? <Link className={`font-medium hover:underline ${student.reportRevoked ? 'text-red-700' : 'text-primary'}`} to={`/verify/${student.reportId}`}>{student.reportRevoked ? 'Revoked · verify' : 'Issued · verify'}</Link> : student.eligible ? 'Eligible' : 'Not eligible'}</td>
                <td className="px-4 py-3 text-right">
                  {!student.reportId ? <Button size="sm" variant="outline" disabled={!student.eligible || issuing} onClick={() => issueFor(student.studentId)}>
                    {issuing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />} Issue report
                  </Button> : !student.reportRevoked && <Button size="sm" variant="ghost" disabled={revoking} onClick={() => revokeReport(student.reportId)}>Revoke</Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
};

export default CompletionReports;
