import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ui } from '../src/content/uz/ui';
import { JourneySteps } from '../src/ui/JourneySteps';

describe('bosqichlar chizig‘i', () => {
  it('joriy bosqich belgilangan, faqat o‘tilgan bosqichga qaytish mumkin', async () => {
    const back = vi.fn();
    const forward = vi.fn();
    render(<JourneySteps current={2} onStep={{ 1: back, 3: forward }} />);
    const items = within(screen.getByRole('navigation', { name: ui.journey.label })).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    await userEvent.setup().click(buttons[0]!);
    expect(back).toHaveBeenCalledTimes(1);
    expect(forward).not.toHaveBeenCalled();
  });

  it('ixcham ko‘rinish bosqich nomini va o‘rnini aytadi', () => {
    render(<JourneySteps current={3} compact />);
    expect(screen.getByRole('img', { name: /3 \/ 4, Amalda sinang/ })).toBeInTheDocument();
  });
});
