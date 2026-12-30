import { Sparkles } from "lucide-react";

// Small marker shown next to anything produced by the AI, so nobody mistakes a
// suggestion for a decision.
const AiBadge = ({ children = "AI suggestion" }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-800">
    <Sparkles className="h-3 w-3" aria-hidden="true" />
    {children}
  </span>
);

export default AiBadge;
