import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Plus, Sparkles } from 'lucide-react';
import { useGetSubjectPracticalsQuery } from '../../features/teacher/teacherApi';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/Feedback';
import { Button } from '../../components/ui/button';
import { formatDateTime } from '../../lib/format';

const Count = ({ label, value, tone }) => (
  <span className={`inline-flex items-baseline gap-1 ${tone}`}>
    <span className="text-sm font-semibold">{value}</span>
    <span className="text-xs">{label}</span>
  </span>
);

const SubjectPracticals = () => {
  const { classId, subjectId } = useParams();
  const { data, isLoading, error } = useGetSubjectPracticalsQuery({ classId, subjectId });

  if (isLoading) return <Page><LoadingState label="Loading practicals…" /></Page>;
  if (error || !data) return <Page><ErrorState title="Could not load this subject.">{error?.data?.message}</ErrorState></Page>;

  const { subject, practicals } = data;

  return (
    <Page>
      <Link to={`/teacher/class/${classId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {data.class.className}
      </Link>

      <PageHeader
        title={subject.name}
        description={`${subject.subjectCode ? subject.subjectCode + ' · ' : ''}${data.class.studentCount} students. Students pick from the practicals you create here, so nobody types a practical name by hand.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline"><Link to={`/teacher/class/${classId}/subject/${subjectId}/completion`}><Award /> Completion reports</Link></Button>
            <Button asChild size="sm"><Link to={`/teacher/class/${classId}/subject/${subjectId}/practical/new`}><Plus /> New practical</Link></Button>
          </div>
        }
      />

      {practicals.length === 0 ? (
        <EmptyState
          title="No practicals yet"
          action={<Button asChild><Link to={`/teacher/class/${classId}/subject/${subjectId}/practical/new`}>Create Practical 1</Link></Button>}
        >
          Create Practical 1, Practical 2 … with an aim and instructions. You can then let AI suggest a checklist.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {practicals.map((p) => (
            <li key={p._id} className="space-y-3 px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">Practical {p.number} — {p.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {p.deadline ? `Deadline ${formatDateTime(p.deadline)}` : 'No deadline'}
                    {p.referenceFiles?.length ? ` · ${p.referenceFiles.length} reference file${p.referenceFiles.length === 1 ? '' : 's'}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {p.criteriaConfirmed ? (
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                      <Sparkles className="h-3 w-3" /> Checklist v{p.criteriaVersion} · {p.criteria.length} criteria
                    </span>
                  ) : (
                    <span className="rounded border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">No checklist yet</span>
                  )}
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/teacher/practical/${p._id}`}>Edit / checklist</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/teacher/practical/${p._id}/report`}>Class report</Link>
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                <Count label="approved" value={p.counts.approved} tone="text-emerald-700" />
                <Count label="pending review" value={p.counts.pending} tone="text-amber-700" />
                <Count label="need revision" value={p.counts.rejected} tone="text-red-700" />
                <Count label="not submitted" value={p.counts.notSubmitted} tone="text-muted-foreground" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
};

export default SubjectPracticals;
