// src/pages/Student/PracticalSubmit.jsx
// Lists the practicals the TEACHER created for this subject. The student only
// chooses one and uploads a file - nothing about the subject or practical is typed.
import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useGetSubjectPracticalsQuery, useUploadPracticalMutation } from '../../features/student/studentApi';
import { ArrowLeft, Download, FileText, Loader2, Upload } from 'lucide-react';
import { Button } from '../../components/ui/button';
import Page from '../../components/common/Page';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { LoadingState, ErrorState, EmptyState, Notice } from '../../components/common/Feedback';
import { FIELD } from '../../lib/styles';
import { classMeta, formatDateTime } from '../../lib/format';

const MAX_MB = 10;
const EXTENSIONS = ['.pdf'];

const PracticalCard = ({ practical, classId, open, onToggle }) => {
  const [uploadPractical, { isLoading: uploading }] = useUploadPracticalMutation();
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [message, setMessage] = useState(null);

  const sub = practical.mySubmission;
  const status = sub?.status;
  const canUpload = !sub || status === 'Rejected';

  const handleFile = (e) => {
    const chosen = e.target.files[0] || null;
    setMessage(null);
    if (chosen) {
      const ext = chosen.name.slice(chosen.name.lastIndexOf('.')).toLowerCase();
      if (!EXTENSIONS.includes(ext)) {
        setMessage({ type: 'error', text: 'Please choose a PDF file.' });
        setFile(null);
        setFileKey((k) => k + 1);
        return;
      }
      if (chosen.size > MAX_MB * 1024 * 1024) {
        setMessage({ type: 'error', text: `That file is larger than ${MAX_MB} MB.` });
        setFile(null);
        setFileKey((k) => k + 1);
        return;
      }
    }
    setFile(chosen);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return setMessage({ type: 'error', text: 'Choose a file first.' });

    const formData = new FormData();
    formData.append('taskId', practical._id);
    formData.append('practicalFile', file); // must match multer .single('practicalFile')

    try {
      const res = await uploadPractical({ classId, formData }).unwrap();
      setMessage({ type: 'success', text: res.message || 'Practical submitted successfully!' });
      setFile(null);
      setFileKey((k) => k + 1);
    } catch (err) {
      setMessage({ type: 'error', text: err?.data?.message || 'Submission failed. Please try again.' });
    }
  };

  return (
    <li className="space-y-4 px-5 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Practical {practical.number} — {practical.title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {practical.deadline ? `Deadline: ${formatDateTime(practical.deadline)}` : 'No deadline'}
            {practical.isOverdue && <span className="ml-2 font-medium text-red-700">Overdue — you can still submit</span>}
          </p>
        </div>
        {status ? <StatusBadge status={status} /> : <span className="rounded border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Not submitted</span>}
      </div>

      <div className="space-y-3 text-sm">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Aim</p>
          <p className="mt-0.5 whitespace-pre-line text-foreground">{practical.aim}</p>
        </div>
        {practical.instructions && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">Instructions</p>
            <p className="mt-0.5 whitespace-pre-line text-foreground">{practical.instructions}</p>
          </div>
        )}
        {practical.criteria.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">Your teacher will look for</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-foreground">
              {practical.criteria.map((c, i) => (
                <li key={i}>
                  {c.title}
                  {!c.required && <span className="ml-1 text-xs text-muted-foreground">(optional)</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {(practical.referenceFiles || (practical.referenceFile ? [practical.referenceFile] : [])).map((file, index) => (
          <a key={file.url} href={file.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
            <Download className="h-4 w-4" /> Download {file.originalName || `reference file ${index + 1}`}
          </a>
        ))}
      </div>

      {status === 'Rejected' && sub.rejectionReason && (
        <div className="rounded-md border-l-2 border-red-400 bg-red-50 px-3 py-2">
          <p className="text-xs font-medium text-red-800">Teacher’s feedback — please fix and resubmit</p>
          <p className="mt-0.5 whitespace-pre-line text-sm text-red-900">{sub.rejectionReason}</p>
        </div>
      )}
      {status === 'Approved' && sub.teacherComment && (
        <div className="rounded-md border-l-2 border-emerald-400 bg-emerald-50 px-3 py-2">
          <p className="text-xs font-medium text-emerald-800">Teacher’s comment</p>
          <p className="mt-0.5 whitespace-pre-line text-sm text-emerald-900">{sub.teacherComment}</p>
        </div>
      )}
      {sub && (
        <p className="text-xs text-muted-foreground">
          Submitted {formatDateTime(sub.submittedOn)}{sub.submissionCount > 1 ? ` · upload ${sub.submissionCount}` : ''} ·{' '}
          <Link to={`/student/view/${sub.practicalId}`} className="font-medium text-primary hover:underline">View my file</Link>
        </p>
      )}

      {canUpload && !open && (
        <Button size="sm" onClick={onToggle}>
          <Upload /> {status === 'Rejected' ? 'Resubmit' : 'Submit this practical'}
        </Button>
      )}

      {canUpload && open && (
        <form onSubmit={submit} className="space-y-3 rounded-md border border-border bg-muted/40 p-4">
          <div>
            <label htmlFor={`file-${practical._id}`} className="mb-1.5 block text-sm font-medium text-foreground">
              File (PDF, up to {MAX_MB} MB)
            </label>
            <input
              key={fileKey}
              id={`file-${practical._id}`}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFile}
              className={`${FIELD} cursor-pointer p-1.5 file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-accent`}
              disabled={uploading}
            />
            {file && (
              <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{file.name}</span>
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={uploading || !file}>
              {uploading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : status === 'Rejected' ? 'Resubmit practical' : 'Submit practical'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onToggle} disabled={uploading}>Cancel</Button>
          </div>
        </form>
      )}

      {message && <Notice type={message.type}>{message.text}</Notice>}
    </li>
  );
};

const PracticalSubmit = () => {
  const { classId, subjectId } = useParams();
  const [searchParams] = useSearchParams();
  const { data, isLoading, error } = useGetSubjectPracticalsQuery({ classId, subjectId });

  // A resubmit link (from the status page) opens that practical's upload box
  const [openId, setOpenId] = useState(searchParams.get('task') || null);

  if (isLoading) return <Page narrow><LoadingState label="Loading practicals…" /></Page>;

  if (error || !data) {
    return (
      <Page narrow>
        <ErrorState title="Practicals unavailable">
          Could not load this subject. Go back to{' '}
          <Link to="/student/my-classes" className="font-medium underline">My subjects</Link>.
        </ErrorState>
      </Page>
    );
  }

  return (
    <Page narrow>
      <Link to="/student/my-classes" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> My subjects
      </Link>

      <PageHeader
        title={data.subject.name}
        description={[data.subject.subjectCode, data.class.className, classMeta(data.class)].filter(Boolean).join(' · ')}
      />


      {data.practicals.length === 0 ? (
        <EmptyState title="No practicals yet">Your teacher has not added any practicals for this subject. Check back later.</EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {data.practicals.map((p) => (
            <PracticalCard
              key={p._id}
              practical={p}
              classId={classId}
              open={openId === p._id}
              onToggle={() => setOpenId((id) => (id === p._id ? null : p._id))}
            />
          ))}
        </ul>
      )}

      <p className="text-sm">
        <Link to="/student/check-status" className="text-muted-foreground hover:text-foreground hover:underline">Go to submission status</Link>
      </p>
    </Page>
  );
};

export default PracticalSubmit;
