import type { WeekdayName } from '~/models';

export interface WeekDate {
  date: Date;
  dateStr: string;
  weekday: WeekdayName;
}

const WEEKDAY_MAP: WeekdayName[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

/** Returns the Monday of the week containing the given date. */
export const getMonday = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Computes the 6 dates of the week (Monday to Saturday) from a given Monday. */
export const getWeekDates = (weekStart: Date): WeekDate[] => {
  const dates: WeekDate[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push({
      date: d,
      dateStr: `${yyyy}-${mm}-${dd}`,
      weekday: WEEKDAY_MAP[i],
    });
  }
  return dates;
};
