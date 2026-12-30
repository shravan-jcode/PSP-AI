import { Plus, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { FIELD, TEXTAREA } from "../../lib/styles";
import { EVIDENCE_TYPES, blankCriterion } from "../../lib/criteria";

const CriteriaEditor = ({ criteria, onChange, disabled }) => {
  const update = (key, patch) => onChange(criteria.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  const remove = (key) => onChange(criteria.filter((c) => c.key !== key));

  const toggleEvidence = (c, value) => {
    const has = c.evidenceTypes.includes(value);
    const next = has ? c.evidenceTypes.filter((v) => v !== value) : [...c.evidenceTypes, value];
    update(c.key, { evidenceTypes: next.length ? next : ["text"] });
  };

  return (
    <div className="space-y-3">
      {criteria.length === 0 && (
        <p className="rounded-md border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground">
          No criteria yet. Generate a suggestion with AI, or add your own.
        </p>
      )}

      {criteria.map((c, i) => (
        <div key={c.key} className="space-y-3 rounded-lg border border-border bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-input text-xs font-medium text-muted-foreground">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <input
                className={FIELD}
                value={c.title}
                onChange={(e) => update(c.key, { title: e.target.value })}
                placeholder="What must the submission show? e.g. Create the employee table"
                aria-label={`Criterion ${i + 1} title`}
                maxLength={160}
                disabled={disabled}
              />
              <textarea
                className={`${TEXTAREA} min-h-[3.25rem]`}
                value={c.description}
                onChange={(e) => update(c.key, { description: e.target.value })}
                placeholder="What evidence is expected? (optional)"
                aria-label={`Criterion ${i + 1} description`}
                maxLength={500}
                rows={2}
                disabled={disabled}
              />
            </div>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => remove(c.key)} disabled={disabled} aria-label={`Remove criterion ${i + 1}`}>
              <Trash2 />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-9 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="accent-[var(--primary)]"
                checked={c.required}
                onChange={(e) => update(c.key, { required: e.target.checked })}
                disabled={disabled}
              />
              Required
            </label>

            <label className="inline-flex items-center gap-2">
              <span className="text-muted-foreground">Checked by</span>
              <select
                className="h-8 rounded-md border border-input bg-white px-2 text-sm"
                value={c.assessmentMode}
                onChange={(e) => update(c.key, { assessmentMode: e.target.value })}
                disabled={disabled}
              >
                <option value="ai_assisted">AI assists, I decide</option>
                <option value="manual">Only me (manual)</option>
              </select>
            </label>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Evidence types">
              <span className="text-muted-foreground">Evidence</span>
              {EVIDENCE_TYPES.map((t) => {
                const on = c.evidenceTypes.includes(t.value);
                return (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={on}
                    disabled={disabled}
                    onClick={() => toggleEvidence(c, t.value)}
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                      on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ))}

      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...criteria, blankCriterion()])} disabled={disabled || criteria.length >= 15}>
        <Plus /> Add criterion
      </Button>
    </div>
  );
};

export default CriteriaEditor;
