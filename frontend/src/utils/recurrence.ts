import { DayOfWeek } from '~/models';
import type { Day, Entry, Repeat } from '~/models';

/** Format a Date to YYYY-MM-DD using local timezone (avoids UTC shift from toISOString) */
const toLocalDateStr = (d: Date): string => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/** Map JS Date.getDay() (0=Sun) to DayOfWeek */
const JS_DAY_TO_DOW: Record<number, DayOfWeek> = {
  1: DayOfWeek.M,
  2: DayOfWeek.Tu,
  3: DayOfWeek.W,
  4: DayOfWeek.Th,
  5: DayOfWeek.F,
  6: DayOfWeek.Sa,
};

/** Generate a v4-like UUID */
export const uuid = (): string =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });

/** Get the DayOfWeek for a JS Date */
export const getDayOfWeek = (date: Date): DayOfWeek | undefined =>
  JS_DAY_TO_DOW[date.getDay()];

/** Entry reference for API calls */
interface EntryRef {
  date: string;
  entryid: string;
  repeatid: string;
  title?: string;
  value?: string;
}

/**
 * Compute new recurrence entries starting from a given day.
 * Ports legacy `computeCreateRecurrence` from notebook.ts.
 *
 * @param days - Existing notebook days data
 * @param repeat - The repeat pattern
 * @param startDate - The starting date (YYYY-MM-DD)
 * @param entry - The source entry (title, value, repeatId)
 * @returns Array of entry references to create
 */
export const computeCreateRecurrence = (
  days: Day[],
  repeat: Repeat,
  startDate: string,
  entry: Pick<Entry, '_id' | 'title' | 'value' | 'repeatId'>,
): EntryRef[] => {
  const res: EntryRef[] = [];
  if (!entry.repeatId) return res;

  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(repeat.endDate + 'T00:00:00');

  // Push the original entry first
  res.push({
    date: startDate,
    title: entry.title || '',
    value: entry.value || '',
    entryid: entry._id,
    repeatid: entry.repeatId,
  });

  const current = new Date(start);
  current.setDate(current.getDate() + 1);
  let cpt = 0;

  while (current <= end) {
    cpt++;
    const dow = getDayOfWeek(current);
    if (
      dow &&
      repeat.pattern.days.includes(dow) &&
      (repeat.pattern.paceSize !== 2 || Math.floor(cpt / 7) % 2 !== 1)
    ) {
      const dateStr = toLocalDateStr(current);
      // Check if an entry with same repeatId already exists on this date
      const existingDay = days.find((d) => d.date === dateStr);
      const existingEntry = existingDay?.entries.find(
        (e) => e.repeatId === entry.repeatId,
      );

      res.push({
        date: dateStr,
        title: entry.title || '',
        value: entry.value || '',
        entryid: existingEntry?._id ?? uuid(),
        repeatid: entry.repeatId,
      });
    }
    current.setDate(current.getDate() + 1);
  }

  return res;
};

/**
 * Compute entries to delete from a recurrence.
 * Ports legacy `computeDeleteRecurrence` from notebook.ts.
 *
 * @param days - Existing notebook days data
 * @param originalEntry - The entry whose recurrence to delete
 * @param onlyAfter - Only delete entries on or after this date (YYYY-MM-DD), null for all
 * @param removeOriginal - Whether to include the original entry in deletions
 * @returns Array of entry references to delete
 */
export const computeDeleteRecurrence = (
  days: Day[],
  originalEntry: Pick<Entry, '_id' | 'repeatId'>,
  onlyAfter: string | null,
  removeOriginal = false,
): EntryRef[] => {
  const res: EntryRef[] = [];
  if (!originalEntry.repeatId) return res;

  const afterDate = onlyAfter ? new Date(onlyAfter + 'T00:00:00') : null;

  for (const day of days) {
    if (afterDate) {
      const dayDate = new Date(day.date + 'T00:00:00');
      if (dayDate < afterDate) continue;
    }

    const entries = day.entries.filter(
      (e) =>
        e.repeatId &&
        e.repeatId === originalEntry.repeatId &&
        (removeOriginal || e._id !== originalEntry._id),
    );

    for (const entry of entries) {
      res.push({
        date: day.date,
        entryid: entry._id,
        repeatid: entry.repeatId!,
      });
    }
  }

  return res;
};

/**
 * Compute entries to modify in a recurrence.
 * Ports legacy `computeModifyRecurrence` from notebook.ts.
 *
 * @param days - Existing notebook days data
 * @param modifiedEntry - The entry with new title/value
 * @param onlyAfter - Only modify entries on or after this date (YYYY-MM-DD), null for all
 * @returns Array of entry references to modify
 */
export const computeModifyRecurrence = (
  days: Day[],
  modifiedEntry: Pick<Entry, '_id' | 'title' | 'value' | 'repeatId'>,
  onlyAfter: string | null,
): EntryRef[] => {
  const res: EntryRef[] = [];
  if (!modifiedEntry.repeatId) return res;

  const afterDate = onlyAfter ? new Date(onlyAfter + 'T00:00:00') : null;

  for (const day of days) {
    if (afterDate) {
      const dayDate = new Date(day.date + 'T00:00:00');
      if (dayDate < afterDate) continue;
    }

    const entry = day.entries.find(
      (e) => e.repeatId && e.repeatId === modifiedEntry.repeatId,
    );

    if (entry) {
      res.push({
        date: day.date,
        title: modifiedEntry.title || '',
        value: modifiedEntry.value || '',
        entryid: entry._id,
        repeatid: entry.repeatId!,
      });
    }
  }

  return res;
};

/**
 * Count the number of occurrences a recurrence pattern will generate.
 *
 * @param startDate - Start date (YYYY-MM-DD)
 * @param repeat - The repeat pattern
 * @returns Number of occurrences (including the first)
 */
export const countRecurrenceOccurrences = (
  startDate: string,
  repeat: Repeat,
): number => {
  if (
    !repeat.endDate ||
    isNaN(repeat.pattern.paceSize) ||
    repeat.pattern.paceSize < 1
  ) {
    return 0;
  }

  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(repeat.endDate + 'T00:00:00');
  let count = 0;
  let cpt = 0;

  const current = new Date(start);
  current.setDate(current.getDate() + 1);

  while (current <= end) {
    cpt++;
    const dow = getDayOfWeek(current);
    if (
      dow &&
      repeat.pattern.days.includes(dow) &&
      (repeat.pattern.paceSize !== 2 || Math.floor(cpt / 7) % 2 !== 1)
    ) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count + 1; // +1 for the original entry
};

/**
 * Return true when at least one recurrence occurrence is scheduled for today
 * or tomorrow (within the next 48h window).
 *
 * @param startDate - Start date (YYYY-MM-DD)
 * @param repeat - The repeat pattern
 */
export const hasRecurrenceWithinNext48Hours = (
  startDate: string,
  repeat: Repeat,
): boolean => {
  if (!repeat.endDate) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const in48hLimit = new Date(today);
  in48hLimit.setDate(in48hLimit.getDate() + 2);

  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(repeat.endDate + 'T00:00:00');

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < today) {
    return false;
  }

  const current = new Date(start);
  while (current <= end) {
    const isInWindow = current >= today && current < in48hLimit;
    if (isInWindow) {
      const isStartDate = current.getTime() === start.getTime();
      if (isStartDate) return true;

      const dow = getDayOfWeek(current);
      const daysSinceStart = Math.floor(
        (current.getTime() - start.getTime()) / (24 * 60 * 60 * 1000),
      );

      const matchesPattern =
        !!dow &&
        repeat.pattern.days.includes(dow) &&
        (repeat.pattern.paceSize !== 2 ||
          Math.floor(daysSinceStart / 7) % 2 !== 1);

      if (matchesPattern) return true;
    }

    current.setDate(current.getDate() + 1);
  }

  return false;
};

/** Return true when a selected date is today or tomorrow. */
export const isDateWithinNext48Hours = (dateStr: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const selectedDate = new Date(dateStr + 'T00:00:00');
  if (isNaN(selectedDate.getTime())) return false;

  const in48hLimit = new Date(today);
  in48hLimit.setDate(in48hLimit.getDate() + 2);

  return selectedDate >= today && selectedDate < in48hLimit;
};
