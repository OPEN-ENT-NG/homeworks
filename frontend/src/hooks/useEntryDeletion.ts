import { useCallback, useState } from 'react';
import type { Entry, RecurrenceScope } from '~/models';

interface UseEntryDeletionParams {
  dateStr: string;
  onSaveEntry?: (date: string, entry: Entry) => void;
  onDeleteEntry?: (date: string, entry: Entry) => void;
  onModifyRecurrence?: (
    entry: Entry,
    scope: RecurrenceScope,
    date: string,
  ) => void;
  onDeleteRecurrence?: (
    entry: Entry,
    scope: RecurrenceScope,
    date: string,
  ) => void;
  cancelEditing: () => void;
}

export const useEntryDeletion = ({
  dateStr,
  onSaveEntry,
  onDeleteEntry,
  onModifyRecurrence,
  onDeleteRecurrence,
  cancelEditing,
}: UseEntryDeletionParams) => {
  const [deleteTarget, setDeleteTarget] = useState<Entry | null>(null);
  const [scopeModalMode, setScopeModalMode] = useState<
    'modify' | 'delete' | null
  >(null);
  const [scopeEntry, setScopeEntry] = useState<Entry | null>(null);

  const handleDelete = useCallback((entry: Entry) => {
    if (entry.repeatId) {
      setScopeEntry(entry);
      setScopeModalMode('delete');
    } else {
      setDeleteTarget(entry);
    }
  }, []);

  const openModifyScope = useCallback((entry: Entry) => {
    setScopeEntry(entry);
    setScopeModalMode('modify');
  }, []);

  const confirmDelete = useCallback(() => {
    if (deleteTarget) {
      onDeleteEntry?.(dateStr, deleteTarget);
      setDeleteTarget(null);
      cancelEditing();
    }
  }, [deleteTarget, dateStr, onDeleteEntry, cancelEditing]);

  const handleScopeConfirm = useCallback(
    (scope: RecurrenceScope) => {
      if (!scopeEntry) return;
      if (scopeModalMode === 'modify') {
        if (scope === 'ONE') {
          onSaveEntry?.(dateStr, scopeEntry);
        } else {
          onModifyRecurrence?.(scopeEntry, scope, dateStr);
        }
      } else if (scopeModalMode === 'delete') {
        if (scope === 'ONE') {
          onDeleteEntry?.(dateStr, scopeEntry);
        } else {
          onDeleteRecurrence?.(scopeEntry, scope, dateStr);
        }
      }
      setScopeModalMode(null);
      setScopeEntry(null);
      cancelEditing();
    },
    [
      scopeEntry,
      scopeModalMode,
      dateStr,
      onSaveEntry,
      onDeleteEntry,
      onModifyRecurrence,
      onDeleteRecurrence,
      cancelEditing,
    ],
  );

  const closeScopeModal = useCallback(() => {
    setScopeModalMode(null);
    setScopeEntry(null);
  }, []);

  return {
    deleteTarget,
    scopeModalMode,
    scopeEntry,
    handleDelete,
    openModifyScope,
    confirmDelete,
    handleScopeConfirm,
    closeScopeModal,
    setDeleteTarget,
  };
};
