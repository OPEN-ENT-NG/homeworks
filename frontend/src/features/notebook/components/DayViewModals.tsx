import { useTranslation } from 'react-i18next';
import { ConfirmModal } from '@edifice.io/react';
import type { Entry, RecurrenceScope, Repeat } from '~/models';
import { RecurrenceModal, RecurrenceScopeModal } from '~/components';

interface DayViewModalsProps {
  cancelConfirmOpen: boolean;
  onCancelConfirmClose: () => void;
  onCancelConfirm: () => void;

  deleteTarget: Entry | null;
  onDeleteCancel: () => void;
  onDeleteConfirm: () => void;

  scopeModalMode: 'modify' | 'delete' | null;
  onScopeConfirm: (scope: RecurrenceScope) => void;
  onScopeCancel: () => void;

  recurrenceEntry: Entry | null;
  newEntry: Entry | null;
  pendingRepeat: Repeat | null;
  repeats: Repeat[];
  dateStr: string;
  onRecurrenceSave: (repeat: Repeat) => void;
  onRecurrenceRemove: (() => void) | undefined;
  onRecurrenceCancel: () => void;
}

export const DayViewModals = ({
  cancelConfirmOpen,
  onCancelConfirmClose,
  onCancelConfirm,
  deleteTarget,
  onDeleteCancel,
  onDeleteConfirm,
  scopeModalMode,
  onScopeConfirm,
  onScopeCancel,
  recurrenceEntry,
  newEntry,
  pendingRepeat,
  repeats,
  dateStr,
  onRecurrenceSave,
  onRecurrenceRemove,
  onRecurrenceCancel,
}: DayViewModalsProps) => {
  const { t } = useTranslation('homeworks');

  return (
    <>
      <ConfirmModal
        id="homeworks-confirm-cancel-edit"
        isOpen={cancelConfirmOpen}
        onCancel={onCancelConfirmClose}
        onSuccess={onCancelConfirm}
        header={t('homeworks.entry.cancel.title')}
        body={t('homeworks.entry.cancel.confirm')}
      />

      <ConfirmModal
        id="homeworks-confirm-delete-entry"
        isOpen={!!deleteTarget}
        onCancel={onDeleteCancel}
        onSuccess={onDeleteConfirm}
        header={t('homeworks.entry.delete.title')}
        body={t('homeworks.entry.delete.confirm')}
      />

      <RecurrenceScopeModal
        isOpen={!!scopeModalMode}
        title={
          scopeModalMode === 'modify'
            ? t('homeworks.recurrence.modify.title')
            : t('homeworks.recurrence.delete.title')
        }
        onConfirm={onScopeConfirm}
        onCancel={onScopeCancel}
      />

      <RecurrenceModal
        key={recurrenceEntry?._id ?? 'none'}
        isOpen={!!recurrenceEntry}
        repeat={
          recurrenceEntry?._id === newEntry?._id
            ? pendingRepeat
            : recurrenceEntry?.repeatId
              ? (repeats.find((r) => r.id === recurrenceEntry.repeatId) ?? null)
              : null
        }
        currentDate={dateStr}
        onSave={onRecurrenceSave}
        onRemove={onRecurrenceRemove}
        onCancel={onRecurrenceCancel}
      />
    </>
  );
};
