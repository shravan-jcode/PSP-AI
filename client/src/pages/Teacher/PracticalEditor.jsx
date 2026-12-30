// Create / edit a practical, upload its manual and build its checklist (with AI help).
import React, { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Loader2, Sparkles, Trash2, Upload } from 'lucide-react';
import {
  useConfirmCriteriaMutation,
  useCreatePracticalMutation,
  useDeletePracticalMutation,
  useGetAiStatusQuery,
  useGetPracticalQuery,
  useGetSubjectPracticalsQuery,
  useRemoveReferenceMutation,
  useSuggestChecklistMutation,
  useUpdatePracticalMutation,
  useUploadReferenceMutation,
} from '../../features/teacher/teacherApi';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import { LoadingState, ErrorState, Notice } from '../../components/common/Feedback';
import AiBadge from '../../components/ai/AiBadge';
import CriteriaEditor from '../../components/teacher/CriteriaEditor';
import { stripKeys, withKeys } from '../../lib/criteria';
import { FIELD, TEXTAREA } from '../../lib/styles';
import { toLocalInput } from '../../lib/format';

const Section = ({ title, hint, children }) => (
  <section className="rounded-lg border border-border bg-card">
    <div className="border-b border-border px-5 py-3">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
    <div className="p-5">{children}</div>
  </section>
);

// ---------------------------------------------------------------- details
const DetailsForm = ({ practical, classId, subjectId, defaultNumber, onNotice }) => {
  const navigate = useNavigate();
  const isNew = !practical;
  const [form, setForm] = useState({
    number: String(practical?.number ?? defaultNumber ?? 1),
    title: practical?.title ?? '',
    aim: practical?.aim ?? '',
    instructions: practical?.instructions ?? '',
    deadline: toLocalInput(practical?.deadline),
  });
  const [create, { isLoading: creating }] = useCreatePracticalMutation();
  const [update, { isLoading: updating }] = useUpdatePracticalMutation();
  const busy = creating || updating;

  const onChange = (e) => setForm({ ...form, [e.target.id]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    onNotice(null);
    if (!form.title.trim() || !form.aim.trim()) {
      return onNotice({ type: 'error', text: 'Title and aim are required.' });
    }
    const payload = {
      number: Number(form.number),
      title: form.title,
      aim: form.aim,
      instructions: form.instructions,
      deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
    };
    try {
      if (isNew) {
        const res = await create({ ...payload, classId, subjectId }).unwrap();
        navigate(`/teacher/practical/${res.practical._id}`, { replace: true });
      } else {
        await update({ id: practical._id, data: payload }).unwrap();
        onNotice({ type: 'success', text: 'Practical saved.' });
      }
    } catch (err) {
      onNotice({ type: 'error', text: err?.data?.message || 'Could not save the practical.' });
    }
  };

  return (
    <Section title="Practical details" hint="Students see the title, aim, instructions and deadline.">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <div>
            <Label htmlFor="number" className="mb-1.5 block">Number</Label>
            <input id="number" type="number" min="1" max="99" className={FIELD} value={form.number} onChange={onChange} disabled={busy} />
          </div>
          <div>
            <Label htmlFor="title" className="mb-1.5 block">Title</Label>
            <input id="title" className={FIELD} value={form.title} onChange={onChange} placeholder="Database and table creation" maxLength={150} disabled={busy} />
          </div>
        </div>
        <div>
          <Label htmlFor="aim" className="mb-1.5 block">Aim</Label>
          <textarea id="aim" className={TEXTAREA} rows={2} value={form.aim} onChange={onChange} placeholder="What should the student achieve?" maxLength={1500} disabled={busy} />
        </div>
        <div>
          <Label htmlFor="instructions" className="mb-1.5 block">Instructions <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <textarea id="instructions" className={TEXTAREA} rows={5} value={form.instructions} onChange={onChange} placeholder="Steps, tools to use, what the report must contain…" maxLength={6000} disabled={busy} />
        </div>
        <div className="max-w-xs">
          <Label htmlFor="deadline" className="mb-1.5 block">Deadline <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <input id="deadline" type="datetime-local" className={FIELD} value={form.deadline} onChange={onChange} disabled={busy} />
          <p className="mt-1 text-xs text-muted-foreground">Late work is still accepted and is simply marked “late”.</p>
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : isNew ? 'Create practical' : 'Save details'}
        </Button>
      </form>
    </Section>
  );
};

// ---------------------------------------------------------------- manual
const ManualSection = ({ practical, onNotice }) => {
  const inputRef = useRef(null);
  const [upload, { isLoading: uploading }] = useUploadReferenceMutation();
  const [remove, { isLoading: removing }] = useRemoveReferenceMutation();
  const references = practical.referenceFiles?.length
    ? practical.referenceFiles
    : practical.referenceFile?.url ? [practical.referenceFile] : [];

  const onPick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    if (files.some((file) => file.size > 10 * 1024 * 1024)) return onNotice({ type: 'error', text: 'Each reference file must be 10 MB or smaller.' });
    if (files.length + references.length > 5) return onNotice({ type: 'error', text: 'A practical can have up to five reference files.' });
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('referenceFile', file);
        await upload({ id: practical._id, formData }).unwrap();
      }
      onNotice({ type: 'success', text: `${files.length} reference file${files.length === 1 ? '' : 's'} uploaded.` });
    } catch (err) {
      onNotice({ type: 'error', text: err?.data?.message || 'Upload failed.' });
    }
  };

  const onRemove = async (publicId) => {
    try {
      await remove({ id: practical._id, publicId }).unwrap();
      onNotice({ type: 'success', text: 'Reference file removed.' });
    } catch (err) {
      onNotice({ type: 'error', text: err?.data?.message || 'Could not remove the manual.' });
    }
  };

  return (
    <Section title="Manuals / reference files" hint="Upload up to five files. Students can download them, and AI can read them for checklist suggestions.">
      {references.length > 0 && <ul className="mb-3 divide-y divide-border rounded-md border border-border">
        {references.map((file, index) => <li key={file.publicId || file.url} className="flex items-center justify-between gap-3 px-3 py-2">
          <a href={file.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-primary hover:underline">
            <FileText className="h-4 w-4 shrink-0" /> <span className="truncate">{file.originalName || `Reference file ${index + 1}`}</span>
          </a>
          <Button type="button" variant="ghost" size="sm" onClick={() => onRemove(file.publicId)} disabled={removing || !file.publicId} aria-label={`Remove ${file.originalName || 'reference file'}`}><Trash2 /></Button>
        </li>)}
      </ul>}
      <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading || references.length >= 5}>
        {uploading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : <><Upload /> Add reference files</>}
      </Button>
      <input ref={inputRef} type="file" multiple accept=".pdf,.doc,.docx" className="hidden" onChange={onPick} />
    </Section>
  );
};

// ---------------------------------------------------------------- checklist
const ChecklistSection = ({ practical, counts, ai, onNotice }) => {
  const [criteria, setCriteria] = useState(() => withKeys(practical.criteria));
  const [useManual, setUseManual] = useState(false);
  const [fromAi, setFromAi] = useState(false);
  const [suggest, { isLoading: generating }] = useSuggestChecklistMutation();
  const [confirm, { isLoading: saving }] = useConfirmCriteriaMutation();

  const generate = async () => {
    if (criteria.some((c) => c.title.trim()) && !window.confirm('Replace the criteria below with a new AI suggestion?')) return;
    onNotice(null);
    try {
      const res = await suggest({ id: practical._id, useManual }).unwrap();
      setCriteria(withKeys(res.criteria.map(({ _id, ...c }) => { void _id; return c; })));
      setFromAi(true);
      onNotice({ type: 'success', text: 'AI suggested a checklist. Review and edit it, then press “Confirm checklist”. Nothing is active until you confirm.' });
    } catch (err) {
      onNotice({ type: 'error', text: err?.data?.message || 'The AI could not create a checklist.' });
    }
  };

  const confirmChecklist = async () => {
    onNotice(null);
    const clean = criteria.filter((c) => c.title.trim());
    if (clean.length === 0) return onNotice({ type: 'error', text: 'Add at least one criterion first.' });
    try {
      await confirm({ id: practical._id, criteria: stripKeys(clean) }).unwrap();
      onNotice({ type: 'success', text: 'Checklist confirmed. It is now used for every student’s submission of this practical.' });
    } catch (err) {
      onNotice({ type: 'error', text: err?.data?.message || 'Could not save the checklist.' });
    }
  };

  const aiReady = ai?.configured;

  return (
    <Section
      title="Checklist (what the submission must show)"
      hint="The same confirmed checklist is used for every student. AI only suggests — you decide what goes in."
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-violet-200 bg-violet-50/60 px-4 py-3">
          <AiBadge>AI requirement builder</AiBadge>
          <Button type="button" size="sm" onClick={generate} disabled={!aiReady || generating}>
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Thinking…</> : <><Sparkles /> Suggest checklist with AI</>}
          </Button>
          <label className={`inline-flex items-center gap-2 text-sm ${practical.referenceFiles?.length || practical.referenceFile ? '' : 'text-muted-foreground'}`}>
            <input type="checkbox" checked={useManual} onChange={(e) => setUseManual(e.target.checked)} disabled={!practical.referenceFiles?.length && !practical.referenceFile} />
            Also read the uploaded manual
          </label>
          {ai && !aiReady && (
            <p className="w-full text-xs text-violet-900">
              AI is switched off. Add a free <code>GEMINI_API_KEY</code> to <code>server/.env</code> and restart the server (see README). You can still write the checklist by hand.
            </p>
          )}
        </div>

        {practical.criteriaConfirmed && (
          <p className="text-xs text-muted-foreground">
            Currently active: version {practical.criteriaVersion}.
            {counts?.submitted > 0 && ` ${counts.submitted} student(s) have already submitted — confirming creates version ${practical.criteriaVersion + 1}; earlier AI reviews keep the version they used.`}
          </p>
        )}
        {fromAi && <AiBadge>Suggested by AI — not active until you confirm</AiBadge>}

        <CriteriaEditor criteria={criteria} onChange={setCriteria} disabled={saving || generating} />

        <Button type="button" onClick={confirmChecklist} disabled={saving || generating || criteria.length === 0}>
          {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : 'Confirm checklist'}
        </Button>
      </div>
    </Section>
  );
};

// ---------------------------------------------------------------- page
const PracticalEditor = () => {
  const { practicalId, classId: newClassId, subjectId: newSubjectId } = useParams();
  const navigate = useNavigate();
  const isNew = !practicalId;
  const [notice, setNotice] = useState(null);

  const { data, isLoading, error } = useGetPracticalQuery(practicalId, { skip: isNew });
  const { data: siblings } = useGetSubjectPracticalsQuery({ classId: newClassId, subjectId: newSubjectId }, { skip: !isNew });
  const { data: ai } = useGetAiStatusQuery();
  const [deletePractical, { isLoading: deleting }] = useDeletePracticalMutation();

  if (!isNew && isLoading) return <Page narrow><LoadingState label="Loading practical…" /></Page>;
  if (!isNew && (error || !data)) return <Page narrow><ErrorState title="Could not load this practical.">{error?.data?.message}</ErrorState></Page>;
  if (isNew && !siblings) return <Page narrow><LoadingState /></Page>;

  const practical = data?.practical;
  const classId = isNew ? newClassId : practical.classId;
  const subjectId = isNew ? newSubjectId : practical.subjectId;
  const nextNumber = isNew ? Math.max(0, ...siblings.practicals.map((p) => p.number)) + 1 : undefined;

  const onDelete = async () => {
    if (!window.confirm('Delete this practical? This cannot be undone.')) return;
    try {
      await deletePractical(practical._id).unwrap();
      navigate(`/teacher/class/${classId}/subject/${subjectId}`, { replace: true });
    } catch (err) {
      setNotice({ type: 'error', text: err?.data?.message || 'Could not delete.' });
    }
  };

  return (
    <Page narrow>
      <Link to={`/teacher/class/${classId}/subject/${subjectId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {data?.subject?.name || siblings?.subject?.name || 'Practicals'}
      </Link>

      <PageHeader
        title={isNew ? 'New practical' : `Practical ${practical.number} — ${practical.title}`}
        description={isNew ? 'Describe the practical. After saving you can add a manual and build the checklist.' : data.class.className + ' · ' + data.subject.name}
        actions={!isNew && (
          <Button type="button" variant="outline" size="sm" onClick={onDelete} disabled={deleting}><Trash2 /> Delete</Button>
        )}
      />

      {notice && <Notice type={notice.type}>{notice.text}</Notice>}

      <DetailsForm
        key={practical ? `${practical._id}-${practical.createdAt}` : 'new'}
        practical={practical}
        classId={classId}
        subjectId={subjectId}
        defaultNumber={nextNumber}
        onNotice={setNotice}
      />

      {!isNew && (
        <>
          <ManualSection practical={practical} onNotice={setNotice} />
          <ChecklistSection
            key={`${practical._id}-v${practical.criteriaVersion}`}
            practical={practical}
            counts={data.counts}
            ai={ai}
            onNotice={setNotice}
          />
        </>
      )}
    </Page>
  );
};

export default PracticalEditor;
