const dateFormatter = new Intl.DateTimeFormat("fr-TN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Africa/Tunis",
});

const dateTimeFormatter = new Intl.DateTimeFormat("fr-TN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Tunis",
});

const safeDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** « 28/11/2026 » (heure de Tunis). */
export const formatDate = (iso: string) => {
  const date = safeDate(iso);
  return date ? dateFormatter.format(date) : iso;
};

/** « 28/11/2026 10:12 » (heure de Tunis). */
export const formatDateTime = (iso: string) => {
  const date = safeDate(iso);
  return date ? dateTimeFormatter.format(date) : iso;
};
