import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_URL } from '../lib/config';
import Page from '../components/common/Page';
import PageHeader from '../components/common/PageHeader';
import { ErrorState, LoadingState } from '../components/common/Feedback';

const VerifyReport = () => {
  const { reportId } = useParams();
  const [state, setState] = useState({ loading: true, report: null, error: '' });
  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/verify/${encodeURIComponent(reportId)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || 'Report verification failed.');
        return body;
      })
      .then((report) => { if (active) setState({ loading: false, report, error: '' }); })
      .catch((error) => { if (active) setState({ loading: false, report: null, error: error.message }); });
    return () => { active = false; };
  }, [reportId]);

  if (state.loading) return <Page><LoadingState label="Verifying report…" /></Page>;
  if (state.error || !state.report) return <Page><ErrorState title="Report could not be verified">{state.error}</ErrorState></Page>;

  return <Page narrow>
    <PageHeader title={state.report.verified ? 'Verified completion report' : 'Report revoked'} description={`Report ID: ${state.report.reportId}`} />
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="font-semibold">{state.report.studentName}</p>
      <p className="mt-1 text-sm text-muted-foreground">{state.report.subjectName} · {state.report.className} · {state.report.collegeName}</p>
      <p className="mt-3 text-sm">Issued {new Date(state.report.issuedAt).toLocaleDateString()}</p>
      <p className="mt-4 text-xs text-muted-foreground">This verifies that the portal recorded all listed practicals as approved when the report was issued. It does not replace required institutional signatures or stamps.</p>
      <ol className="mt-4 list-inside list-decimal text-sm">{state.report.practicals.map((item) => <li key={`${item.number}-${item.title}`}>Practical {item.number} — {item.title}</li>)}</ol>
    </div>
    <Link to="/" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">Return to PracticalHub AI</Link>
  </Page>;
};

export default VerifyReport;
