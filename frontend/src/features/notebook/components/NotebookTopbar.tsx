import { useTranslation } from 'react-i18next';
import { Button, Flex, IconButton } from '@edifice.io/react';
import {
  IconCalendar,
  IconRafterLeft,
  IconRafterRight,
} from '@edifice.io/react/icons';
import type { DayViewHandle } from '~/features';

interface WeekTopbarProps {
  weekLabel: string;
  weekPickerRef: React.RefObject<HTMLInputElement>;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
  onWeekPick: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

interface DayTopbarProps {
  selectedDateLabel: string;
  canEdit: boolean;
  isMutating: boolean;
  /** True while an entry is being created/edited — disables the "Créer" button */
  isEditing: boolean;
  dayViewRef: React.RefObject<DayViewHandle>;
  onBackToWeek: () => void;
}

type NotebookTopbarProps =
  | ({ viewMode: 'week' } & WeekTopbarProps)
  | ({ viewMode: 'day' } & DayTopbarProps);

export const NotebookTopbar = (props: NotebookTopbarProps) => {
  const { t } = useTranslation('homeworks');

  if (props.viewMode === 'week') {
    const { weekLabel, weekPickerRef, onPreviousWeek, onNextWeek, onWeekPick } =
      props;
    return (
      <>
        <span
          className="notebook-topbar-week-label"
          data-testid="homeworks-label-week"
        >
          {weekLabel}
        </span>
        <Flex align="center" gap="8" className="notebook-topbar-nav">
          <IconButton
            icon={<IconRafterLeft />}
            aria-label={t('homeworks.previous.week')}
            onClick={onPreviousWeek}
            variant="ghost"
            color="primary"
            data-testid="homeworks-button-prev-week"
          />
          <div className="hw-week-picker-wrapper">
            <IconButton
              icon={<IconCalendar />}
              aria-label={t('homeworks.pick.week')}
              onClick={() => weekPickerRef.current?.showPicker()}
              variant="ghost"
              color="primary"
              data-testid="homeworks-button-pick-week"
            />
            <input
              ref={weekPickerRef}
              type="date"
              className="hw-week-picker-input"
              onChange={onWeekPick}
              aria-hidden="true"
              tabIndex={-1}
            />
          </div>
          <IconButton
            icon={<IconRafterRight />}
            aria-label={t('homeworks.next.week')}
            onClick={onNextWeek}
            variant="ghost"
            color="primary"
            data-testid="homeworks-button-next-week"
          />
        </Flex>
      </>
    );
  }

  const {
    selectedDateLabel,
    canEdit,
    isMutating,
    isEditing,
    dayViewRef,
    onBackToWeek,
  } = props;
  return (
    <>
      <Flex align="center" gap="8" className="notebook-topbar-day-nav">
        <IconButton
          icon={<IconRafterLeft />}
          aria-label={t('homeworks.back.to.week')}
          onClick={onBackToWeek}
          variant="ghost"
          color="primary"
          data-testid="homeworks-button-back-week"
        />
        <h2>{selectedDateLabel}</h2>
      </Flex>
      {canEdit && (
        <Button
          color="primary"
          onClick={() => dayViewRef.current?.addEntry()}
          disabled={isMutating || isEditing}
          data-testid="homeworks-button-add-entry"
        >
          {t('homeworks.entry.add')}
        </Button>
      )}
    </>
  );
};
