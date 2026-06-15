import { useCallback, useState } from 'react';
import type { Entry, Repeat } from '~/models';

interface UseRecurrenceConfigParams {
  newEntry: Entry | null;
  pendingRepeat: Repeat | null;
  setPendingRepeat: (repeat: Repeat | null) => void;
  dateStr: string;
  repeats: Repeat[];
  onSaveRepeat?: (repeat: Repeat, date: string, entry: Entry) => void;
  onRemoveRepeat?: (repeat: Repeat, date: string, entry: Entry) => void;
}

export const useRecurrenceConfig = ({
  newEntry,
  setPendingRepeat,
  dateStr,
  repeats,
  onSaveRepeat,
  onRemoveRepeat,
}: UseRecurrenceConfigParams) => {
  const [recurrenceEntry, setRecurrenceEntry] = useState<Entry | null>(null);

  const handleRecurrenceOpen = useCallback((entry: Entry) => {
    setRecurrenceEntry(entry);
  }, []);

  const handleRecurrenceSave = useCallback(
    (repeat: Repeat) => {
      if (!recurrenceEntry) return;
      const isNew = newEntry !== null && recurrenceEntry._id === newEntry._id;
      if (isNew) {
        // Stage repeat locally — will be applied together with the entry on first save
        setPendingRepeat(repeat);
      } else {
        onSaveRepeat?.(repeat, dateStr, {
          ...recurrenceEntry,
          repeatId: repeat.id,
        });
      }
      setRecurrenceEntry(null);
    },
    [recurrenceEntry, newEntry, dateStr, onSaveRepeat, setPendingRepeat],
  );

  const handleRecurrenceRemove = useCallback(() => {
    const isNew = newEntry !== null && recurrenceEntry?._id === newEntry._id;
    if (isNew) {
      setPendingRepeat(null);
      setRecurrenceEntry(null);
      return;
    }
    if (!recurrenceEntry?.repeatId) return;
    const repeat = repeats.find((r) => r.id === recurrenceEntry.repeatId);
    if (repeat) {
      onRemoveRepeat?.(repeat, dateStr, recurrenceEntry);
    }
    setRecurrenceEntry(null);
  }, [
    recurrenceEntry,
    newEntry,
    repeats,
    dateStr,
    onRemoveRepeat,
    setPendingRepeat,
  ]);

  return {
    recurrenceEntry,
    handleRecurrenceOpen,
    handleRecurrenceSave,
    handleRecurrenceRemove,
    setRecurrenceEntry,
  };
};
