import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useGetPracticalsQuery } from "../../features/student/studentApi";
import { Button } from "../../components/ui/button";
import Page from "../../components/common/Page";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import DocumentPreview, { DetailList } from "../../components/common/DocumentPreview";
import { LoadingState, EmptyState } from "../../components/common/Feedback";

const ViewPractical = () => {
  const { id } = useParams(); // the practicalId
  const navigate = useNavigate();

  // Fetch all practicals of student
  const { data, isLoading } = useGetPracticalsQuery();

  if (isLoading)
    return (
      <Page>
        <LoadingState />
      </Page>
    );

  const all = data?.data || [];
  const practical = all.find((p) => p.practicalId === id);

  if (!practical)
    return (
      <Page>
        <EmptyState
          title="Practical not found"
          action={<Button variant="outline" onClick={() => navigate("/student/check-status")}>Back to submissions</Button>}
        />
      </Page>
    );

  return (
    <Page>
      <button
        onClick={() => navigate("/student/check-status")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Submission status
      </button>

      <PageHeader title={`${practical.subject} — Practical ${practical.practicalNumber}${practical.practicalTitle ? ` — ${practical.practicalTitle}` : ""}`} actions={<StatusBadge status={practical.status} />} />

      <DetailList
        items={[
          { label: "Subject", value: practical.subject },
          { label: "Class", value: `${practical.class} (${practical.classCode})` },
          { label: "Practical", value: practical.practicalNumber },
          { label: "Status", value: practical.status },
        ]}
      />

      {practical.status === "Rejected" && practical.rejectionReason && (
        <div className="rounded-md border-l-2 border-red-400 bg-red-50 px-3 py-2">
          <p className="text-xs font-medium text-red-800">Teacher's feedback</p>
          <p className="mt-0.5 whitespace-pre-line text-sm text-red-900">{practical.rejectionReason}</p>
        </div>
      )}
      {practical.status === "Approved" && practical.teacherComment && (
        <div className="rounded-md border-l-2 border-emerald-400 bg-emerald-50 px-3 py-2">
          <p className="text-xs font-medium text-emerald-800">Teacher's comment</p>
          <p className="mt-0.5 whitespace-pre-line text-sm text-emerald-900">{practical.teacherComment}</p>
        </div>
      )}

      <DocumentPreview url={practical.fileUrl} />
    </Page>
  );
};

export default ViewPractical;
