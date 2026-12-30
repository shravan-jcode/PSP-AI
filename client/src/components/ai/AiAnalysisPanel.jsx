import { AlertTriangle, CheckCircle2, CircleHelp, CircleSlash, Hand, MinusCircle } from "lucide-react";
import AiBadge from "./AiBadge";
import { formatDateTime } from "../../lib/format";

const FINDINGS = {
  appears_satisfied: { label: "Appears satisfied", cls: "border-emerald-200 bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
  partially_satisfied: { label: "Partly satisfied", cls: "border-amber-200 bg-amber-50 text-amber-800", Icon: MinusCircle },
  not_found: { label: "Not found", cls: "border-red-200 bg-red-50 text-red-800", Icon: CircleSlash },
  unclear: { label: "Unclear", cls: "border-slate-300 bg-slate-100 text-slate-700", Icon: CircleHelp },
  manual_check: { label: "Check manually", cls: "border-border bg-muted text-muted-foreground", Icon: Hand },
};

const FindingBadge = ({ finding }) => {
  const { label, cls, Icon } = FINDINGS[finding] || FINDINGS.unclear;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${cls}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
};

// Criterion-by-criterion report from the AI evidence reviewer. It only shows what
// the AI saw: the teacher still decides whether to approve or ask for corrections.
const AiAnalysisPanel = ({ analysis }) => {
  if (!analysis) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <AiBadge>AI evidence review</AiBadge>
        <span className="text-xs text-muted-foreground">
          {formatDateTime(analysis.analyzedAt)} · {analysis.model} · checklist v{analysis.criteriaVersion}
          {analysis.inputType === "docx" && " · text of Word file only"}
        </span>
      </div>

      {analysis.requiresTeacherAttention && (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900" role="status">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>Some items need your attention. Please check the highlighted criteria against the file yourself.</p>
        </div>
      )}

      <p className="text-sm text-foreground">{analysis.overallSummary}</p>

      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-white">
        {analysis.results.map((r) => (
          <li key={r.criterionIndex} className="space-y-1.5 px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="min-w-0 text-sm font-medium text-foreground">
                {r.criterion}
                <span className="ml-2 text-xs font-normal text-muted-foreground">{r.required ? "Required" : "Optional"}</span>
              </p>
              <FindingBadge finding={r.finding} />
            </div>
            <p className="text-sm text-muted-foreground">{r.explanation}</p>
            {r.evidence?.length > 0 && (
              <ul className="space-y-0.5 text-xs text-muted-foreground">
                {r.evidence.map((e, i) => (
                  <li key={i}>
                    {e.page ? <span className="font-medium text-foreground">Page {e.page}: </span> : null}
                    {e.description}
                  </li>
                ))}
              </ul>
            )}
            {r.confidence && (
              <p className="text-xs text-muted-foreground">Confidence: {r.confidence}</p>
            )}
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted-foreground">
        AI can make mistakes. Page numbers are the model’s best guess, and “confidence” shows how sure it is, not a probability. Always check the file yourself.
      </p>
    </div>
  );
};

export default AiAnalysisPanel;
