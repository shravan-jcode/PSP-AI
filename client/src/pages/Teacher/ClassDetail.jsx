import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useGetClassDetailQuery } from '../../features/teacher/teacherApi';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { DetailList } from '../../components/common/DocumentPreview';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/Feedback';
import { Button } from '../../components/ui/button';

const ClassDetail = () => {
  const { classId } = useParams();
  const { data: cls, isLoading, error } = useGetClassDetailQuery(classId);

  if (isLoading) return <Page><LoadingState label="Loading class…" /></Page>;
  if (error || !cls) return <Page><ErrorState title="Could not load this class.">{error?.data?.message}</ErrorState></Page>;

  const students = [...cls.students].sort((a, b) => (a.rollNumber || '~').localeCompare(b.rollNumber || '~', undefined, { numeric: true }));

  return (
    <Page>
      <Link to="/teacher/create-class" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Classes
      </Link>

      <PageHeader
        title={cls.className}
        description="Create practicals for each subject, set up the AI checklist, and see who has joined."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to={`/teacher/submissions?classId=${cls._id}`}>Pending submissions</Link>
          </Button>
        }
      />

      <DetailList
        items={[
          { label: 'College', value: cls.college?.name },
          { label: 'Department', value: cls.department },
          { label: 'Semester', value: cls.semester },
          { label: 'Academic year', value: cls.academicYear },
          { label: 'Class code (share with students)', value: <span className="font-mono">{cls.classCode}</span> },
          { label: 'Students joined', value: cls.students.length },
        ]}
      />

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Subjects and practicals</h2>
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {cls.subjects.map((s) => (
            <li key={s._id}>
              <Link to={`/teacher/class/${cls._id}/subject/${s._id}`} className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/60">
                <div>
                  <p className="text-sm font-medium text-foreground">{s.name}</p>
                  {s.subjectCode && <p className="font-mono text-xs text-muted-foreground">{s.subjectCode}</p>}
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                  Practicals <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Students ({students.length})</h2>
        {students.length === 0 ? (
          <EmptyState title="Nobody has joined yet">Share the class code <span className="font-mono">{cls.classCode}</span> with your students.</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Roll no.</th>
                  <th className="px-5 py-2.5 font-medium">Name</th>
                  <th className="px-5 py-2.5 font-medium">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map((st) => (
                  <tr key={st._id}>
                    <td className="px-5 py-3 font-mono text-xs">{st.rollNumber || <span className="font-sans text-muted-foreground">Not added yet</span>}</td>
                    <td className="px-5 py-3 font-medium text-foreground">{st.name}</td>
                    <td className="px-5 py-3 text-muted-foreground">{st.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Page>
  );
};

export default ClassDetail;
