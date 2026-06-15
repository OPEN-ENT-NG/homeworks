import type { CSSProperties, ReactNode } from 'react';
import type { WeekdayName } from '~/models';
import notebookBg from '~/assets/img/homeworks_notebook.png';

interface NotebookLayoutProps {
  /** Content to display inside the notebook */
  children: ReactNode;
  /** Active day for coloring the borders */
  activeDay?: WeekdayName | null;
}

export const NotebookLayout = ({
  children,
  activeDay,
}: NotebookLayoutProps) => {
  const borderColor = activeDay ? `var(--hw-${activeDay})` : 'var(--hw-border)';

  const style: CSSProperties = {
    '--notebook-bg': `url(${notebookBg})`,
    '--notebook-border-color': borderColor,
  } as CSSProperties;

  return (
    <div
      className="notebook-book"
      style={style}
      data-testid="homeworks-notebook-book"
    >
      {children}
    </div>
  );
};
