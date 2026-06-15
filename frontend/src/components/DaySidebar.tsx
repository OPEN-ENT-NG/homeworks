import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { WeekdayName } from '~/models';
import { WEEKDAY_LABELS, WEEKDAYS } from '~/config';

/** Short weekday i18n keys, used by the compact mobile tab bar. */
const WEEKDAY_SHORT_LABELS: Record<WeekdayName, string> = {
  monday: 'homeworks.day.short.monday',
  tuesday: 'homeworks.day.short.tuesday',
  wednesday: 'homeworks.day.short.wednesday',
  thursday: 'homeworks.day.short.thursday',
  friday: 'homeworks.day.short.friday',
  saturday: 'homeworks.day.short.saturday',
};

interface DaySidebarProps {
  /** Currently active day (highlighted tab) */
  activeDay?: WeekdayName | null;
  /** Callback when a day tab is clicked */
  onDayClick: (day: WeekdayName) => void;
  /** Whether the week view is currently active (highlights the mobile "Semaine" tab) */
  weekActive?: boolean;
  /**
   * Callback for the mobile "Semaine" tab (back to week view).
   * When omitted, the tab is not rendered — on desktop the week tab lives
   * elsewhere (absolutely positioned above the notebook).
   */
  onWeekClick?: () => void;
}

/**
 * Day navigation tabs for the notebook.
 * Desktop: a vertical column of colored tabs on the right edge of the book.
 * Mobile: a horizontal tab bar at the top, prefixed with a "Semaine" tab so
 * users can switch back to the week view (the desktop week tab is hidden there).
 */
export const DaySidebar = ({
  activeDay,
  onDayClick,
  weekActive,
  onWeekClick,
}: DaySidebarProps) => {
  const { t } = useTranslation('homeworks');

  return (
    <nav
      className="notebook-side"
      aria-label={t('homeworks.notebook.nav')}
      data-testid="homeworks-sidebar"
    >
      {onWeekClick && (
        <button
          className={clsx('notebook-side-tab', 'notebook-side-tab-week', {
            active: weekActive,
          })}
          onClick={onWeekClick}
          aria-label={t('homeworks.week')}
          aria-current={weekActive ? 'page' : undefined}
          data-testid="homeworks-button-week-tab-mobile"
          type="button"
        >
          <span className="notebook-side-tab-short" aria-hidden="true">
            {t('homeworks.week')}
          </span>
        </button>
      )}
      {WEEKDAYS.map((day) => (
        <button
          key={day}
          className={clsx('notebook-side-tab', day, {
            active: activeDay === day,
          })}
          onClick={() => onDayClick(day)}
          data-testid={`homeworks-button-day-${day}`}
          aria-label={t(WEEKDAY_LABELS[day])}
          aria-current={activeDay === day ? 'page' : undefined}
          type="button"
        >
          <span className="notebook-side-tab-label">
            {t(WEEKDAY_LABELS[day])}
          </span>
          <span className="notebook-side-tab-short" aria-hidden="true">
            {t(WEEKDAY_SHORT_LABELS[day])}
          </span>
        </button>
      ))}
    </nav>
  );
};
