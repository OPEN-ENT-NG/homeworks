import type { WeekdayName } from '~/models';

/** Workflow rights keys */
export const WORKFLOW_RIGHTS = {
  HOMEWORKS_ACCESS: 'fr.wseduc.homeworks.controllers.HomeworksController|view',
  HOMEWORKS_CREATE:
    'fr.wseduc.homeworks.controllers.HomeworksController|createHomework',
} as const;

/** Ordered weekday names (Monday to Saturday) */
export const WEEKDAYS: WeekdayName[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

/** Weekday i18n keys */
export const WEEKDAY_LABELS: Record<WeekdayName, string> = {
  monday: 'homeworks.monday',
  tuesday: 'homeworks.tuesday',
  wednesday: 'homeworks.wednesday',
  thursday: 'homeworks.thursday',
  friday: 'homeworks.friday',
  saturday: 'homeworks.saturday',
};
