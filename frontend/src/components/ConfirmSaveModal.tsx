import { Button, Modal } from '@edifice.io/react';
import { useTranslation } from 'react-i18next';

interface ConfirmSaveModalProps {
  isOpen: boolean;
  handleCancel: () => void;
  handleSave: () => void;
}

export const ConfirmSaveModal = ({
  isOpen,
  handleCancel,
  handleSave,
}: ConfirmSaveModalProps) => {
  const { t } = useTranslation('homeworks');

  return (
    <>
      <Modal
        isOpen={isOpen}
        onModalClose={handleCancel}
        id="confirm-save-modal"
      >
        <Modal.Header onModalClose={handleCancel}>
          {t('homeworks.deconnexion.modal.title')}
        </Modal.Header>
        <Modal.Body>{t('homeworks.deconnexion.modal.content')}</Modal.Body>
        <Modal.Footer>
          <Button
            color="tertiary"
            variant="ghost"
            onClick={handleCancel}
            data-testid="homeworks-button-confirm-save-cancel"
          >
            {t('cancel')}
          </Button>
          <Button
            color="primary"
            onClick={handleSave}
            data-testid="homeworks-button-confirm-save"
          >
            {t('homeworks.save.modification')}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};
