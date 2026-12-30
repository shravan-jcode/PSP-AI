import { CheckCircle2, Clock, RefreshCw, XCircle } from "lucide-react";

const STYLES = {
  Approved: { cls: "bg-emerald-50 text-emerald-800 border-emerald-200", Icon: CheckCircle2 },
  Rejected: { cls: "bg-red-50 text-red-800 border-red-200", Icon: XCircle },
  Pending: { cls: "bg-amber-50 text-amber-800 border-amber-200", Icon: Clock },
  "Re-uploaded": { cls: "bg-sky-50 text-sky-800 border-sky-200", Icon: RefreshCw },
  "Not submitted": { cls: "bg-slate-50 text-slate-700 border-slate-200", Icon: Clock },
};

const StatusBadge = ({ status }) => {
  const { cls, Icon } = STYLES[status] || STYLES.Pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${cls}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {status || "Pending"}
    </span>
  );
};

export default StatusBadge;
