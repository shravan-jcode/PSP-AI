export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

// <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" in local time
export const toLocalInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Subtitle used for classes: "Computer Science · Sem 4 · 2026-27"
export const classMeta = (cls) =>
  [cls?.collegeName || cls?.college?.name, cls?.department, cls?.semester, cls?.academicYear].filter(Boolean).join(' · ');

export const practicalLabel = (number, title) => `Practical ${number}${title ? ` — ${title}` : ''}`;
