import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, EmptyScreen, useDate } from '@edifice.io/react';
import { Editor } from '@edifice.io/react/editor';
import type { Day, Entry, EntryStatus, WeekdayName } from '~/models';
import type { WeekDate } from '~/hooks';
import { getLatestEntryStatusMap } from '~/utils/entryStatuses';
import weekEmptyImg from '~/assets/img/5illus-fil-nouveautes.svg';

interface WeekViewProps {
  /** Days with their entries from the notebook data */
  days: Day[];
  /** Pre-computed week dates (Monday to Saturday) */
  weekDates: WeekDate[];
  /** Entry completion statuses (for students/parents) */
  entryStatuses?: EntryStatus[];
  /** Whether the user can toggle completion status */
  canToggleStatus?: boolean;
  /** Callback when a day header is clicked */
  onDayClick: (day: WeekdayName) => void;
}

type EntryGroup = { title: string; hasRepeat: boolean; entries: Entry[] };

// Entries sharing the same title are grouped into a single visual block (legacy behaviour).
// This is intentional: a teacher may create multiple content entries under the same subject.
function buildGroups(entries: Entry[]): EntryGroup[] {
  const groups: EntryGroup[] = [];
  const titleIndex = new Map<string, number>();
  for (const entry of entries) {
    const key = entry.title || '';
    if (titleIndex.has(key)) {
      const g = groups[titleIndex.get(key)!];
      g.entries.push(entry);
      if (entry.repeatId) g.hasRepeat = true;
    } else {
      titleIndex.set(key, groups.length);
      groups.push({
        title: key,
        hasRepeat: !!entry.repeatId,
        entries: [entry],
      });
    }
  }
  return groups;
}

/**
 * Weekly view showing entries grouped by day with colored left borders.
 * Each day header is clickable to navigate to the day view.
 */
export const WeekView = ({
  days,
  weekDates,
  entryStatuses = [],
  canToggleStatus = false,
  onDayClick,
}: WeekViewProps) => {
  const { t } = useTranslation('homeworks');

  const { formatDate } = useDate();

  const statusMap = useMemo(
    () => getLatestEntryStatusMap(entryStatuses),
    [entryStatuses],
  );

  // Map dateStr → grouped entries, computed once per days/weekDates change
  const groupsByDate = useMemo(() => {
    const dayMap = new Map(days.map((d) => [d.date, d]));
    const result = new Map<string, EntryGroup[]>();
    for (const wd of weekDates) {
      const dayData = dayMap.get(wd.dateStr);
      if (dayData && dayData.entries.length > 0) {
        result.set(wd.dateStr, buildGroups(dayData.entries));
      }
    }
    return result;
  }, [days, weekDates]);

  if (groupsByDate.size === 0) {
    return (
      <div className="notebook-table">
        <EmptyScreen
          imageSrc={weekEmptyImg}
          size={400}
          text={t('homeworks.week.empty')}
          data-testid="homeworks-empty-week"
        />
      </div>
    );
  }

  return (
    <div className="weekly-view" data-testid="homeworks-week-view">
      {weekDates.map((wd) => {
        const groups = groupsByDate.get(wd.dateStr);
        if (!groups) return null;

        const dateLabel = formatDate(wd.date, 'dddd D MMMM');

        return (
          <div
            key={wd.dateStr}
            className={`homework-day ${wd.weekday}`}
            data-testid={`homeworks-day-${wd.weekday}`}
          >
            <Button
              className="homework-day-date"
              onClick={() => onDayClick(wd.weekday)}
              type="button"
              color="tertiary"
              variant="ghost"
            >
              {dateLabel}
            </Button>
            {groups.map((group) => {
              return (
                <div
                  key={group.title + group.entries[0]._id}
                  className="homework-entry"
                  data-testid={`homeworks-entry-${group.entries[0]._id}`}
                >
                  <div className="homework-entry-subject">
                    <div className="homework-entry-subject-row">
                      <span className="homework-entry-subject-text">
                        {group.title}
                      </span>
                    </div>
                    {canToggleStatus &&
                      group.entries.map((entry) => {
                        const status = statusMap.get(entry._id);
                        const statusLabel = status?.finished
                          ? t('homeworks.done')
                          : t('homeworks.todo');
                        return (
                          <span
                            key={entry._id}
                            className={`${status?.finished ? 'hw-status-done' : 'hw-status-todo'} d-block text-break`}
                            data-testid={`homeworks-status-${entry._id}`}
                          >
                            {status?.userName ? (
                              <span
                                data-testid={`homeworks-status-user-${entry._id}`}
                              >
                                {t('homeworks.entry.status.updatedBy', {
                                  status: statusLabel.toLocaleLowerCase(),
                                  userName: status.userName,
                                })}
                              </span>
                            ) : (
                              statusLabel
                            )}
                          </span>
                        );
                      })}
                  </div>
                  <div className="homework-entry-content">
                    {group.entries.map((entry) => (
                      <Editor
                        key={entry._id}
                        content={entry.value || ''}
                        mode="read"
                        variant="ghost"
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
