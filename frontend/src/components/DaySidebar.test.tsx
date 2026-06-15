import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '~/mocks/setup';
import { DaySidebar } from './DaySidebar';
import userEvent from '@testing-library/user-event';

describe('DaySidebar', () => {
  const defaultProps = {
    onDayClick: vi.fn(),
  };

  it('should render 6 day tabs', async () => {
    render(<DaySidebar {...defaultProps} />);

    const tabs = screen.getAllByRole('button');
    expect(tabs).toHaveLength(6);
    expect(await screen.findByText('Lundi')).toBeInTheDocument();
    expect(await screen.findByText('Samedi')).toBeInTheDocument();
  });

  it('should call onDayClick when a tab is clicked', async () => {
    const user = userEvent.setup();
    const onDayClick = vi.fn();
    render(<DaySidebar {...defaultProps} onDayClick={onDayClick} />);

    await user.click(await screen.findByText('Mercredi'));
    expect(onDayClick).toHaveBeenCalledWith('wednesday');
  });
});
