import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// ---------------------------------------------------------------------------
// A small in-memory stand-in for the Supabase client
// ---------------------------------------------------------------------------
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = { profiles: [], medical_profiles: [], pregnancies: [], app_state: [], data_requests: [], emergency_contacts: [] };
const calls: { table: string; op: string; payload?: unknown }[] = [];
let session: { user: { id: string; email: string; last_sign_in_at?: string } } | null = null;
let signInError: { message: string } | null = null;
const signIns: string[] = [];
let signUpGivesSession = true;
let signUpError: { message: string } | null = null;
let meta: Record<string, unknown> = {};
const rpcCalls: { fn: string; args?: unknown }[] = [];
let sharedView: Record<string, unknown> | null = null;
let myLink: Record<string, unknown> | null = null;

function query(table: string) {
  const filters: [string, unknown][] = [];
  let op = 'select';
  let payload: Row | null = null;
  const rows = () => db[table].filter((r) => filters.every(([k, v]) => (v && typeof v === 'object' && 'in' in v ? (v as { in: unknown[] }).in.includes(r[k]) : r[k] === v)));
  const run = () => {
    if (op === 'update') { rows().forEach((r) => Object.assign(r, payload)); return rows(); }
    if (op === 'delete') { const gone = rows(); db[table] = db[table].filter((r) => !gone.includes(r)); return gone; }
    if (op === 'upsert' && Array.isArray(payload)) {
      return (payload as Row[]).map((p) => {
        const existing = db[table].find((r) => r.id === p.id);
        if (existing) Object.assign(existing, p); else db[table].push({ ...p });
        return existing ?? p;
      });
    }
    if (op === 'insert' || op === 'upsert') {
      const key = table === 'profiles' ? 'id' : table === 'pregnancies' || table === 'data_requests' ? 'id' : 'user_id';
      const existing = payload && db[table].find((r) => r[key] && r[key] === payload![key]);
      const row = { id: `id-${db[table].length + 1}`, status: table === 'pregnancies' ? 'active' : undefined, ...payload };
      if (existing && op === 'upsert') Object.assign(existing, payload); else db[table].push(row);
      return [existing ?? row];
    }
    return rows();
  };
  const api = {
    select: () => api,
    eq: (k: string, v: unknown) => { filters.push([k, v]); return api; },
    order: () => api,
    in: (k: string, vs: unknown[]) => { filters.push([k, { in: vs }]); return api; },
    delete: () => { op = 'delete'; calls.push({ table, op }); return api; },
    limit: () => api,
    update: (p: Row) => { op = 'update'; payload = p; calls.push({ table, op, payload: p }); return api; },
    insert: (p: Row) => { op = 'insert'; payload = p; calls.push({ table, op, payload: p }); return api; },
    upsert: (p: Row) => { op = 'upsert'; payload = p; calls.push({ table, op, payload: p }); return api; },
    maybeSingle: () => Promise.resolve({ data: run()[0] ?? null, error: null }),
    single: () => Promise.resolve({ data: run()[0] ?? null, error: null }),
    then: (res: (v: { data: Row[]; error: null }) => void) => Promise.resolve({ data: run(), error: null }).then(res),
  };
  return api;
}

const signUps: unknown[] = vi.hoisted(() => []);
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (t: string) => query(t),
    auth: {
      getSession: () => Promise.resolve({ data: { session } }),
      getUser: () => Promise.resolve({ data: { user: session?.user ?? null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
      signInWithPassword: ({ email }: { email: string }) => {
        signIns.push(email);
        if (signInError) return Promise.resolve({ data: { user: null, session: null }, error: signInError });
        session = { user: { id: 'u1', email, last_sign_in_at: new Date().toISOString(), user_metadata: meta } as never };
        return Promise.resolve({ data: { user: session.user, session }, error: null });
      },
      signUp: (args: unknown) => { if (signUpError) return Promise.resolve({ data: { user: null, session: null }, error: signUpError }); signUps.push(args); return Promise.resolve({ data: { user: { id: 'u2' }, session: signUpGivesSession ? { user: { id: 'u2' } } : null }, error: null }); },
      signOut: () => { session = null; return Promise.resolve({ error: null }); },
      resetPasswordForEmail: () => Promise.resolve({ error: null }),
      updateUser: (u: { data?: Record<string, unknown> }) => { if (u?.data) meta = { ...meta, ...u.data }; return Promise.resolve({ error: null }); },
    },
    rpc: (fn: string, args?: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      if (fn === 'partner_shared_view') return Promise.resolve({ data: sharedView ? [sharedView] : [], error: null });
      if (fn === 'my_partner_link') return Promise.resolve({ data: myLink ? [myLink] : [], error: null });
      if (fn === 'create_partner_invite') {
        myLink = { code: 'K7P4MX', expires_at: new Date(Date.now() + 7 * 86400000).toISOString(), accepted_at: null, partner_first_name: '', relationship: null };
        return Promise.resolve({ data: [{ code: 'K7P4MX', expires_at: myLink.expires_at }], error: null });
      }
      if (fn === 'redeem_partner_invite') {
        if (args?.p_code !== 'K7P4MX') return Promise.resolve({ data: null, error: { message: 'invalid_code' } });
        sharedView = { mother_first_name: 'Amina', journey: 'preg', sharing: true, due_date: new Date(Date.now() + 112 * 86400000).toISOString().slice(0, 10), doctor_due_date: null, status: 'active', outcome_date: null, baby_nickname: null, relationship: args?.p_relationship, linked_at: new Date().toISOString() };
        return Promise.resolve({ data: null, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    },
    functions: { invoke: () => Promise.resolve({ error: null }) },
  },
}));

import Index from '@/pages/Index';
import { CONSENT_VERSION, pregnancyFromRow, friendlyError, authEmailFor, isHiddenEmail, displayLogin } from './account';

const iso = (d: Date) => d.toISOString().slice(0, 10);
const consented = { consent_version: CONSENT_VERSION, consent_terms_at: '2026-11-01T00:00:00Z', consent_health_data_at: '2026-11-01T00:00:00Z' };

beforeEach(() => {
  for (const k of Object.keys(db)) db[k] = [];
  calls.length = 0;
  signUps.length = 0;
  session = null;
  signInError = null;
  meta = {};
  rpcCalls.length = 0;
  signIns.length = 0;
  signUpGivesSession = true;
  signUpError = null;
  sharedView = null;
  myLink = null;
  window.localStorage.clear();
  Element.prototype.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

describe('pregnancy dating', () => {
  it('works out the week from the due date, and the doctor’s date wins', () => {
    const due = new Date(Date.now() + 112 * 86400000);
    const p = pregnancyFromRow({ id: 'p', user_id: 'u', due_date: iso(due), doctor_due_date: null } as never);
    expect(p.currentWeek).toBe(24);
    expect(p.trimester).toBe(2);
    const doctor = new Date(Date.now() + 70 * 86400000);
    const q = pregnancyFromRow({ id: 'p', user_id: 'u', due_date: iso(due), doctor_due_date: iso(doctor) } as never);
    expect(q.currentWeek).toBe(30);
    expect(q.trimester).toBe(3);
  });

  it('explains sign-up failures instead of a vague message', () => {
    const confirm = /Auto-confirm email/;
    expect(friendlyError({ message: 'Error sending confirmation email' })).toMatch(confirm);
    expect(friendlyError({ message: 'Email address "paul@users.neema.invalid" is invalid', code: 'email_address_invalid' })).toMatch(confirm);
    expect(friendlyError({ message: 'Database error saving new user' })).toMatch(/problem on our side/);
    expect(friendlyError({ message: 'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, 0123456789' })).toMatch(/letters, numbers and a symbol/);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(friendlyError({ message: 'Something odd', status: 500 })).toBe('Something went wrong. Please try again. (Details: 500 · Something odd)');
    expect(friendlyError(undefined)).toBe('Something went wrong. Please try again.');
  });

  it('hides the team-inbox address behind each username', () => {
    expect(authEmailFor(' Paul.F ')).toBe('appneema+u.paul.f@gmail.com');
    expect(isHiddenEmail('appneema+u.paul.f@gmail.com')).toBe(true);
    expect(isHiddenEmail('old@users.neema.invalid')).toBe(true);
    expect(isHiddenEmail('appneema@gmail.com')).toBe(false);
    expect(isHiddenEmail('amina@example.com')).toBe(false);
    expect(displayLogin({ email: 'appneema+u.paul.f@gmail.com' })).toBe('paul.f');
    expect(displayLogin({ email: 'amina@example.com' })).toBe('amina@example.com');
    expect(friendlyError({ message: 'This email address is not allowed. Placeholder, reserved, or mistyped domain such as example.com or gmai.com cannot receive email.' })).toMatch(/problem on our side/);
  });

  it('tells the two rate limits apart', () => {
    expect(friendlyError({ message: 'email rate limit exceeded', code: 'over_email_send_rate_limit', status: 429 })).toMatch(/Auto-confirm email/);
    expect(friendlyError({ message: 'Request rate limit reached', code: 'over_request_rate_limit', status: 429 })).toMatch(/from this network/);
    expect(friendlyError({ message: 'Too many requests' })).toMatch(/wait a few minutes/);
  });

  it('gives plain error messages', () => {
    expect(friendlyError({ message: 'Invalid login credentials' })).toMatch(/don’t match/);
    expect(friendlyError({ message: 'Failed to fetch' })).toMatch(/No connection/);
  });
});

describe('accounts', () => {
  it('shows the landing page when nobody is signed in', async () => {
    render(<Index />);
    expect(await screen.findByRole('heading', { name: /Care for every stage/ })).toBeInTheDocument();
  });

  it('reopens a signed-in mother straight into her app, with her saved settings', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina Nkeng', role: 'mother', language: 'en', journey: 'preg', discreet_mode: false, city: 'Akwa, Douala', ...consented });
    db.pregnancies.push({ id: 'p1', user_id: 'u1', status: 'active', due_date: iso(new Date(Date.now() + 112 * 86400000)), doctor_due_date: null });
    db.app_state.push({ user_id: 'u1', state: { water: 7 } });
    render(<Index />);
    expect(await screen.findByText('Week 24')).toBeInTheDocument();
    expect(screen.getByText(/Good afternoon, Amina|Good .*, Amina/)).toBeInTheDocument();
    expect(screen.getByText(/Akwa, Douala/)).toBeInTheDocument();
    expect(screen.getByText('7 of 11 cups')).toBeInTheDocument();
  });

  it('asks a new account for consent and saves it', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'preg', language: 'en', discreet_mode: false });
    render(<Index />);
    expect(await screen.findByRole('heading', { name: 'Your data, your choice' })).toBeInTheDocument();
    const agree = screen.getByRole('button', { name: 'Agree and continue' });
    expect(agree).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /accept Neema’s terms/ }));
    fireEvent.click(screen.getByRole('button', { name: /may store the health information/ }));
    fireEvent.click(agree);
    expect(await screen.findByRole('heading', { name: /When did your last period start/ })).toBeInTheDocument();
    const consent = calls.find((c) => c.table === 'profiles' && c.op === 'update');
    expect(consent?.payload).toMatchObject({ consent_version: CONSENT_VERSION, consent_sms: true, consent_partner_sharing: false });
    expect((consent?.payload as { consent_health_data_at: string | null }).consent_health_data_at).toEqual(expect.any(String));
  });

  it('gives a support person their own privacy page, without health-data consent', async () => {
    session = { user: { id: 'u1', email: 'appneema+u.paul@gmail.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'paul', role: 'partner', journey: 'preg', language: 'en', discreet_mode: false });
    render(<Index />);
    expect(await screen.findByRole('heading', { name: 'Her trust, your role' })).toBeInTheDocument();
    expect(screen.getByText('Privacy for support persons')).toBeInTheDocument();
    expect(screen.queryByText('Your data, your choice')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /may store the health information/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Share pregnancy updates/ })).not.toBeInTheDocument();
    expect(screen.getByText('Her notes, symptoms or health details')).toBeInTheDocument();
    expect(screen.getByText('Emergency alerts by SMS')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Read the privacy notice' }));
    expect(screen.getByText('What you can see of hers')).toBeInTheDocument();
    expect(screen.queryByText(/pregnancy dates, the health information you choose/)).not.toBeInTheDocument();
    const agree = screen.getByRole('button', { name: 'Agree and continue' });
    fireEvent.click(screen.getByRole('button', { name: /accept Neema’s terms/ }));
    expect(agree).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /keep what she shares private/ }));
    fireEvent.click(agree);
    await waitFor(() => expect(calls.find((c) => c.table === 'profiles' && c.op === 'update')).toBeTruthy());
    const consent = calls.find((c) => c.table === 'profiles' && c.op === 'update');
    expect(consent?.payload).toMatchObject({ consent_version: CONSENT_VERSION, consent_health_data_at: null, consent_partner_sharing: false, consent_sms: true });
  });

  it('saves the pregnancy, then offers the medical profile, then opens the app', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    render(<Index />);
    fireEvent.change(await screen.findByLabelText('I know how many weeks pregnant I am'), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));
    fireEvent.click(screen.getByRole('button', { name: /Start my journey/ }));
    expect(await screen.findByRole('heading', { name: 'A little about your health' })).toBeInTheDocument();
    expect(db.pregnancies).toHaveLength(1);
    expect(db.pregnancies[0]).toMatchObject({ user_id: 'u1', gestational_weeks_at_entry: 20 });
    fireEvent.click(screen.getByRole('radio', { name: 'O+' }));
    fireEvent.click(screen.getByRole('radio', { name: 'AS' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    expect(await screen.findByText('Week 20')).toBeInTheDocument();
    expect(db.medical_profiles[0]).toMatchObject({ user_id: 'u1', blood_group: 'O+', genotype: 'AS' });
  });

  it('saves setting changes to the account', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    db.pregnancies.push({ id: 'p1', user_id: 'u1', status: 'active', due_date: iso(new Date(Date.now() + 112 * 86400000)), doctor_due_date: null });
    render(<Index />);
    await screen.findByText('Week 24');
    fireEvent.click(screen.getByRole('button', { name: 'Open profile and settings' }));
    fireEvent.click(screen.getByRole('button', { name: /Discreet mode/ }));
    await waitFor(() => expect(db.profiles[0].discreet_mode).toBe(true), { timeout: 2000 });
  });

  it('shows a plain message when the password is wrong', async () => {
    signInError = { message: 'Invalid login credentials' };
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /I’m a mother/ }));
    fireEvent.click(screen.getByRole('button', { name: /I’m pregnant/ }));
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: ' Amina_N ' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrongpass' } });
    fireEvent.click(within(screen.getByRole('button', { name: 'Log in', hidden: false }).closest('form')!).getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/username and password don’t match/);
    expect(signIns).toEqual(['appneema+u.amina_n@gmail.com']);
  });

  const logInThrough = async (door: RegExp) => {
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: door }));
    if (door.source.includes('mother')) fireEvent.click(screen.getByRole('button', { name: /I’m pregnant/ }));
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'someone' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.click(within(screen.getByRole('button', { name: 'Log in', hidden: false }).closest('form')!).getByRole('button', { name: 'Log in' }));
  };

  it('turns a mother’s account away from the support-person log-in, and signs it out', async () => {
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    await logInThrough(/I’m a support person/);
    expect(screen.getByText('Support person’s account')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(/belongs to a mother’s account/);
    expect(session).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
  });

  it('turns a support person’s account away from the mother log-in, and signs it out', async () => {
    db.profiles.push({ id: 'u1', full_name: 'Paul', role: 'partner', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    await logInThrough(/I’m a mother/);
    expect(screen.getByText('Mother’s account')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(/belongs to a support person’s account/);
    expect(session).toBeNull();
  });

  it('lets a support person log in through their own door', async () => {
    db.profiles.push({ id: 'u1', full_name: 'Paul', role: 'partner', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    await logInThrough(/I’m a support person/);
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(session).not.toBeNull();
  });

  it('gives a support person their own short sign-up form, with her code instead of location questions', async () => {
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /I’m a support person/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }));
    expect(screen.getByRole('heading', { name: 'Join her on Neema' })).toBeInTheDocument();
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sample information/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Country')).not.toBeInTheDocument();
    expect(screen.queryByText('Where do you live?')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'Paul.F' } });
    fireEvent.change(screen.getByLabelText('Email (optional)'), { target: { value: 'paul@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.change(screen.getByLabelText('Her invite code (optional)'), { target: { value: 'k7p-4mx' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create my support account' }));
    expect(await screen.findByText('Choose how you are related to her.')).toBeInTheDocument();
    expect(signUps).toHaveLength(0);
    fireEvent.click(screen.getByRole('radio', { name: 'Husband or partner' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create my support account' }));
    await waitFor(() => expect(signUps).toHaveLength(1));
    const data = (signUps[0] as { options: { data: Record<string, unknown> } }).options.data;
    expect(data).toMatchObject({ full_name: 'paul.f', username: 'paul.f', contact_email: 'paul@example.com', role: 'partner', relationship: 'partner', invite_code: 'K7P4MX' });
    expect((signUps[0] as { email: string }).email).toBe('appneema+u.paul.f@gmail.com');
    expect(data).not.toHaveProperty('country');
  });

  it('asks a linked-up support person for her code, then shows her real pregnancy', async () => {
    db.profiles.push({ id: 'u1', full_name: 'Paul Fouda', role: 'partner', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    meta = { relationship: 'partner' };
    await logInThrough(/I’m a support person/);
    expect(await screen.findByRole('heading', { name: 'Welcome, Paul' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Her invite code'), { target: { value: 'ZZZZZZ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Link with her' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/didn’t work/);
    fireEvent.change(screen.getByLabelText('Her invite code'), { target: { value: 'k7p4mx' } });
    fireEvent.click(screen.getByRole('button', { name: 'Link with her' }));
    expect(await screen.findByText('Supporting Amina')).toBeInTheDocument();
    expect(screen.getByText('Week 24 of 40')).toBeInTheDocument();
    expect(rpcCalls.find((c) => c.fn === 'redeem_partner_invite' && (c.args as { p_code: string }).p_code === 'K7P4MX')).toMatchObject({ args: { p_relationship: 'partner' } });
    expect(screen.queryByText(/sample information/)).not.toBeInTheDocument();
  });

  it('uses the code a support person gave at sign-up on their first log-in', async () => {
    db.profiles.push({ id: 'u1', full_name: 'Paul Fouda', role: 'partner', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    meta = { relationship: 'sister', invite_code: 'K7P4MX' };
    await logInThrough(/I’m a support person/);
    expect(await screen.findByText(/Supporting Amina/)).toBeInTheDocument();
    expect(meta.invite_code).toBeNull();
  });

  it('lets a mother create an invite code from her profile', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina Nkeng', role: 'mother', language: 'en', journey: 'preg', discreet_mode: false, ...consented });
    db.pregnancies.push({ id: 'p1', user_id: 'u1', status: 'active', due_date: iso(new Date(Date.now() + 112 * 86400000)), doctor_due_date: null });
    render(<Index />);
    await screen.findByText('Week 24');
    fireEvent.click(screen.getByRole('button', { name: 'Open profile and settings' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create my invite code' }));
    expect(await screen.findByText('K7P4MX')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send the code' })).toBeInTheDocument();
  });

  it('lets a woman who is not pregnant go straight to family planning', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'I’m not pregnant right now' }));
    fireEvent.click(screen.getByRole('button', { name: 'I’m trying to get pregnant' }));
    expect(await screen.findByRole('heading', { name: 'Let’s find your fertile days' })).toBeInTheDocument();
    expect(db.profiles[0].journey).toBe('ttc');
  });

  it('asks a mother what brings her, then goes to sign-in with no guest option', async () => {
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /I’m a mother/ }));
    expect(screen.getByRole('heading', { name: 'What brings you to Neema?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /I want to avoid pregnancy/ }));
    expect(screen.getByText('Mother’s account')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /guest|sample information/i })).not.toBeInTheDocument();
  });

  it('asks a new mother for her baby’s birth date instead of pregnancy dates', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'pp', language: 'en', discreet_mode: false, ...consented });
    render(<Index />);
    const date = await screen.findByLabelText('Baby’s date of birth');
    const born = iso(new Date(Date.now() - 21 * 86400000));
    fireEvent.change(date, { target: { value: born } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }));
    expect(await screen.findByRole('heading', { name: 'A little about your health' })).toBeInTheDocument();
    expect(db.pregnancies[0]).toMatchObject({ user_id: 'u1', status: 'born', outcome_date: born });
  });

  it('reopens a mother after birth on her after-birth home', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'pp', language: 'en', discreet_mode: false, ...consented });
    db.pregnancies.push({ id: 'p1', user_id: 'u1', status: 'born', due_date: iso(new Date(Date.now() - 21 * 86400000)), outcome_date: iso(new Date(Date.now() - 21 * 86400000)), doctor_due_date: null });
    render(<Index />);
    expect(await screen.findByText('3 weeks after birth')).toBeInTheDocument();
  });

  it('loads her saved contacts and saves changes to the contacts table', async () => {
    session = { user: { id: 'u1', email: 'amina@example.com', last_sign_in_at: new Date().toISOString() } };
    db.profiles.push({ id: 'u1', full_name: 'Amina', role: 'mother', journey: 'preg', language: 'en', discreet_mode: false, ...consented });
    db.pregnancies.push({ id: 'p1', user_id: 'u1', status: 'active', due_date: iso(new Date(Date.now() + 112 * 86400000)), doctor_due_date: null });
    db.emergency_contacts.push({ id: 'c1', user_id: 'u1', name: 'Paul', relationship: 'Partner', phone: '+237677123456', alert_by_sms: true, position: 0 });
    render(<Index />);
    await screen.findByText('Week 24');
    fireEvent.click(screen.getByRole('button', { name: 'Open profile and settings' }));
    expect(screen.getByText('Partner · +237 6 77 12 34 56')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add a contact' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Rose' } });
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '699 00 01 11' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(db.emergency_contacts).toHaveLength(2), { timeout: 2000 });
    expect(db.emergency_contacts[1]).toMatchObject({ user_id: 'u1', name: 'Rose', phone: '+237699000111', position: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'Edit Paul' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove this contact' }));
    fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(db.emergency_contacts.map((c) => c.name)).toEqual(['Rose']), { timeout: 2000 });
  });
  it('asks for country and region at sign-up and saves them with the account', async () => {
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /I’m a mother/ }));
    fireEvent.click(screen.getByRole('button', { name: /I want to avoid pregnancy/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }));
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'awa b' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    expect(screen.getByLabelText('Country')).toHaveValue('Cameroon');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use only letters, numbers, dots or underscores, with no spaces.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'awa_b' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Choose your region.')).toBeInTheDocument();
    expect(signUps).toHaveLength(0);
    expect(within(screen.getByLabelText('Region')).getAllByRole('option').length).toBe(11);
    fireEvent.change(screen.getByLabelText('Region'), { target: { value: 'Far North' } });
    fireEvent.change(screen.getByLabelText('Town and neighbourhood (optional)'), { target: { value: 'Maroua' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(signUps).toHaveLength(1));
    const meta = (signUps[0] as { options: { data: Record<string, string> } }).options.data;
    expect(meta).toMatchObject({ country: 'Cameroon', region: 'Far North', city: 'Maroua', journey: 'avoid', username: 'awa_b', full_name: 'awa_b' });
    expect(screen.queryByLabelText(/Full name/)).not.toBeInTheDocument();
    expect(meta).not.toHaveProperty('contact_email');
    expect((signUps[0] as { email: string }).email).toBe('appneema+u.awa_b@gmail.com');
  });

  const openPartnerSignup = async () => {
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /I’m a support person/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Friend' }));
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'paul' } });
  };

  it('warns about a leaked password while typing, before the support person submits', async () => {
    const { createHash } = await import('node:crypto');
    const hash = createHash('sha1').update('password1').digest('hex').toUpperCase();
    const fetchMock = vi.fn(async (url: string) => new Response(url.endsWith(hash.slice(0, 5)) ? `${hash.slice(5)}:2413945\r\nABC:0` : '', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await openPartnerSignup();
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password1' } });
    expect(await screen.findByText('This password is on a list of leaked passwords.', {}, { timeout: 2000 })).toBeInTheDocument();
    // Only the first 5 characters of the hash ever leave the phone.
    expect(fetchMock.mock.calls[0][0]).toBe(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`);
    fireEvent.click(screen.getByRole('button', { name: 'Create my support account' }));
    expect(await screen.findByText(/appeared in a data breach/)).toBeInTheDocument();
    expect(signUps).toHaveLength(0);
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'mango-river-27' } });
    expect(await screen.findByText('Good: this password isn’t on the leaked list.', {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it('shows the server’s leaked-password refusal on the password box', async () => {
    signUpError = { message: 'Password is known to be weak and easy to guess, please choose a different one.' };
    await openPartnerSignup();
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create my support account' }));
    expect(await screen.findByText(/appeared in a data breach/)).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(screen.getByLabelText('Password')).toHaveFocus());
  });

  it('explains clearly when email confirmation would block a username account', async () => {
    signUpGivesSession = false;
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /I’m a support person/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Friend' }));
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'paul' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create my support account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Auto-confirm email/);
  });

  it('points Forgot password to Contact us, since usernames have no inbox', async () => {
    render(<Index />);
    fireEvent.click(await screen.findByRole('button', { name: 'Start free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /I’m a support person/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    fireEvent.click(screen.getByRole('button', { name: 'Contact us' }));
    expect(await screen.findByLabelText(/Email/)).toBeInTheDocument();
  });
});
