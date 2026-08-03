import { useCallback, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AppHeader,
  Breadcrumb,
  LoadingScreen,
  useEdificeClient,
  useUser,
} from '@edifice.io/react';
import { useTranslation } from 'react-i18next';
import { DaySidebar, ErrorBoundary, NotebookLayout } from '~/components';
import { WeekView, DayView, type DayViewHandle } from '~/features';
import {
  NotebookMetadata,
  NotebookTopbar,
} from '~/features/notebook/components';
import {
  useHomework,
  useEntryStatuses,
} from '~/services/queries/homeworks.queries';
import {
  useViewMode,
  useWeekStart,
  useSelectedDay,
  useNotebookActions,
} from '~/store/notebook';
import { useWeekDates } from '~/hooks';
import { getMonday } from '~/utils/dates';
import { canContribute } from '~/utils/rights';
import type { WeekdayName } from '~/models';
import { WEEKDAYS } from '~/config';
import { useNotebookMutations } from '~/hooks';

/**
 * Notebook route — displays a single homework notebook in week or day view.
 * Handles navigation between weeks and switching between week/day views.
 * Supports inline editing, entry CRUD, and recurrence management for authorized users.
 */
export const NotebookRoute = () => {
  const { resourceId } = useParams<{ resourceId: string }>();
  const { t, i18n } = useTranslation('homeworks');
  const { currentApp } = useEdificeClient();
  const { user } = useUser();

  const homeworkId = resourceId ?? '';
  const { data: notebook, isPending } = useHomework(homeworkId);
  const { data: entryStatuses } = useEntryStatuses(homeworkId);

  const days = useMemo(() => notebook?.data ?? [], [notebook?.data]);
  const repeats = useMemo(() => notebook?.repeats ?? [], [notebook?.repeats]);

  const {
    isMutating,
    handleToggleStatus,
    handleSaveEntry,
    handleDeleteEntry,
    handleModifyRecurrence,
    handleDeleteRecurrence,
    handleSaveRepeat,
    handleRemoveRepeat,
    handleReorderEntry,
  } = useNotebookMutations(homeworkId, days);

  const dayViewRef = useRef<DayViewHandle>(null);
  const weekPickerRef = useRef<HTMLInputElement>(null);
  // True while the day view has an entry being created/edited — disables "Créer"
  const [isDayEditing, setIsDayEditing] = useState(false);

  const viewMode = useViewMode();
  const weekStart = useWeekStart();
  const selectedDay = useSelectedDay();
  const {
    setViewMode,
    setSelectedDay,
    setWeekStart,
    goToPreviousWeek,
    goToNextWeek,
  } = useNotebookActions();

  const weekDates = useWeekDates(weekStart);

  const isStudentOrParent =
    user?.type === 'ELEVE' || user?.type === 'PERSRELELEVE';
  const isOwner = notebook?.owner?.userId === user?.userId;
  const canEdit = isOwner || canContribute(notebook?.shared, user);
  // Students/parents only get the done/todo toggles with a read-only share.
  // With a contributor/manager share they contribute instead (no toggles).
  const canToggleStatus = isStudentOrParent && !canEdit;

  const handleWeekPick = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.value) return;
      const picked = new Date(e.target.value + 'T00:00:00');
      setWeekStart(getMonday(picked));
      e.target.value = '';
    },
    [setWeekStart],
  );

  const handleDayClick = useCallback(
    (day: WeekdayName) => {
      setSelectedDay(day);
      setViewMode('day');
    },
    [setSelectedDay, setViewMode],
  );

  const handleBackToWeek = useCallback(() => {
    setSelectedDay(null);
    setViewMode('week');
  }, [setSelectedDay, setViewMode]);

  const weekLabel = useMemo(() => {
    const sundayDate = new Date(weekStart);
    sundayDate.setDate(sundayDate.getDate() + 6);
    return `${t('homeworks.week.of')} ${weekDates[0].date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' })} ${t('homeworks.week.to')} ${sundayDate.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' })}`;
  }, [weekStart, weekDates, t, i18n.language]);

  const modifiedLabel = useMemo(() => {
    const modifiedDate = notebook?.modified?.$date
      ? new Date(notebook.modified.$date)
      : notebook?.entriesModified?.$date
        ? new Date(notebook.entriesModified.$date)
        : null;
    return modifiedDate
      ? modifiedDate.toLocaleDateString(i18n.language, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : '';
  }, [notebook, i18n.language]);

  if (isPending) return <LoadingScreen position={false} />;

  if (!notebook) {
    return (
      <div className="notebook">
        <p>{t('homeworks.notebook.notfound')}</p>
        <a href="/homeworks">{t('homeworks.back')}</a>
      </div>
    );
  }

  const selectedDayIndex = selectedDay ? WEEKDAYS.indexOf(selectedDay) : -1;
  const selectedDate =
    selectedDayIndex >= 0 ? weekDates[selectedDayIndex] : null;
  const selectedDayData = selectedDate
    ? days.find((d) => d.date === selectedDate.dateStr)
    : undefined;
  const selectedDateStr = selectedDate?.dateStr ?? '';
  const selectedDateLabel = selectedDate
    ? selectedDate.date.toLocaleDateString(i18n.language, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <div className="notebook" data-testid="homeworks-notebook">
      <AppHeader>
        {currentApp && <Breadcrumb app={currentApp} name={notebook.title} />}
      </AppHeader>

      <div className="notebook-card">
        <NotebookMetadata notebook={notebook} modifiedLabel={modifiedLabel} />

        <div className="notebook-wrapper">
          <ErrorBoundary>
            <NotebookLayout activeDay={selectedDay}>
              <button
                className={`notebook-side-week-tab${viewMode === 'week' ? ' active' : ''}`}
                onClick={handleBackToWeek}
                data-testid="homeworks-button-week-tab"
                aria-label={t('homeworks.week')}
                type="button"
              >
                <span className="notebook-side-week-tab-label">
                  {t('homeworks.week')}
                </span>
              </button>

              <div className="notebook-topbar">
                {viewMode === 'week' ? (
                  <NotebookTopbar
                    viewMode="week"
                    weekLabel={weekLabel}
                    weekPickerRef={weekPickerRef}
                    onPreviousWeek={goToPreviousWeek}
                    onNextWeek={goToNextWeek}
                    onWeekPick={handleWeekPick}
                  />
                ) : (
                  <NotebookTopbar
                    viewMode="day"
                    selectedDateLabel={selectedDateLabel}
                    canEdit={canEdit}
                    isMutating={isMutating}
                    isEditing={isDayEditing}
                    dayViewRef={dayViewRef}
                    onBackToWeek={handleBackToWeek}
                  />
                )}
              </div>

              <div className="notebook-content">
                <div className="notebook-table">
                  {viewMode === 'week' ? (
                    <WeekView
                      days={days}
                      weekDates={weekDates}
                      entryStatuses={entryStatuses}
                      canToggleStatus={canToggleStatus}
                      onDayClick={handleDayClick}
                    />
                  ) : (
                    <DayView
                      ref={dayViewRef}
                      day={selectedDayData}
                      dateStr={selectedDateStr}
                      entryStatuses={entryStatuses}
                      canToggleStatus={canToggleStatus}
                      canEdit={canEdit}
                      isLoading={isMutating}
                      repeats={repeats}
                      onEditingChange={setIsDayEditing}
                      onToggleStatus={handleToggleStatus}
                      onSaveEntry={handleSaveEntry}
                      onDeleteEntry={handleDeleteEntry}
                      onModifyRecurrence={handleModifyRecurrence}
                      onDeleteRecurrence={handleDeleteRecurrence}
                      onSaveRepeat={handleSaveRepeat}
                      onRemoveRepeat={handleRemoveRepeat}
                      onReorderEntry={handleReorderEntry}
                    />
                  )}
                </div>
              </div>
            </NotebookLayout>
          </ErrorBoundary>
          <DaySidebar
            activeDay={selectedDay}
            onDayClick={handleDayClick}
            weekActive={viewMode === 'week'}
            onWeekClick={handleBackToWeek}
          />
        </div>
      </div>
    </div>
  );
};

export default NotebookRoute;
