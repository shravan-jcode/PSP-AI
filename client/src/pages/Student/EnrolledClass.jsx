import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useGetMySubjectsQuery } from "../../features/student/studentApi";
import { Button } from "../../components/ui/button";
import Page from "../../components/common/Page";
import PageHeader from "../../components/common/PageHeader";
import { classMeta } from "../../lib/format";
import { LoadingState, ErrorState, EmptyState } from "../../components/common/Feedback";

const EnrolledClass = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useGetMySubjectsQuery();

  if (isLoading)
    return (
      <Page>
        <LoadingState label="Loading your subjects…" />
      </Page>
    );

  if (error)
    return (
      <Page>
        <ErrorState title="Could not load your classes.">Check your connection and try again.</ErrorState>
      </Page>
    );

  const classes = data?.data || [];

  return (
    <Page>
      <PageHeader
        title="My subjects"
        description="Open a subject to see the practicals your teacher created."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/student/join-class">Join a class</Link>
          </Button>
        }
      />

      {classes.length === 0 ? (
        <EmptyState
          title="You have not joined any classes"
          action={
            <Button asChild>
              <Link to="/student/join-class">Join with a class code</Link>
            </Button>
          }
        >
          Ask your teacher for a class code to see your subjects here.
        </EmptyState>
      ) : (
        classes.map((cls) => (
          <section key={cls.classId} className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-5 py-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">{cls.className}</h2>
                {classMeta(cls) && <p className="text-xs text-muted-foreground">{classMeta(cls)}</p>}
              </div>
              <p className="text-xs text-muted-foreground">
                Class code{" "}
                <span className="ml-1 rounded border border-border bg-white px-1.5 py-0.5 font-mono text-foreground">
                  {cls.classCode}
                </span>
              </p>
            </div>

            <ul className="divide-y divide-border">
              {cls.subjects.map((sub) => (
                <li key={sub.subjectId} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <span className="text-sm font-medium text-foreground">
                    {sub.name}
                    {sub.subjectCode && <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{sub.subjectCode}</span>}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/student/submit/${cls.classId}/${sub.subjectId}`)}
                  >
                    View practicals
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </Page>
  );
};

export default EnrolledClass;
