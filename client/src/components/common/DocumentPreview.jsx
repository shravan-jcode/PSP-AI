import { useEffect, useState } from "react";
import { ExternalLink, Maximize2, Minimize2 } from "lucide-react";

// Inline viewer used by the review / view pages.
// PDFs embed directly, Word files go through Google's viewer. A plain link to the
// file is always shown because some browsers / Cloudinary settings block embedding.
// The "Full screen" button enlarges the viewer so long documents are easier to read.
const DocumentPreview = ({ url }) => {
  const path = (url || "").split("?")[0].toLowerCase();
  const isPdf = path.endsWith(".pdf");
  const [full, setFull] = useState(false);

  useEffect(() => {
    if (!full) return undefined;
    const onKey = (e) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [full]);

  return (
    <div
      className={
        full
          ? "fixed inset-0 z-[60] flex flex-col gap-2 bg-white p-3 sm:p-4"
          : "space-y-2"
      }
    >
      <div className={`overflow-hidden rounded-lg border border-border bg-muted ${full ? "min-h-0 flex-1" : "h-[32rem]"}`}>
        {!url ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No file preview available</div>
        ) : isPdf ? (
          <embed src={url} type="application/pdf" width="100%" height="100%" />
        ) : (
          <iframe
            title="Document viewer"
            src={`https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`}
            width="100%"
            height="100%"
          />
        )}
      </div>

      {url && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Open file in a new tab <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setFull((f) => !f)}
            className="inline-flex items-center gap-1.5 rounded-md border border-input bg-white px-2.5 py-1 text-sm font-medium text-foreground hover:bg-muted"
          >
            {full ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {full ? "Exit full screen" : "Full screen"}
          </button>
        </div>
      )}
    </div>
  );
};

export const DetailList = ({ items }) => (
  <dl className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-2">
    {items.map(({ label, value }) => (
      <div key={label}>
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm font-medium text-foreground">{value ?? "—"}</dd>
      </div>
    ))}
  </dl>
);

export default DocumentPreview;
