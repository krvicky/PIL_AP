/** The demo's "today". Seed data runs up to this date. */
export const DEMO_TODAY = new Date('2026-12-10T10:00:00');
export const DEMO_TODAY_ISO = '2026-12-10';

/** Runtime timestamp: the demo date at the real time of day, so new events never predate the seed. */
export function demoNow(): string {
  const now = new Date();
  const d = new Date(DEMO_TODAY);
  d.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
  return d.toISOString();
}

export const addDays = (isoDate: string, days: number) => {
  const d = new Date(isoDate.slice(0, 10) + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
export const addMinutes = (iso: string, minutes: number) => {
  const d = new Date(iso.length <= 10 ? iso + 'T09:00:00' : iso);
  return new Date(d.getTime() + minutes * 60_000).toISOString();
};
export const daysBetween = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
