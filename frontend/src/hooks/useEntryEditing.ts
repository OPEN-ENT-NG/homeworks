import { useCallback, useState } from 'react';
import type { Entry, Repeat } from '~/models';
import { uuid } from '~/utils/recurrence';

interface UseEntryEditingParams {
  dateStr: string;
  onSaveEntry?: (date: string, entry: Entry) => void;
  onSaveRepeat?: (repeat: Repeat, date: string, entry: Entry) => void;
}

export const useEntryEditing = ({
  dateStr,
  onSaveEntry,
  onSaveRepeat,
}: UseEntryEditingParams) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editValue, setEditValue] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [originalValue, setOriginalValue] = useState('');
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [newEntry, setNewEntry] = useState<Entry | null>(null);
  // Repeat config staged locally for a new entry (applied on first save)
  const [pendingRepeat, setPendingRepeat] = useState<Repeat | null>(null);

  const startEditing = useCallback((entry: Entry) => {
    setEditingId(entry._id);
    setEditTitle(entry.title || '');
    setEditValue(entry.value || '');
    setOriginalTitle(entry.title || '');
    setOriginalValue(entry.value || '');
  }, []);

  const cancelEditing = useCallback(() => {
    setEditingId(null);
    setEditTitle('');
    setEditValue('');
    setOriginalTitle('');
    setOriginalValue('');
    setCancelConfirmOpen(false);
    setNewEntry(null);
    setPendingRepeat(null);
  }, []);

  const handleCancelRequest = useCallback(() => {
    const isNew = newEntry !== null && editingId === newEntry._id;
    const hasChanges = isNew
      ? !!(editTitle || editValue)
      : editTitle !== originalTitle || editValue !== originalValue;
    if (hasChanges) {
      setCancelConfirmOpen(true);
    } else {
      cancelEditing();
    }
  }, [
    editingId,
    editTitle,
    editValue,
    originalTitle,
    originalValue,
    newEntry,
    cancelEditing,
  ]);

  const handleSave = useCallback(
    (entry: Entry, onNeedScope: (updated: Entry) => void) => {
      const updatedEntry: Entry = {
        ...entry,
        title: editTitle,
        value: editValue,
      };
      const isNew = newEntry !== null && entry._id === newEntry._id;

      if (
        !isNew &&
        entry.repeatId &&
        (entry.title !== editTitle || entry.value !== editValue)
      ) {
        onNeedScope(updatedEntry);
        return;
      }

      if (isNew) {
        if (pendingRepeat) {
          onSaveRepeat?.(pendingRepeat, dateStr, {
            ...updatedEntry,
            repeatId: pendingRepeat.id,
          });
        } else {
          onSaveEntry?.(dateStr, updatedEntry);
        }
        setNewEntry(null);
        setPendingRepeat(null);
      } else {
        onSaveEntry?.(dateStr, updatedEntry);
      }
      cancelEditing();
    },
    [
      editTitle,
      editValue,
      newEntry,
      pendingRepeat,
      dateStr,
      onSaveEntry,
      onSaveRepeat,
      cancelEditing,
    ],
  );

  const handleAddEntry = useCallback(() => {
    const entry: Entry = { _id: uuid(), title: '', value: '' };
    setNewEntry(entry);
    setEditingId(entry._id);
    setEditTitle('');
    setEditValue('');
  }, []);

  return {
    editingId,
    editTitle,
    editValue,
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
  };
};
