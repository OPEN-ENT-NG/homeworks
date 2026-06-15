import { useTranslation } from 'react-i18next';
import type { Notebook } from '~/models';

interface NotebookMetadataProps {
  notebook: Notebook;
  modifiedLabel: string;
}

export const NotebookMetadata = ({
  notebook,
  modifiedLabel,
}: NotebookMetadataProps) => {
  const { t } = useTranslation('homeworks');
  return (
    <div className="notebook-metadata" data-testid="homeworks-metadata">
      {notebook.owner && (
        <em>
          {t('homeworks.notebook.of')}{' '}
          <a
            className="notebook-owner-link"
            href={`/userbook/annuaire#${notebook.owner.userId}`}
          >
            {notebook.owner.displayName}
          </a>
          {modifiedLabel && (
            <>
              . {t('homeworks.last.modified')} {modifiedLabel}.
            </>
          )}
        </em>
      )}
    </div>
  );
};
