// pages/Student/CheckStatus.jsx

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGetPracticalsQuery } from "../../features/student/studentApi";
import { Upload } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Button } from "../../components/ui/button";
import Page from "../../components/common/Page";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import { LoadingState, ErrorState, EmptyState } from "../../components/common/Feedback";

const CheckStatus = () => {
  const navigate = useNavigate();
  const [selectedSubject, setSelectedSubject] = useState("All");
  const { data, isLoading, error } = useGetPracticalsQuery();

  if (isLoading)
    return (
      <Page>
        <LoadingState label="Loading submission status…" />
      </Page>
    );

  if (error)
    return (
      <Page>
        <ErrorState title="Could not load your submissions.">Check your connection and try again.</ErrorState>
      </Page>
    );

  const allPracticals = data?.data || [];
  const uniqueSubjects = ["All", ...new Set(allPracticals.map((p) => p.subject))];

  const filteredPracticals = allPracticals.filter((p) =>
    selectedSubject === "All" ? true : p.subject === selectedSubject
  );

  const handleResubmit = (p) => {
    if (!p.classId || !p.subjectId) return;
    navigate(`/student/submit/${p.classId}/${p.subjectId}${p.taskId ? `?task=${p.taskId}` : ''}`);
  };

  return (
    <Page>
      <PageHeader
        title="Submission status"
        description="Every practical you have uploaded, with its current review status."
        actions={
          <Select value={selectedSubject} onValueChange={setSelectedSubject}>
            <SelectTrigger className="w-52 bg-white" aria-label="Filter by subject">
              <SelectValue placeholder="Subject" />
            </SelectTrigger>
            <SelectContent>
              {uniqueSubjects.map((sub) => (
                <SelectItem key={sub} value={sub}>
                  {sub === "All" ? "All subjects" : sub}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {filteredPracticals.length === 0 ? (
        <EmptyState title={selectedSubject === "All" ? "No practicals submitted yet" : `No practicals for ${selectedSubject}`}>
          {selectedSubject === "All"
            ? "Once you submit a practical, it will appear here with its status."
            : "Choose another subject or clear the filter."}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {filteredPracticals.map((p) => (
            <li key={p.practicalId} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {p.subject} — Practical {p.practicalNumber}{p.practicalTitle ? ` — ${p.practicalTitle}` : ""}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {p.class} ({p.classCode}) · Teacher: {p.teacherAssigned} · Submitted{" "}
                    {new Date(p.submittedOn).toLocaleDateString()}
                    {p.submissionCount > 1 && ` · Upload ${p.submissionCount}`}
                    {p.isLate && " · Submitted late"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={p.status} />
                </div>
              </div>

              {p.status === "Rejected" && p.rejectionReason && (
                <div className="mt-3 rounded-md border-l-2 border-red-400 bg-red-50 px-3 py-2">
                  <p className="text-xs font-medium text-red-800">Teacher's reason</p>
                  <p className="mt-0.5 whitespace-pre-line text-sm text-red-900">{p.rejectionReason}</p>
                </div>
              )}

              {p.status === "Approved" && p.teacherComment && (
                <div className="mt-3 rounded-md border-l-2 border-emerald-400 bg-emerald-50 px-3 py-2">
                  <p className="text-xs font-medium text-emerald-800">Teacher's comment</p>
                  <p className="mt-0.5 whitespace-pre-line text-sm text-emerald-900">{p.teacherComment}</p>
                </div>
              )}

              {p.versions?.length > 0 && (
                <details className="mt-3 rounded-md border border-border px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-medium text-foreground">
                    Previous uploads ({p.versions.length})
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {p.versions.map((version) => (
                      <li key={version.version} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                        <span>Version {version.version} · {new Date(version.submittedOn).toLocaleString()} · {version.status}</span>
                        <a className="font-medium text-primary hover:underline" href={version.fileUrl} target="_blank" rel="noreferrer">Open PDF</a>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate(`/student/view/${p.practicalId}`)}>
                  View file
                </Button>
                {p.status === "Rejected" && p.classId && p.subjectId && (
                  <Button size="sm" onClick={() => handleResubmit(p)}>
                    <Upload /> Resubmit
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
};

export default CheckStatus;
