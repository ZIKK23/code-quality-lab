const number = new Intl.NumberFormat("id-ID");
const relative = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
const dateTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export const formatNumber = (n: number | null | undefined) => (n == null ? "–" : number.format(n));

export const shortSha = (sha: string) => sha.slice(0, 7);

export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "baru saja";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86_400) return relative.format(Math.round(seconds / 86_400), "day");
  return dateTime.format(new Date(iso));
}

export const formatDateTime = (iso: string) => `${dateTime.format(new Date(iso))} WIB`;
