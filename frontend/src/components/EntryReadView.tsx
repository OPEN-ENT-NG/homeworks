import { useTranslation } from 'react-i18next';
import { Button, IconButton, Switch, useDate } from '@edifice.io/react';
import { Editor } from '@edifice.io/react/editor';
import {
  IconArrowDown,
  IconArrowUp,
  IconDelete,
  IconRefresh,
} from '@edifice.io/react/icons';
import type { Entry, Repeat } from '~/models';

interface RecurrenceBadgeProps {
  entry: Entry;
  repeats: Repeat[];
  canEdit: boolean;
  onRecurrenceOpen: () => void;
}

const RecurrenceBadge = ({
  entry,
  repeats,
  canEdit,
  onRecurrenceOpen,
}: RecurrenceBadgeProps) => {
  const { t } = useTranslation('homeworks');
  const { formatDate } = useDate();
  const repeat = repeats.find((r) => r.id === entry.repeatId);
  const freqLabel =
    repeat?.pattern.paceSize === 2
      ? t('homeworks.recurrence.biweekly.label')
      : t('homeworks.recurrence.weekly.label');
  const endDateLabel = repeat?.endDate
    ? formatDate(new Date(repeat.endDate + 'T00:00:00'), 'short')
    : '';

  return (
    <div className="hw-tooltip-wrapper" onClick={(e) => e.stopPropagation()}>
      <IconButton
        icon={<IconRefresh />}
        size="sm"
        variant="outline"
        color="primary"
        onClick={() => canEdit && onRecurrenceOpen()}
        aria-label={t('homeworks.recurrent')}
        title={t('homeworks.recurrence.tooltip', {
          freq: freqLabel,
          date: endDateLabel,
        })}
        disabled={!canEdit}
        className="hw-recurrence-btn"
        data-testid={`homeworks-button-recurrence-${entry._id}`}
      />
      <div className="hw-tooltip-content">
        {t('homeworks.recurrence.tooltip.prefix')} <strong>{freqLabel}</strong>
        <br />
        {t('homeworks.recurrence.tooltip.until')}{' '}
        <strong>{endDateLabel}</strong>
      </div>
    </div>
  );
};

export interface EntryReadViewProps {
  entry: Entry;
  repeats: Repeat[];
  canEdit: boolean;
  canToggleStatus: boolean;
  isFinished: boolean;
  isLoading: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  onRecurrenceOpen: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export const EntryReadView = ({
  entry,
  repeats,
  canEdit,
  canToggleStatus,
  isFinished,
  isLoading,
  isFirst = false,
  isLast = false,
  onEdit,
  onDelete,
  onToggleStatus,
  onRecurrenceOpen,
  onMoveUp,
  onMoveDown,
}: EntryReadViewProps) => {
  const { t } = useTranslation('homeworks');

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (canEdit && (e.key === 'Enter' || e.key === ' ')) onEdit();
  };

  const handleArrowUpClick = () => {
    if (canEdit && !isFirst) onMoveUp?.();
  };

  const handleArrowDownClick = () => {
    if (canEdit && !isLast) onMoveDown?.();
  };

  return (
    <>
      <div className="homework-entry-arrows">
        {!isFirst && canEdit && (
          <IconArrowUp className="mb-8" onClick={handleArrowUpClick} />
        )}
        {!isLast && canEdit && <IconArrowDown onClick={handleArrowDownClick} />}
      </div>
      <div
        className={`homework-entry-subject${canEdit ? ' hw-clickable' : ''}`}
        role={canEdit ? 'button' : undefined}
        tabIndex={canEdit ? 0 : undefined}
        onClick={() => canEdit && onEdit()}
        onKeyDown={handleKeyDown}
      >
        <div className="homework-entry-subject-row">
          <span
            className="homework-entry-subject-text"
            data-testid={`homeworks-title-${entry._id}`}
          >
            {entry.title || ''}
          </span>
          {entry.repeatId && (
            <RecurrenceBadge
              entry={entry}
              repeats={repeats}
              canEdit={canEdit}
              onRecurrenceOpen={onRecurrenceOpen}
            />
          )}
        </div>
        {canToggleStatus && (
          <div onClick={(e) => e.stopPropagation()}>
            <Switch
              checked={isFinished}
              onChange={onToggleStatus}
              label={isFinished ? t('homeworks.done') : t('homeworks.todo')}
              labelClassName="homework-entry-status-label"
              data-testid={`homeworks-switch-status-${entry._id}`}
            />
          </div>
        )}
      </div>

      <div
        className={`homework-entry-content${canEdit ? ' hw-clickable' : ''}`}
        role={canEdit ? 'button' : undefined}
        tabIndex={canEdit ? 0 : undefined}
        onClick={() => canEdit && onEdit()}
        onKeyDown={handleKeyDown}
      >
        <Editor content={entry.value || ''} mode="read" variant="ghost" />
      </div>

      {canEdit && (
        <div className="homework-entry-delete">
          <Button
            color="danger"
            variant="ghost"
            leftIcon={<IconDelete />}
            onClick={onDelete}
            disabled={isLoading}
            data-testid={`homeworks-button-delete-${entry._id}`}
            aria-label={t('delete')}
          />
        </div>
      )}
    </>
  );
};
