// Helpers for the checklist (criteria) editor

export const EVIDENCE_TYPES = [
  { value: "text", label: "Text" },
  { value: "code", label: "Code" },
  { value: "output", label: "Output" },
  { value: "image", label: "Image" },
  { value: "table", label: "Table" },
  { value: "diagram", label: "Diagram" },
];

let counter = 0;
const newKey = () => `c${Date.now()}-${(counter += 1)}`;

// Rows need a stable key for React while they are being edited
export const withKeys = (list = []) => list.map((c) => ({ ...c, key: c._id || newKey() }));
export const blankCriterion = () => ({ key: newKey(), title: "", description: "", required: true, evidenceTypes: ["text"], assessmentMode: "ai_assisted" });
export const stripKeys = (list) => list.map(({ key, ...rest }) => { void key; return rest; });
