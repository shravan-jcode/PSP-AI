import React, { useState } from "react";
import { useGetApprovedSubmissionsQuery } from "../../features/teacher/teacherApi";
import { useNavigate } from "react-router-dom";
import { Search, ChevronDown } from "lucide-react";
import { Button } from "../../components/ui/button";
import Page from "../../components/common/Page";
import PageHeader from "../../components/common/PageHeader";
import { LoadingState, ErrorState, EmptyState } from "../../components/common/Feedback";

const FIELD = "h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30";

const AllPracticals = () => {
  const { data, isLoading, error } = useGetApprovedSubmissionsQuery();
  const navigate = useNavigate();

  const [searchName, setSearchName] = useState("");
  const [filterSubject, setFilterSubject] = useState("");
  const [filterClass, setFilterClass] = useState("");

  if (isLoading)
    return (
      <Page>
        <LoadingState label="Loading approved practicals…" />
      </Page>
    );

  if (error)
    return (
      <Page>
        <ErrorState title="Failed to load approved practicals." />
      </Page>
    );

  let approved = data?.data || [];

  const subjects = [...new Set(approved.map((p) => p.subject))];
  const classes = [...new Set(approved.map((p) => p.className))];

  // --- FILTERING LOGIC ---
  approved = approved.filter((p) => {
    return (
      p.studentName.toLowerCase().includes(searchName.toLowerCase()) &&
      (filterSubject ? p.subject === filterSubject : true) &&
      (filterClass ? p.className === filterClass : true)
    );
  });
  // -----------------------

  return (
    <Page>
      <PageHeader
        title="Approved practicals"
        description={`${approved.length} ${approved.length === 1 ? "practical" : "practicals"} shown.`}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by student name"
            aria-label="Search by student name"
            className={`${FIELD} pl-9`}
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
          />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by subject"
            className={`${FIELD} appearance-none pr-9`}
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
          >
            <option value="">All subjects</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>{subj}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by class"
            className={`${FIELD} appearance-none pr-9`}
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
          >
            <option value="">All classes</option>
            {classes.map((cls) => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </div>
      </div>

      {approved.length === 0 ? (
        <EmptyState title="No approved practicals match">Try a different name or clear the filters.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-2.5 font-medium">Student</th>
                <th className="px-5 py-2.5 font-medium">Subject</th>
                <th className="px-5 py-2.5 font-medium">Practical</th>
                <th className="px-5 py-2.5 text-right font-medium"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {approved.map((p) => (
                <tr key={p.practicalId}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-foreground">{p.studentName}</p>
                    <p className="text-xs text-muted-foreground">Roll {p.studentRollNumber}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-foreground">{p.subject}</p>
                    <p className="text-xs text-muted-foreground">{p.className}</p>
                  </td>
                  <td className="px-5 py-3 text-foreground">{p.practicalNumber}{p.practicalTitle ? ` — ${p.practicalTitle}` : ''}</td>
                  <td className="px-5 py-3 text-right">
                    <Button variant="outline" size="sm" onClick={() => navigate(`/teacher/approved/${p.practicalId}`)}>
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
};

export default AllPracticals;
