import { forwardRef, useEffect, useImperativeHandle } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyScreen } from '@edifice.io/react';
import type {
  Day,
  Entry,
  EntryStatus,
  RecurrenceScope,
  Repeat,
} from '~/models';
import { EntryEditForm, EntryReadView } from '~/components';
import {
  useEntryEditing,
  useEntryDeletion,
  useRecurrenceConfig,
} from '~/hooks';
import { hasRecurrenceWithinNext48Hours } from '~/utils/recurrence';
import { DayViewModals } from './components';
import emptyScreenImg from '~/assets/img/5illus-cahier-texte.svg';

interface DayViewProps {
  /** The day data with entries */
  day: Day | undefined;
  /** Date string (YYYY-MM-DD) for the current day */
  dateStr: string;
  /** Entry completion statuses (for students/parents) */
  entryStatuses?: EntryStatus[];
  /** Whether the user can toggle completion status */
  canToggleStatus?: boolean;
  /** Whether the user can edit entries (contrib/manager) */
  canEdit?: boolean;
  /** Whether a mutation is in progress (disables action buttons) */
  isLoading?: boolean;
  /** Notifies the parent when an entry is being created/edited (to disable "Créer") */
  onEditingChange?: (isEditing: boolean) => void;
  /** Active repeat patterns from the notebook */
  repeats?: Repeat[];
  /** Callback to toggle entry status */
  onToggleStatus?: (entryId: string, finished: boolean) => void;
  /** Callback to save an entry (create or update) */
  onSaveEntry?: (date: string, entry: Entry) => void;
  /** Callback to delete an entry */
  onDeleteEntry?: (date: string, entry: Entry) => void;
  /** Callback for recurrence modification with scope */
  onModifyRecurrence?: (
    entry: Entry,
    scope: RecurrenceScope,
    date: string,
  ) => void;
  /** Callback for recurrence deletion with scope */
  onDeleteRecurrence?: (
    entry: Entry,
    scope: RecurrenceScope,
    date: string,
  ) => void;
  /** Callback to save a repeat pattern */
  onSaveRepeat?: (repeat: Repeat, date: string, entry: Entry) => void;
  /** Callback to remove a repeat pattern */
  onRemoveRepeat?: (repeat: Repeat, date: string, entry: Entry) => void;
  /** Callback to reorder an entry within the day */
  onReorderEntry?: (
    date: string,
    entryId: string,
    direction: 'up' | 'down',
  ) => void;
}

export interface DayViewHandle {
  addEntry: () => void;
}

export const DayView = forwardRef<DayViewHandle, DayViewProps>(
  (
    {
      day,
      dateStr,
      entryStatuses = [],
      canToggleStatus = false,
      canEdit = false,
      isLoading = false,
      repeats = [],
      onEditingChange,
      onToggleStatus,
      onSaveEntry,
      onDeleteEntry,
      onModifyRecurrence,
      onDeleteRecurrence,
      onSaveRepeat,
      onRemoveRepeat,
      onReorderEntry,
    },
    ref,
  ) => {
    const { t } = useTranslation('homeworks');

    const statusMap = new Map(
      entryStatuses.map((s) => [s.entryId, s.finished]),
    );

    const {
      editingId,
      editTitle,
      cancelConfirmOpen,
      newEntry,
      pendingRepeat,
      startEditing,
      cancelEditing,
      handleCancelRequest,
      handleSave,
      handleAddEntry,
      setEditTitle,
      setEditValue,
      setCancelConfirmOpen,
      setPendingRepeat,
    } = useEntryEditing({ dateStr, onSaveEntry, onSaveRepeat });

    const {
      deleteTarget,
      scopeModalMode,
      handleDelete,
      openModifyScope,
      confirmDelete,
      handleScopeConfirm,
      closeScopeModal,
      setDeleteTarget,
    } = useEntryDeletion({
      dateStr,
      onSaveEntry,
      onDeleteEntry,
      onModifyRecurrence,
      onDeleteRecurrence,
      cancelEditing,
    });

    const {
      recurrenceEntry,
      handleRecurrenceOpen,
      handleRecurrenceSave,
      handleRecurrenceRemove,
      setRecurrenceEntry,
    } = useRecurrenceConfig({
      newEntry,
      pendingRepeat,
      setPendingRepeat,
      dateStr,
      repeats,
      onSaveRepeat,
      onRemoveRepeat,
    });

    useImperativeHandle(ref, () => ({ addEntry: handleAddEntry }), [
      handleAddEntry,
    ]);

    // editingId is set both when editing an existing entry and when creating a
    // new one — in both cases the "Créer" button must be disabled so it can't
    // be confused with "Valider" nor silently discard the in-progress edit.
    useEffect(() => {
      onEditingChange?.(editingId !== null);
    }, [editingId, onEditingChange]);

    const shouldConfirmSaveForEntry = (entry: Entry): boolean => {
      const isNewEntry = entry._id === newEntry?._id;
      const repeat = isNewEntry
        ? pendingRepeat
        : (repeats.find((r) => r.id === entry.repeatId) ?? null);

      if (!repeat) return false;

      return hasRecurrenceWithinNext48Hours(dateStr, repeat);
    };

    const isAnyEditing = editingId !== null || newEntry !== null;
    const entries = day?.entries ?? [];

    if (entries.length === 0 && !newEntry && !canEdit) {
      return (
        <div className="notebook-table daily-view">
          <EmptyScreen
            imageSrc={emptyScreenImg}
            size={200}
            text={t('homeworks.day.empty')}
            data-testid="homeworks-empty-day"
          />
        </div>
      );
    }

    return (
      <div className="daily-view" data-testid="homeworks-day-view">
        <div className="notebook-table">
          {entries.map((entry, index) => {
            const isEditing = editingId === entry._id;
            return (
              <div
                key={entry._id}
                className={`homework-entry${isEditing ? ' homework-entry--editing' : ''}`}
                data-testid={`homeworks-entry-${entry._id}`}
              >
                {isEditing ? (
                  <EntryEditForm
                    entry={entry}
                    testIdSuffix={entry._id}
                    editTitle={editTitle}
                    isLoading={isLoading}
                    onTitleChange={setEditTitle}
                    onEditorChange={setEditValue}
                    onSave={() => handleSave(entry, openModifyScope)}
                    onCancel={handleCancelRequest}
                    onRecurrence={() => handleRecurrenceOpen(entry)}
                    shouldConfirmOnSave={shouldConfirmSaveForEntry(entry)}
                  />
                ) : (
                  <EntryReadView
                    entry={entry}
                    repeats={repeats}
                    canEdit={canEdit && !isAnyEditing}
                    canToggleStatus={canToggleStatus}
                    isFinished={statusMap.get(entry._id) ?? false}
                    isLoading={isLoading}
                    isFirst={index === 0}
                    isLast={index === entries.length - 1}
                    onEdit={() => startEditing(entry)}
                    onDelete={() => handleDelete(entry)}
                    onToggleStatus={() =>
                      onToggleStatus?.(
                        entry._id,
                        !(statusMap.get(entry._id) ?? false),
                      )
                    }
                    onRecurrenceOpen={() => handleRecurrenceOpen(entry)}
                    onMoveUp={() => onReorderEntry?.(dateStr, entry._id, 'up')}
                    onMoveDown={() =>
                      onReorderEntry?.(dateStr, entry._id, 'down')
                    }
                  />
                )}
              </div>
            );
          })}

          {newEntry && (
            <div
              className="homework-entry homework-entry--editing"
              data-testid="homeworks-entry-new"
            >
              <EntryEditForm
                entry={newEntry}
                testIdSuffix="new"
                editTitle={editTitle}
                isLoading={isLoading}
                onTitleChange={setEditTitle}
                onEditorChange={setEditValue}
                onSave={() => handleSave(newEntry, openModifyScope)}
                onCancel={handleCancelRequest}
                onRecurrence={() => handleRecurrenceOpen(newEntry)}
                shouldConfirmOnSave={shouldConfirmSaveForEntry(newEntry)}
              />
            </div>
          )}

          {entries.length === 0 && !newEntry && canEdit && (
            <EmptyScreen
              imageSrc={emptyScreenImg}
              text={t('homeworks.day.empty')}
              data-testid="homeworks-empty-day"
            />
          )}
        </div>

        <DayViewModals
          cancelConfirmOpen={cancelConfirmOpen}
          onCancelConfirmClose={() => setCancelConfirmOpen(false)}
          onCancelConfirm={cancelEditing}
          deleteTarget={deleteTarget}
          onDeleteCancel={() => setDeleteTarget(null)}
          onDeleteConfirm={confirmDelete}
          scopeModalMode={scopeModalMode}
          onScopeConfirm={handleScopeConfirm}
          onScopeCancel={closeScopeModal}
          recurrenceEntry={recurrenceEntry}
          newEntry={newEntry}
          pendingRepeat={pendingRepeat}
          repeats={repeats}
          dateStr={dateStr}
          onRecurrenceSave={handleRecurrenceSave}
          onRecurrenceRemove={
            recurrenceEntry?._id === newEntry?._id
              ? pendingRepeat
                ? handleRecurrenceRemove
                : undefined
              : recurrenceEntry?.repeatId
                ? handleRecurrenceRemove
                : undefined
          }
          onRecurrenceCancel={() => setRecurrenceEntry(null)}
        />
      </div>
    );
  },
);

DayView.displayName = 'DayView';
