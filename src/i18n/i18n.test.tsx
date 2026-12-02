import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLanguage, tr } from './index';
import { FR, FR_TEMPLATES } from './fr';
import { NeemaApp } from '@/neema/NeemaApp';
import { findDangerSign } from '@/neema/safety';
import type { PregnancyData, User } from '@/types/pregnancy';

const user: User = { id: 'u1', name: 'Amina Nkeng', email: 'amina@example.com', role: 'mother' };
const pregnancy: PregnancyData = { id: 'p1', userId: 'u1', currentWeek: 24, trimester: 2, startDate: new Date(), dueDate: new Date(Date.now() + 112 * 86400000) };

describe('French translation', () => {
  beforeEach(() => { window.localStorage.clear(); Element.prototype.scrollTo = vi.fn(); Element.prototype.scrollIntoView = vi.fn(); });
  afterEach(() => setLanguage('en'));

  it('translates exact text, keeps spacing, and fills templates in any order', () => {
    setLanguage('fr');
    expect(tr('Ask Neema')).toBe('Demandez à Neema');
    expect(tr(' Back')).toBe(' Retour');
    expect(tr('Week 24')).toBe('Semaine 24');
    expect(tr('About the size of an ear of corn')).toBe('Environ la taille d’un épi de maïs');
    expect(tr(42)).toBe(42);
    setLanguage('en');
    expect(tr('Ask Neema')).toBe('Ask Neema');
  });

  it('keeps the same placeholders in every template', () => {
    for (const [src, out] of Object.entries(FR_TEMPLATES)) {
      const slots = (x: string) => [...x.matchAll(/\{\d\}/g)].map((m) => m[0]).sort().join();
      expect(slots(out), src).toBe(slots(src));
    }
    expect(Object.keys(FR).length).toBeGreaterThan(2000);
  });

  it('shows the app in French, with an evenly spaced tab bar', () => {
    setLanguage('fr');
    window.localStorage.setItem('neema:journey', JSON.stringify('avoid'));
    render(<NeemaApp user={user} pregnancy={pregnancy} onLogout={vi.fn()} extras={[]} />);
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    const tabs = within(nav).getAllByRole('button');
    expect(tabs.map((b) => b.textContent)).toEqual(['Accueil', 'Demander', 'Méthodes']);
    expect(nav.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    fireEvent.click(tabs[2]);
    expect(screen.getByRole('heading', { name: 'Aucun aliment n’empêche une grossesse' })).toBeInTheDocument();
  });

  it('recognises danger signs written in French', () => {
    expect(findDangerSign('je saigne depuis ce matin')).toBeTruthy();
    expect(findDangerSign('mon bébé ne bouge plus')).toBeTruthy();
    expect(findDangerSign('j’ai la vision floue')).toBeTruthy();
    expect(findDangerSign('j’ai du mal à respirer')).toBeTruthy();
  });
});
