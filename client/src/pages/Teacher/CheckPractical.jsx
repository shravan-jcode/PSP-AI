// src/pages/Teacher/CheckPractical.jsx
// Teacher review page. AI (Gemini) can check the evidence and draft feedback, but
// only the teacher decides: AI output never changes the status by itself.
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  useCheckPracticalMutation,
  useDraftFeedbackMutation,
  useGetAiStatusQuery,
  useGetSubmissionByIdQuery,
  useRunAiAnalysisMutation,
} from '../../features/teacher/teacherApi';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/button';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import DocumentPreview, { DetailList } from '../../components/common/DocumentPreview';
import { LoadingState, EmptyState, Notice } from '../../components/common/Feedback';
import AiBadge from '../../components/ai/AiBadge';
import AiAnalysisPanel from '../../components/ai/AiAnalysisPanel';
import { TEXTAREA } from '../../lib/styles';
import { formatDateTime, practicalLabel } from '../../lib/format';

const Panel = ({ title, aside, children }) => (
  <section className="rounded-lg border border-border bg-card">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {aside}
    </div>
    <div className="space-y-4 p-5">{children}</div>
  </section>
);

const CheckPractical = () => {
  const { practicalId } = useParams();
  const navigate = useNavigate();

  const { data, isLoading: isFetching } = useGetSubmissionByIdQuery(practicalId);
  const { data: ai } = useGetAiStatusQuery();
  const [checkPractical, { isLoading }] = useCheckPracticalMutation();
  const [runAnalysis, { isLoading: analysing }] = useRunAiAnalysisMutation();
  const [draftFeedback, { isLoading: drafting }] = useDraftFeedbackMutation();

  const [status, setStatus] = useState('Approved');
  const [feedback, setFeedback] = useState('');
  const [aiNote, setAiNote] = useState('');
  const [draftedByAi, setDraftedByAi] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }

  const handleAnalysis = async () => {
    setMessage(null);
    try {
      await runAnalysis(practicalId).unwrap();
    } catch (err) {
      setMessage({ type: 'error', text: err?.data?.message || 'The AI review failed. You can still review manually.' });
    }
  };

  const handleDraft = async () => {
    setMessage(null);
    try {
      const res = await draftFeedback({
        id: practicalId,
        teacherNote: aiNote,
        decision: status === 'Approved' ? 'approve' : 'revision',
      }).unwrap();
      setFeedback(res.draft);
      setDraftedByAi(true);
    } catch (err) {
      setMessage({ type: 'error', text: err?.data?.message || 'The AI could not draft feedback.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (status === 'Rejected' && !feedback.trim()) {
      setMessage({ type: 'error', text: 'Please explain what the student must fix (this is shown to the student).' });
      return;
    }

    try {
      await checkPractical({
        practicalId,
        data:
          status === 'Rejected'
            ? { status, rejectionReason: feedback.trim() }
            : { status, teacherComment: feedback.trim() || undefined },
      }).unwrap();

      setMessage({ type: 'success', text: 'Decision saved. Returning to the pending list…' });
      setTimeout(() => navigate('/teacher/submissions'), 1000);
    } catch (err) {
      setMessage({ type: 'error', text: err?.data?.message || 'Could not save the decision. Please try again.' });
    }
  };

  if (isFetching) {
    return <Page><LoadingState label="Loading submission…" /></Page>;
  }

  if (!data) {
    return (
      <Page>
        <EmptyState title="Submission not found">It may have been removed, or it is assigned to another teacher.</EmptyState>
      </Page>
    );
  }

  const saved = message?.type === 'success';
  const task = data.task;

  // Why the AI review button might be unavailable
  let aiBlock = '';
  if (ai && !ai.configured) aiBlock = 'AI is switched off. Add a free GEMINI_API_KEY to server/.env (see README).';
  else if (!task) aiBlock = 'This is an older submission that is not linked to a practical, so there is no checklist for the AI to use.';
  else if (!task.criteriaConfirmed) aiBlock = 'Confirm a checklist for this practical first (Classes → Manage → subject → practical).';
  else if (!data.aiSupported) aiBlock = 'AI can read PDF and DOCX files only. Please review this file manually.';

  const option = (value) =>
    `flex flex-1 cursor-pointer items-center gap-2.5 rounded-md border px-4 py-3 text-sm font-medium transition-colors ${
      status === value
        ? value === 'Approved'
          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
          : 'border-red-300 bg-red-50 text-red-900'
        : 'border-input bg-white text-foreground hover:bg-muted/60'
    }`;

  return (
    <Page>
      <button
        onClick={() => navigate('/teacher/submissions')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Pending review
      </button>

      <PageHeader title="Review practical" description="Open the file, optionally ask the AI to check the evidence, then approve it or send it back with feedback." />

      <DetailList
        items={[
          { label: 'Student', value: `${data.studentName} (${data.studentRollNumber || 'no roll number'})` },
          { label: 'Class', value: data.className },
          { label: 'Subject', value: data.subject },
          { label: 'Practical', value: practicalLabel(data.practicalNumber, data.practicalTitle) },
          { label: 'Submitted', value: `${formatDateTime(data.submittedOn)}${data.isLate ? ' (late)' : ''}` },
          { label: 'Upload number', value: data.submissionCount },
          ...(task ? [{ label: 'Aim', value: task.aim }] : []),
        ]}
      />

      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(320px,2fr)] lg:gap-6">
        <div className="min-w-0">
          <DocumentPreview url={data?.fileUrl} />
        </div>

        <div className="min-w-0 space-y-5">
      <Panel title="AI evidence review" aside={<AiBadge>Advisory only</AiBadge>}>
        {data.aiAnalysis ? (
          <div className="max-h-[min(60vh,42rem)] overflow-y-auto pr-1">
            <AiAnalysisPanel analysis={data.aiAnalysis} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            The AI can compare this file with the confirmed checklist and point out what it can and cannot find. It never approves or rejects anything.
          </p>
        )}

        {aiBlock ? (
          <p className="text-sm text-muted-foreground">{aiBlock}</p>
        ) : (
          <Button type="button" variant="outline" onClick={handleAnalysis} disabled={analysing}>
            {analysing ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Reading the file… (about 20–60 seconds)</>
            ) : (
              <><Sparkles /> {data.aiAnalysis ? 'Run AI review again' : 'Run AI review'}</>
            )}
          </Button>
        )}
      </Panel>

      <form onSubmit={handleSubmit}>
        <Panel title="Your decision">
          <fieldset>
            <legend className="sr-only">Decision</legend>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className={option('Approved')}>
                <input type="radio" name="decision" className="accent-emerald-700" checked={status === 'Approved'} onChange={() => setStatus('Approved')} />
                Approve
              </label>
              <label className={option('Rejected')}>
                <input type="radio" name="decision" className="accent-red-700" checked={status === 'Rejected'} onChange={() => setStatus('Rejected')} />
                Reject / ask for corrections
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor="feedback" className="mb-1.5 block text-sm font-medium text-foreground">
              {status === 'Rejected' ? 'Feedback for the student (required)' : 'Comment for the student (optional)'}
            </label>
            <textarea
              id="feedback"
              rows={6}
              className={TEXTAREA}
              placeholder={status === 'Rejected' ? 'Tell the student what to fix before resubmitting.' : 'Well done…'}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
            {draftedByAi && (
              <p className="mt-1.5"><AiBadge>Drafted by AI — read and edit before saving</AiBadge></p>
            )}
          </div>

          <div className="space-y-2 rounded-md border border-violet-200 bg-violet-50/60 px-4 py-3">
            <div className="flex items-center gap-2"><AiBadge>AI feedback assistant</AiBadge></div>
            <input
              className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
              placeholder="Optional: tell the AI what you noticed, e.g. “output screenshot is blurry”"
              value={aiNote}
              onChange={(e) => setAiNote(e.target.value)}
              maxLength={1000}
              aria-label="Note for the AI"
            />
            <Button type="button" variant="outline" size="sm" onClick={handleDraft} disabled={drafting || (ai && !ai.configured)}>
              {drafting ? <><Loader2 className="h-4 w-4 animate-spin" /> Drafting…</> : <><Sparkles /> Draft feedback with AI</>}
            </Button>
            <p className="text-xs text-muted-foreground">The draft is only placed in the box above. Nothing is sent to the student until you press “Save decision”.</p>
          </div>

          {message && <Notice type={saved ? 'success' : 'error'}>{message.text}</Notice>}

          <Button disabled={isLoading} className="w-full">
            {isLoading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Saving…</>) : 'Save decision'}
          </Button>
        </Panel>
      </form>
        </div>
      </div>
    </Page>
  );
};

export default CheckPractical;
