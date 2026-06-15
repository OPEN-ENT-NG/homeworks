import { useEffect, useState } from 'react';
import { Button, Flex, Modal, Radio } from '@edifice.io/react';
import { useTranslation } from 'react-i18next';
import type { RecurrenceScope } from '~/models';

const SCOPE_OPTIONS: {
  value: RecurrenceScope;
  labelKey: string;
}[] = [
  { value: 'ONE', labelKey: 'homeworks.recurrence.scope.one' },
  { value: 'FUTURE', labelKey: 'homeworks.recurrence.scope.future' },
  { value: 'ALL', labelKey: 'homeworks.recurrence.scope.all' },
];

interface RecurrenceScopeModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Modal title */
  title: string;
  /** Callback when user confirms with a scope */
  onConfirm: (scope: RecurrenceScope) => void;
  /** Callback when user cancels */
  onCancel: () => void;
}

/**
 * Modal for choosing the scope of a recurrence modification or deletion.
 * Presents three options: this entry only, this and future, or all entries.
 */
export const RecurrenceScopeModal = ({
  isOpen,
  title,
  onConfirm,
  onCancel,
}: RecurrenceScopeModalProps) => {
  const { t } = useTranslation('homeworks');
  const [scope, setScope] = useState<RecurrenceScope>('ONE');

  useEffect(() => {
    if (isOpen) setScope('ONE');
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onModalClose={onCancel} id="recurrence-scope-modal">
      <Modal.Header onModalClose={onCancel}>{title}</Modal.Header>
      <Modal.Body>
        <Flex direction="column" gap="16">
          {SCOPE_OPTIONS.map((opt) => (
            <Radio
              key={opt.value}
              label={t(opt.labelKey)}
              name="recurrence-scope"
              value={opt.value}
              model={scope}
              checked={scope === opt.value}
              onChange={() => setScope(opt.value)}
              data-testid={`homeworks-radio-scope-${opt.value.toLowerCase()}`}
            />
          ))}
        </Flex>
      </Modal.Body>
      <Modal.Footer>
        <Button
          color="tertiary"
          variant="ghost"
          onClick={onCancel}
          data-testid="homeworks-button-scope-cancel"
        >
          {t('cancel')}
        </Button>
        <Button
          color="primary"
          onClick={() => onConfirm(scope)}
          data-testid="homeworks-button-scope-confirm"
        >
          {t('confirm')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
