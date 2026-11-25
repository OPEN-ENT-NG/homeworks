import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Flex, FormControl, Input } from '@edifice.io/react';
import { Editor } from '@edifice.io/react/editor';
import type { EditorInstance } from '@edifice.io/react/editor';
import { IconRefresh } from '@edifice.io/react/icons';
import type { Entry } from '~/models';
import { ConfirmSaveModal } from './ConfirmSaveModal';

export interface EntryEditFormProps {
  entry: Entry;
  testIdSuffix: string;
  editTitle: string;
  isLoading: boolean;
  onTitleChange: (v: string) => void;
  onEditorChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onRecurrence: () => void;
  shouldConfirmOnSave?: boolean;
}

export const EntryEditForm = ({
  entry,
  testIdSuffix,
  editTitle,
  isLoading,
  onTitleChange,
  onEditorChange,
  onSave,
  onCancel,
  onRecurrence,
  shouldConfirmOnSave = false,
}: EntryEditFormProps) => {
  const { t } = useTranslation('homeworks');
  const [isConfirmSaveOpen, setIsConfirmSaveOpen] = useState(false);

  const handleSave = () => {
    if (shouldConfirmOnSave) {
      setIsConfirmSaveOpen(true);
      return;
    }
    onSave();
  };

  const handleConfirmSave = () => {
    setIsConfirmSaveOpen(false);
    onSave();
  };

  return (
    <>
      <div className="homework-entry-subject">
        <FormControl
          className="homework-entry-title-field"
          id={`entry-title-${testIdSuffix}`}
        >
          <Input
            type="text"
            size="md"
            value={editTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={t('homeworks.entry.title.placeholder')}
            data-testid={`homeworks-input-title-${testIdSuffix}`}
            autoFocus
            noValidationIcon
          />
        </FormControl>
      </div>
      <div className="homework-entry-content">
        <Flex direction="column" gap="8">
          <div
            className="homework-entry-editor"
            data-testid={`homeworks-input-value-${testIdSuffix}`}
          >
            <Editor
              content={entry.value || ''}
              mode="edit"
              variant="outline"
              placeholder={t('homeworks.entry.content.placeholder')}
              onContentChange={({ editor }: { editor: EditorInstance }) =>
                onEditorChange(editor.isEmpty ? '' : editor.getHTML())
              }
            />
          </div>
          <Flex gap="8">
            <Button
              color="primary"
              variant="filled"
              onClick={handleSave}
              disabled={isLoading}
              data-testid={`homeworks-button-save-${testIdSuffix}`}
            >
              {t('validate')}
            </Button>
            <Button
              color="tertiary"
              variant="ghost"
              onClick={onCancel}
              disabled={isLoading}
              data-testid={`homeworks-button-cancel-${testIdSuffix}`}
            >
              {t('cancel')}
            </Button>
            <Button
              color="tertiary"
              variant="ghost"
              leftIcon={<IconRefresh />}
              onClick={onRecurrence}
              disabled={isLoading}
              data-testid={`homeworks-button-recurrence-edit-${testIdSuffix}`}
            >
              {t('homeworks.recurrence.configure')}
            </Button>
          </Flex>
        </Flex>
      </div>
      {isConfirmSaveOpen && (
        <ConfirmSaveModal
          isOpen={isConfirmSaveOpen}
          handleCancel={() => setIsConfirmSaveOpen(false)}
          handleSave={handleConfirmSave}
        />
      )}
    </>
  );
};
