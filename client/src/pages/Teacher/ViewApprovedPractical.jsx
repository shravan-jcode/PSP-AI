import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useGetSubmissionByIdQuery } from '../../features/teacher/teacherApi';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import DocumentPreview, { DetailList } from '../../components/common/DocumentPreview';
import { LoadingState, EmptyState } from '../../components/common/Feedback';

const ViewApprovedPractical = () => {
  const { practicalId } = useParams();
  const navigate = useNavigate();

  const { data, isLoading } = useGetSubmissionByIdQuery(practicalId);

  if (isLoading) {
    return (
      <Page>
        <LoadingState />
      </Page>
    );
  }

  if (!data) {
    return (
      <Page>
        <EmptyState title="Submission not found">It may have been removed, or it is assigned to another teacher.</EmptyState>
      </Page>
    );
  }

  return (
    <Page>
      <button
        onClick={() => navigate('/teacher/all-practicals')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Approved practicals
      </button>

      <PageHeader title="Approved practical" actions={<StatusBadge status="Approved" />} />

      <DetailList
        items={[
          { label: 'Student', value: data.studentName },
          { label: 'Roll number', value: data.studentRollNumber },
          { label: 'Class', value: data.className },
          { label: 'Subject', value: data.subject },
          { label: 'Practical', value: `${data.practicalNumber}${data.practicalTitle ? ' — ' + data.practicalTitle : ''}` },
        ]}
      />

      {data.teacherComment && (
        <div className="rounded-md border-l-2 border-emerald-400 bg-emerald-50 px-3 py-2">
          <p className="text-xs font-medium text-emerald-800">Your comment</p>
          <p className="mt-0.5 text-sm text-emerald-900">{data.teacherComment}</p>
        </div>
      )}

      <DocumentPreview url={data.fileUrl} />
    </Page>
  );
};

export default ViewApprovedPractical;
