import { parisDay, parisHour } from './days';

export const adventCampaignYear = 2026;

const lastDoor = 24;
const lastSeasonDay = 25;

export function adventSeason(at: Date | number | string = new Date()) {
  const date = parisDay(at);
  const year = Number(date.slice(0, 4));
  const day = Number(date.slice(8));
  const visible = date.slice(5, 7) === '12' && day <= lastSeasonDay;
  const active = visible && year === adventCampaignYear;

  return {
    visible,
    availableThrough: active ? Math.min(day, lastDoor) : 0,
    dailyDoor: active && day <= lastDoor ? day : null,
    archived: date >= `${adventCampaignYear}-12-26`,
  };
}

export function canOpenAdventDoor(door: number, at: Date | number | string = new Date()): boolean {
  return Number.isInteger(door) && door >= 1 && door <= adventSeason(at).availableThrough;
}

export function adventReminderDoor(at: number): number | null {
  return parisHour(at) === 9 ? adventSeason(at).dailyDoor : null;
}

export const adventPosterPath = (door: number) => `/api/advent/posters/${door}`;

export const maxAdventPosterBytes = 5_000_000;

export function adventPosterDoor(name: string): number | null {
  const match = /^jour_(0[1-9]|1\d|2[0-4])\.png$/.exec(name);
  return match ? Number(match[1]) : null;
}
