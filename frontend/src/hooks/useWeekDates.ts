import { useMemo } from 'react';
import { getWeekDates } from '~/utils/dates';
import type { WeekDate } from '~/utils/dates';

export type { WeekDate };

export const useWeekDates = (weekStart: Date): WeekDate[] => {
  return useMemo(() => getWeekDates(weekStart), [weekStart]);
};
