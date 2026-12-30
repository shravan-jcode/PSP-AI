import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

export const LoadingState = ({ label = "Loading…" }) => (
  <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-6 py-12 text-sm text-muted-foreground" role="status">
    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
    {label}
  </div>
);

export const ErrorState = ({ title, children }) => (
  <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
    <div>
      <p className="font-medium">{title}</p>
      {children && <p className="mt-0.5 text-red-700">{children}</p>}
    </div>
  </div>
);

export const EmptyState = ({ title, children, action }) => (
  <div className="rounded-lg border border-dashed border-input bg-card px-6 py-12 text-center">
    <p className="font-medium text-foreground">{title}</p>
    {children && <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{children}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Notice = ({ type = "success", children }) => {
  const ok = type === "success";
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <div
      className={`flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm ${
        ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"
      }`}
      role={ok ? "status" : "alert"}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
};
