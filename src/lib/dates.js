const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Reads the calendar date straight off the stored value so the server and the
// browser always render the same text, whatever timezone each one runs in.
function parts(value) {
  if (!value) return null;
  const iso = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return { year: parsed.getUTCFullYear(), month: parsed.getUTCMonth() + 1, day: parsed.getUTCDate() };
}

export function formatShortDate(value) {
  const date = parts(value);
  if (!date) return "";
  return `${MONTHS_SHORT[date.month - 1]} ${date.day}, ${date.year}`;
}

export function formatLongDate(value) {
  const date = parts(value);
  if (!date) return "";
  return `${MONTHS_LONG[date.month - 1]} ${date.day}, ${date.year}`;
}

export function formatTimestamp(value, timeZone = "America/Los_Angeles") {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });
}