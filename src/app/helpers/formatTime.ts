export function formatTime(seconds = 0): string {
  const n = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const pad = (x: number) => String(x).padStart(2, "0");
  const hours = Math.floor(n / 3600);
  return (hours ? hours + ":" : "") + pad(Math.floor(n / 60) % 60) + ":" + pad(n % 60);
}

const stationDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul",
});
export function formatDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? stationDate.format(date) : "";
}
