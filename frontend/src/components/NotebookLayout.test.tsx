import { describe, expect, it } from 'vitest';
import { render, screen } from '~/mocks/setup';
import { NotebookLayout } from './NotebookLayout';

describe('NotebookLayout', () => {
  it('should render children content', () => {
    render(
      <NotebookLayout>
        <span>Test content</span>
      </NotebookLayout>,
    );

    expect(screen.getByText('Test content')).toBeInTheDocument();
  });

  it('should apply day color to borders when activeDay is set', () => {
    render(
      <NotebookLayout activeDay="monday">
        <span>Content</span>
      </NotebookLayout>,
    );

    const book = screen.getByTestId('homeworks-notebook-book');
    // The component drives the border color through a CSS custom property
    expect(book.style.getPropertyValue('--notebook-border-color')).toBe(
      'var(--hw-monday)',
    );
  });
});
