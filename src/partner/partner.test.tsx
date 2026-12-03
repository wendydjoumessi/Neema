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

  const openReady = () => fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Be ready' }));

  it('lets them add a step to the plan, with the week, and keeps it after a reload', () => {
    const { unmount } = renderApp();
    openReady();
    fireEvent.click(screen.getByRole('button', { name: 'Add a step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Write something first.');
    fireEvent.change(screen.getByLabelText('Step'), { target: { value: '  Buy a mama kit  ' } });
    fireEvent.change(screen.getByLabelText('By week'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('button', { name: /Buy a mama kit/ })).toHaveTextContent('Week 30');
    expect(screen.getByRole('heading', { name: '0 of 9 ready' })).toBeInTheDocument();
    unmount();
    renderApp();
    openReady();
    expect(screen.getByRole('button', { name: /Buy a mama kit/ })).toBeInTheDocument();
  });

  it('lets them edit and delete steps, with Undo', () => {
    renderApp();
    openReady();
    fireEvent.click(screen.getByRole('button', { name: /Edit plan/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit “Go with her to an antenatal visit”' }));
    fireEvent.change(screen.getByLabelText('Step'), { target: { value: 'Go with her to the 20-week scan' } });
    fireEvent.change(screen.getByLabelText('By week'), { target: { value: '21' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Go with her to the 20-week scan')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete “Pack the hospital bag together”' }));
    expect(screen.queryByText('Pack the hospital bag together')).not.toBeInTheDocument();
    expect(screen.getByText('Deleted “Pack the hospital bag together”')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '0 of 7 ready' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Pack the hospital bag together')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '0 of 8 ready' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Edit plan/ }));
    expect(screen.getByRole('button', { name: /Go with her to the 20-week scan/ })).toHaveTextContent('Week 21');
  });

  it('shows Today’s next steps from their own edited plan', () => {
    const { unmount } = renderApp();
    openReady();
    fireEvent.click(screen.getByRole('button', { name: /Edit plan/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete “Go with her to an antenatal visit”' }));
    unmount();
    renderApp();
    expect(screen.queryByText('Go with her to an antenatal visit')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Learn the danger signs/ })).toBeInTheDocument();
  });

  it('lets them add, rename and delete hospital-bag items', () => {
    renderApp();
    openReady();
    fireEvent.click(screen.getByRole('button', { name: /Hospital bag/ }));
    const before = screen.getByRole('button', { name: /Hospital bag/ }).textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Add an item' }));
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Torch and batteries' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('button', { name: 'Torch and batteries' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Hospital bag/ }).textContent).not.toBe(before);
    fireEvent.click(screen.getByRole('button', { name: /Edit list/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit “Torch and batteries”' }));
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Torch' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete “Torch”' }));
    expect(screen.queryByText('Torch')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Hospital bag/ }).textContent).toBe(before);
  });

  it('opens WhatsApp to message her, asking for her number only once', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { unmount } = renderApp();
    fireEvent.click(screen.getByRole('button', { name: /Message her/ }));
    fireEvent.change(screen.getByLabelText('Her WhatsApp number'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save and open WhatsApp' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Enter her WhatsApp number/);
    expect(screen.getByRole('link', { name: 'Choose her in WhatsApp instead' }).getAttribute('href')).toMatch(/^https:\/\/wa\.me\/\?text=Thinking/);
    fireEvent.change(screen.getByLabelText('Her WhatsApp number'), { target: { value: '6 77 12 34 56' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save and open WhatsApp' }));
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/wa\.me\/237677123456\?text=Thinking%20of%20you/), '_blank', 'noopener');
    expect(screen.getByText(/Her WhatsApp: \+237 6 77 12 34 56/)).toBeInTheDocument();
    unmount();
    renderApp();
    const link = screen.getByRole('link', { name: /Message her/ });
    expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/237677123456\?text=/);
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.queryByText(/sms:/)).not.toBeInTheDocument();
  });
});

describe('WhatsApp numbers', () => {
  it('turns what people type into a wa.me number', async () => {
    const { normalizeWhatsApp, formatWhatsApp } = await import('./whatsapp');
    expect(normalizeWhatsApp('6 77 12 34 56')).toBe('237677123456');
    expect(normalizeWhatsApp('+237 677-12-34-56')).toBe('237677123456');
    expect(normalizeWhatsApp('00237677123456')).toBe('237677123456');
    expect(normalizeWhatsApp('+33 6 12 34 56 78')).toBe('33612345678');
    expect(normalizeWhatsApp('12')).toBeNull();
    expect(normalizeWhatsApp('abc')).toBeNull();
    expect(formatWhatsApp('237677123456')).toBe('+237 6 77 12 34 56');
  });
});
