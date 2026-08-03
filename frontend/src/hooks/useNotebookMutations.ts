import { useCallback } from 'react';
import {
  useUpdateEntryStatus,
  useModifyEntry,
  useDeleteEntry,
  useCreateRepeat,
  useDeleteRepeat,
  useModifyRecurrenceEntries,
  useDeleteRecurrenceEntries,
  useReorderEntries,
} from '~/services/queries/homeworks.queries';
import {
  computeCreateRecurrence,
  computeDeleteRecurrence,
  computeModifyRecurrence,
} from '~/utils/recurrence';
import type { Day, Entry, RecurrenceScope, Repeat } from '~/models';
import { DayDto } from '@edifice.io/homeworks-client-rest';

export const useNotebookMutations = (homeworkId: string, days: Day[]) => {
  const updateEntryStatus = useUpdateEntryStatus(homeworkId);
  const modifyEntry = useModifyEntry(homeworkId);
  const deleteEntry = useDeleteEntry(homeworkId);
  const createRepeat = useCreateRepeat(homeworkId);
  const deleteRepeatMutation = useDeleteRepeat(homeworkId);
  const modifyRecurrenceEntries = useModifyRecurrenceEntries(homeworkId);
  const deleteRecurrenceEntries = useDeleteRecurrenceEntries(homeworkId);
  const reorderEntries = useReorderEntries(homeworkId);

  const isMutating =
    modifyEntry.isPending ||
    deleteEntry.isPending ||
    createRepeat.isPending ||
    deleteRepeatMutation.isPending ||
    modifyRecurrenceEntries.isPending ||
    deleteRecurrenceEntries.isPending ||
    reorderEntries.isPending;

  const handleToggleStatus = useCallback(
    (entryId: string, finished: boolean) => {
      updateEntryStatus.mutate({ entryid: entryId, finished });
    },
    [updateEntryStatus],
  );

  const handleSaveEntry = useCallback(
    (date: string, entry: Entry) => {
      modifyEntry.mutate({
        date,
        entryid: entry._id,
        title: entry.title,
        value: entry.value,
        repeatid: entry.repeatId,
      });
    },
    [modifyEntry],
  );

  const handleDeleteEntry = useCallback(
    (date: string, entry: Entry) => {
      deleteEntry.mutate({
        date,
        entryid: entry._id,
        repeatid: entry.repeatId,
      });
    },
    [deleteEntry],
  );

  const handleModifyRecurrence = useCallback(
    (entry: Entry, scope: RecurrenceScope, date: string) => {
      const onlyAfter = scope === 'FUTURE' ? date : null;
      const refs = computeModifyRecurrence(days, entry, onlyAfter);
      if (refs.length > 0) {
        modifyRecurrenceEntries.mutate({
          entries: refs.map((r) => ({
            date: r.date,
            entryid: r.entryid,
            repeatid: r.repeatid,
            title: r.title,
            value: r.value,
          })),
        });
      }
    },
    [days, modifyRecurrenceEntries],
  );

  const handleDeleteRecurrence = useCallback(
    (entry: Entry, scope: RecurrenceScope, date: string) => {
      const onlyAfter = scope === 'FUTURE' ? date : null;
      const refs = computeDeleteRecurrence(days, entry, onlyAfter, true);
      if (refs.length > 0) {
        deleteRecurrenceEntries.mutate({
          entries: refs.map((r) => ({
            date: r.date,
            entryid: r.entryid,
            repeatid: r.repeatid,
          })),
        });
      }
    },
    [days, deleteRecurrenceEntries],
  );

  const handleSaveRepeat = useCallback(
    (repeat: Repeat, date: string, entry: Entry) => {
      const newEntries = computeCreateRecurrence(days, repeat, date, entry);
      const deleteEntries = entry.repeatId
        ? computeDeleteRecurrence(days, entry, null, false)
        : [];
      createRepeat.mutate({
        repeat: {
          id: repeat.id,
          endDate: repeat.endDate,
          pattern: repeat.pattern,
        },
        newEntries: newEntries.map((r) => ({
          date: r.date,
          entryid: r.entryid,
          repeatid: r.repeatid,
          title: r.title,
          value: r.value,
        })),
        deleteEntries: deleteEntries.map((r) => ({
          date: r.date,
          entryid: r.entryid,
          repeatid: r.repeatid,
        })),
      });
    },
    [days, createRepeat],
  );

  const handleRemoveRepeat = useCallback(
    (repeat: Repeat, date: string, entry: Entry) => {
      const deleteEntries = computeDeleteRecurrence(days, entry, null, false);
      deleteRepeatMutation.mutate({
        entryid: entry._id,
        date,
        repeatid: repeat.id,
        deleteEntries: deleteEntries.map((r) => ({
          date: r.date,
          entryid: r.entryid,
          repeatid: r.repeatid,
        })),
      });
    },
    [days, deleteRepeatMutation],
  );

  const handleReorderEntry = useCallback(
    (date: string, entryId: string, direction: 'up' | 'down') => {
      const day = days.find((d) => d.date === date);
      if (!day) return;

      const entries = [...day.entries];
      const idx = entries.findIndex((e) => e._id === entryId);
      if (idx === -1) return;
      if (direction === 'up' && idx === 0) return;
      if (direction === 'down' && idx === entries.length - 1) return;

      // swap entries index
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      const temp = entries[idx];
      entries[idx] = entries[swapIdx];
      entries[swapIdx] = temp;

      const updatedDays = days.map((d) => ({
        ...d,
        entries: d.date === date ? entries : d.entries,
      })) as unknown as DayDto[];

      reorderEntries.mutate({ data: updatedDays });
    },
    [days, reorderEntries],
  );

  return {
    isMutating,
    handleToggleStatus,
    handleSaveEntry,
    handleDeleteEntry,
    handleModifyRecurrence,
    handleDeleteRecurrence,
    handleSaveRepeat,
    handleRemoveRepeat,
    handleReorderEntry,
  };
};
