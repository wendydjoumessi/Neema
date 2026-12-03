import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PartnerApp } from './PartnerApp';
import type { PregnancyData, User } from '@/types/pregnancy';

const user: User = { id: 'p1', name: 'Paul Fouda', email: '', username: 'paul.f', role: 'partner' };
const pregnancy: PregnancyData = { id: 'shared', userId: 'm1', currentWeek: 24, trimester: 2, startDate: new Date(), dueDate: new Date(Date.now() + 112 * 86400000) };

const renderApp = (props: Partial<Parameters<typeof PartnerApp>[0]> = {}) => render(
  <PartnerApp user={user} pregnancy={pregnancy} motherName="Amina" relationship="partner" signedIn
    onEnterCode={vi.fn()} onEndLink={vi.fn(async () => undefined)} onLogout={vi.fn()} {...props} />,
);

describe('support-person app', () => {
  beforeEach(() => { window.localStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });

  it('has four evenly spaced tabs and a personal Today screen', () => {
    renderApp();
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('button').map((b) => b.textContent)).toEqual(['Today', 'Week', 'Be ready', 'Profile']);
    expect(nav.style.gridTemplateColumns).toBe('repeat(4, minmax(0, 1fr))');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/, Paul$/);
    expect(screen.getByText('Supporting Amina')).toBeInTheDocument();
    expect(screen.getByText('Week 24 of 40')).toBeInTheDocument();
    expect(screen.queryByText(/sample information/)).not.toBeInTheDocument();
  });

  it('keeps one plan: ticking a task on Today shows on Be ready, and survives a reload', () => {
    const { unmount } = renderApp();
    fireEvent.click(screen.getByRole('button', { name: /Go with her to an antenatal visit/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Be ready' }));
    expect(screen.getByRole('heading', { name: '1 of 8 ready' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Go with her to an antenatal visit/ })).toHaveAttribute('aria-pressed', 'true');
    unmount();
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Be ready' }));
    expect(screen.getByRole('heading', { name: '1 of 8 ready' })).toBeInTheDocument();
  });

  it('marks today’s way to help as done', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText('Done today. Thank you!')).toBeInTheDocument();
  });

  it('opens the danger signs from Today, written for the support person', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Danger signs' }));
    expect(screen.getByRole('heading', { name: /Go to the maternity unit now if/ })).toBeInTheDocument();
    expect(screen.getByText(/Her waters break/)).toBeInTheDocument();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('saves the birth savings and shows progress', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Be ready' }));
    fireEvent.click(screen.getByRole('button', { name: /Birth savings/ }));
    fireEvent.change(screen.getByLabelText('Saved (FCFA)'), { target: { value: '15000' } });
    expect(screen.getByRole('button', { name: /Birth savings/ })).toHaveTextContent('15 000 FCFA of 50 000 FCFA');
  });

  it('shows how to help this week first on the Week tab', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Week' }));
    expect(screen.getByRole('heading', { name: 'How you can help this week' })).toBeInTheDocument();
    expect(screen.queryByText('Your body')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Her body' }));
    expect(screen.getByRole('heading', { name: 'What is changing for her' })).toBeInTheDocument();
  });

  it('shows who they support on Profile, with the username and no hidden address', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Profile' }));
    expect(screen.getByText('@paul.f')).toBeInTheDocument();
    expect(screen.getByText('Husband or partner')).toBeInTheDocument();
    expect(screen.getByText('Linked')).toBeInTheDocument();
    expect(screen.queryByText(/appneema|neema\.invalid/)).not.toBeInTheDocument();
  });
});
