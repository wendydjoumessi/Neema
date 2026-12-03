import type { EmergencyContact } from '@/neema/contacts';
import { supabase } from '@/integrations/supabase/client';
import type { Json, Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import type { PregnancyData } from '@/types/pregnancy';
import { emergencyContactSchema, inviteCodeSchema, partnerSignupSchema, pregnancySetupSchema, signupSchema, type Relationship } from './form-validation';

export type Profile = Tables<'profiles'>;
export type MedicalProfile = Tables<'medical_profiles'>;
export type PregnancyRow = Tables<'pregnancies'>;
export type Role = 'mother' | 'partner';
export type Journey = 'ttc' | 'preg' | 'pp' | 'avoid';

/** Bump when the consent text changes, so people are asked again. */
export const CONSENT_VERSION = '2026-11';

export type Account = {
  profile: Profile | null;
  medical: MedicalProfile | null;
  pregnancy: PregnancyRow | null;
  /** The most recent birth, for mothers in the after-birth journey. */
  birth: PregnancyRow | null;
  appState: Record<string, unknown> | null;
  contacts: EmergencyContact[];
};

const DAY = 86_400_000;

/** Turn Supabase errors into short, plain messages for the sign-in screens. */
export function friendlyError(error: unknown): string {
  if (error instanceof ConfirmationRequiredError) {
    return 'Your account can’t be opened yet: Neema still asks for email confirmation. Ask the Neema team to turn on “Auto-confirm email”, then try again.';
  }
  if (error instanceof WrongRoleError) {
    return error.accountRole === 'mother'
      ? 'This username belongs to a mother’s account. Go back and choose “I’m a mother” to log in. A support person needs their own account: tap Sign up.'
      : 'This username belongs to a support person’s account. Go back and choose “I’m a support person” to log in. A mother needs her own account: tap Sign up.';
  }
  const msg = (error as { message?: string })?.message ?? '';
  if (/invalid_code/i.test(msg)) return 'That code didn’t work. Check it with her, or ask her to send a new one: codes last 7 days.';
  if (/already_linked/i.test(msg)) return 'You’re already linked. To link with someone else, stop sharing first in Profile.';
  if (/invalid login credentials/i.test(msg)) return 'That username and password don’t match. Check them and try again.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first: open the link we sent you.';
  if (/already registered|already exists/i.test(msg)) return 'That username is already taken. Choose another one, or log in if it’s yours.';
  // Auto-confirm is off: Supabase tries to email the account's hidden address and fails.
  if (/email address .* is invalid|email_address_invalid|sending (the )?confirmation|confirmation (email|mail)|error sending|send.*email|hook/i.test(msg)) return friendlyError(new ConfirmationRequiredError());
  if (/email address is not allowed|placeholder, reserved|mistyped domain/i.test(msg)) return 'We couldn’t create your account because of a problem on our side. Please try again in a few minutes.';
  if (/database error saving new user|unexpected_failure/i.test(msg)) return 'We couldn’t create your account because of a problem on our side. Please try again in a few minutes.';
  if (/signups? not allowed|signup.*disabled/i.test(msg)) return 'New accounts are switched off for Neema at the moment.';
  if (/password should contain|password.*(uppercase|lowercase|digit|symbol|character)/i.test(msg)) return 'Your password needs letters, numbers and a symbol. Try something like mango-river-27!';
  if (/pwned|leaked|compromised|breached|known.*weak/i.test(msg)) return 'This password has appeared in a data breach. Choose a different password you haven’t used before.';
  if (/password should be at least|weak password/i.test(msg)) return 'Choose a password with at least 6 characters.';
  const code = String((error as { code?: string })?.code ?? '');
  // Sign-up sent an email: Auto-confirm is off, and the shared email sender allows very few per hour.
  if (/email rate limit|over_email_send_rate_limit/i.test(`${msg} ${code}`)) {
    return 'Neema has sent too many emails this hour, so new accounts are paused. Ask the Neema team to turn on “Auto-confirm email” — then sign-up works straight away. Otherwise, try again in an hour.';
  }
  // Too many sign-ups or log-ins from this network (about 30 an hour).
  if (/request rate limit|over_request_rate_limit/i.test(`${msg} ${code}`)) {
    return 'Too many tries from this network. Please wait about an hour, or try from another network (for example mobile data).';
  }
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Please wait a few minutes and try again.';
  if (/failed to fetch|network/i.test(msg)) return 'No connection. Check your data or Wi-Fi and try again.';
  // Unknown: keep the plain message, but show the technical reason so it can be reported.
  console.error('[Neema] unexpected error', error);
  const errCode = (error as { code?: string; status?: number })?.code ?? (error as { status?: number })?.status;
  const detail = [errCode, msg].filter(Boolean).join(' · ').slice(0, 160);
  return detail ? `Something went wrong. Please try again. (Details: ${detail})` : 'Something went wrong. Please try again.';
}

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

/**
 * Accounts log in with a username, and email is optional. The auth server needs an email behind
 * every account, and Lovable Cloud refuses reserved or placeholder domains. So each username gets a
 * Gmail "plus" address on the Neema team's own inbox: appneema+u.<username>@gmail.com. It is unique
 * per username, accepted by the server, and any stray email lands with the Neema team, never a
 * stranger. The person's real email, if they gave one, is kept in the account details.
 */
export const TEAM_INBOX = 'appneema@gmail.com';
const [TEAM_LOCAL, TEAM_DOMAIN] = TEAM_INBOX.split('@');
const HIDDEN_PREFIX = `${TEAM_LOCAL}+u.`;
export const authEmailFor = (username: string) => `${HIDDEN_PREFIX}${username.trim().toLowerCase()}@${TEAM_DOMAIN}`;
/** The first, reserved-domain address Lovable refused: no account can exist on it, but never show one. */
const LEGACY_DOMAIN = 'users.neema.invalid';

/** True for the hidden address behind a username account (never shown to anyone). */
export function isHiddenEmail(email: string | null | undefined): boolean {
  const e = (email ?? '').toLowerCase();
  return (e.startsWith(HIDDEN_PREFIX) && e.endsWith(`@${TEAM_DOMAIN}`)) || e.endsWith(`@${LEGACY_DOMAIN}`);
}

/** What to show for an account: its username, or the email of an older email-only account. */
export function displayLogin(user: { email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined): string {
  const username = user?.user_metadata?.username as string | undefined;
  if (username) return username;
  const email = user?.email ?? '';
  if (!isHiddenEmail(email)) return email;
  const local = email.split('@')[0];
  return local.startsWith(HIDDEN_PREFIX) ? local.slice(HIDDEN_PREFIX.length) : local;
}

/** A username sign-up must get a session straight away: there is no inbox to confirm. */
export class ConfirmationRequiredError extends Error {
  constructor() { super('confirmation-required'); }
}

export async function signUp(input: { username: string; email: string; password: string; country: string; region: string; city: string; role: Role; journey?: Journey }) {
  const v = signupSchema.parse(input) as { username: string; email: string; password: string; country: string; region: string; city: string };
  const { data, error } = await supabase.auth.signUp({
    email: authEmailFor(v.username),
    password: v.password,
    options: {
      data: {
        full_name: v.username, username: v.username, ...(v.email ? { contact_email: v.email } : {}),
        role: input.role, journey: input.journey ?? 'preg',
        country: v.country, region: v.region, city: v.city,
      },
    },
  });
  if (error) throw error;
  if (!data.session) throw new ConfirmationRequiredError();
  return { user: data.user };
}

/** Support-person sign-up. Their code (if any) is kept with the account and used at first log-in. */
export async function signUpPartner(input: { relationship: Relationship; username: string; email: string; password: string; code: string }) {
  const v = partnerSignupSchema.parse(input) as { relationship: Relationship; username: string; email: string; password: string; code: string };
  const { data, error } = await supabase.auth.signUp({
    email: authEmailFor(v.username),
    password: v.password,
    options: {
      data: {
        full_name: v.username, username: v.username, ...(v.email ? { contact_email: v.email } : {}),
        role: 'partner', relationship: v.relationship, ...(v.code ? { invite_code: v.code } : {}),
      },
    },
  });
  if (error) throw error;
  if (!data.session) throw new ConfirmationRequiredError();
  return { user: data.user };
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  return data.user;
}

/** Thrown when someone logs in through the wrong door ("I'm a mother" vs "I'm a support person"). */
export class WrongRoleError extends Error {
  constructor(public accountRole: Role) { super(`wrong-role:${accountRole}`); }
}

/** The role an account was created with: from its profile, or the sign-up details if the profile has none. */
export async function accountRole(user: { id: string; user_metadata?: Record<string, unknown> }): Promise<Role | null> {
  const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  const role = (data?.role ?? user.user_metadata?.role) as string | null | undefined;
  return role === 'mother' || role === 'partner' ? role : null;
}

/**
 * Log in only if the account was made for the role the person chose.
 * A mother's account cannot open the support-person app, and the reverse.
 */
export async function signInAs(username: string, password: string, role: Role) {
  // Older accounts were made with an email address: still let them in with it.
  // Older accounts were made with an email address: still let them in with it.
  const user = await signIn(username.includes('@') ? username.trim() : authEmailFor(username), password);
  if (!user) return user;
  const actual = await accountRole(user);
  if (actual && actual !== role) {
    await supabase.auth.signOut();
    throw new WrongRoleError(actual);
  }
  return user;
}

/** People must sign in again once this long has passed since their last sign-in. */
export const MAX_SESSION_MS = DAY;

/** True when the last sign-in is older than MAX_SESSION_MS (or unknown). */
export function isSessionExpired(lastSignInAt: string | null | undefined, now = Date.now()): boolean {
  if (!lastSignInAt) return true;
  const t = Date.parse(lastSignInAt);
  return Number.isNaN(t) || now - t >= MAX_SESSION_MS;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
  if (error) throw error;
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Loading and saving
// ---------------------------------------------------------------------------

export async function loadAccount(userId: string): Promise<Account> {
  const [profile, medical, pregnancy, birth, state] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('medical_profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('pregnancies').select('*').eq('user_id', userId).eq('status', 'active').maybeSingle(),
    supabase.from('pregnancies').select('*').eq('user_id', userId).eq('status', 'born')
      .order('outcome_date', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('app_state').select('state').eq('user_id', userId).maybeSingle(),
  ]);
  const contacts = await supabase.from('emergency_contacts').select('*').eq('user_id', userId).order('position', { ascending: true });
  const err = profile.error || medical.error || pregnancy.error || birth.error || state.error;
  if (err) throw err;
  return {
    profile: profile.data,
    medical: medical.data,
    pregnancy: pregnancy.data,
    birth: birth.data,
    appState: (state.data?.state as Record<string, unknown> | undefined) ?? null,
    // Contacts are not essential to open the app: if they fail to load, start with none.
    contacts: (contacts.data ?? []).map((c) => ({ id: c.id, name: c.name, relationship: c.relationship, phone: c.phone, sms: c.alert_by_sms })),
  };
}

export async function saveProfile(userId: string, patch: TablesUpdate<'profiles'>) {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

export async function saveConsent(userId: string, choices: { sms: boolean; partnerSharing: boolean; healthData?: boolean }) {
  const now = new Date().toISOString();
  await saveProfile(userId, {
    consent_version: CONSENT_VERSION,
    consent_terms_at: now,
    // A support person enters no health information, so gives no health-data consent.
    consent_health_data_at: choices.healthData === false ? null : now,
    consent_sms: choices.sms,
    consent_partner_sharing: choices.partnerSharing,
  });
}

export async function saveMedicalProfile(userId: string, data: Omit<TablesInsert<'medical_profiles'>, 'user_id'>) {
  const { error } = await supabase.from('medical_profiles').upsert({ ...data, user_id: userId });
  if (error) throw error;
}

export async function savePregnancy(userId: string, p: PregnancyData, entry: { lastPeriodDate?: string; weeksAtEntry?: number }) {
  const validated = pregnancySetupSchema.parse({
    lastPeriodDate: entry.lastPeriodDate ?? '',
    gestationalWeeks: entry.weeksAtEntry === undefined ? '' : String(entry.weeksAtEntry),
    doctorDueDate: p.doctorDueDate ? toIsoDate(p.doctorDueDate) : '',
    babyName: p.babyName ?? '',
  });
  const row = {
    user_id: userId,
    last_period_date: entry.lastPeriodDate || null,
    gestational_weeks_at_entry: entry.weeksAtEntry ?? null,
    due_date: toIsoDate(p.dueDate),
    doctor_due_date: p.doctorDueDate ? toIsoDate(p.doctorDueDate) : null,
    baby_nickname: validated.babyName || null,
  };
  const existing = await supabase.from('pregnancies').select('id').eq('user_id', userId).eq('status', 'active').maybeSingle();
  if (existing.error) throw existing.error;
  const res = existing.data
    ? await supabase.from('pregnancies').update(row).eq('id', existing.data.id).select('*').single()
    : await supabase.from('pregnancies').insert(row).select('*').single();
  if (res.error) throw res.error;
  return res.data;
}

/** Record a birth: closes the active pregnancy if there is one, otherwise adds a new record. */
export async function saveBirth(userId: string, birthDate: string, nickname: string) {
  const existing = await supabase.from('pregnancies').select('id').eq('user_id', userId).eq('status', 'active').maybeSingle();
  if (existing.error) throw existing.error;
  const fields = { status: 'born' as const, outcome_date: birthDate, ...(nickname ? { baby_nickname: nickname } : {}) };
  const res = existing.data
    ? await supabase.from('pregnancies').update(fields).eq('id', existing.data.id).select('*').single()
    : await supabase.from('pregnancies').insert({ user_id: userId, due_date: birthDate, ...fields }).select('*').single();
  if (res.error) throw res.error;
  return res.data;
}

/** Replace her saved emergency contacts with this list (adds, edits, reorders and removes). */
export async function saveContacts(userId: string, input: EmergencyContact[]) {
  // Same rules as the form; anything invalid (e.g. an old device copy) is left out rather than failing the whole save.
  const list = input.flatMap((c) => {
    const r = emergencyContactSchema.safeParse(c);
    return r.success ? [{ ...(r.data as Omit<EmergencyContact, 'id'>), id: c.id }] : [];
  }).slice(0, 5);
  const existing = await supabase.from('emergency_contacts').select('id').eq('user_id', userId);
  if (existing.error) throw existing.error;
  const keep = new Set(list.map((c) => c.id));
  const gone = (existing.data ?? []).map((r) => r.id).filter((id) => !keep.has(id));
  if (gone.length) {
    const del = await supabase.from('emergency_contacts').delete().in('id', gone);
    if (del.error) throw del.error;
  }
  if (list.length) {
    const up = await supabase.from('emergency_contacts').upsert(
      list.map((c, i) => ({ id: c.id, user_id: userId, name: c.name, relationship: c.relationship, phone: c.phone, alert_by_sms: c.sms, position: i })),
    );
    if (up.error) throw up.error;
  }
}

export async function saveAppState(userId: string, state: Record<string, unknown>) {
  const { error } = await supabase.from('app_state').upsert({ user_id: userId, state: state as Json });
  if (error) throw error;
}

export async function requestDeletion(userId: string) {
  const { error } = await supabase.from('data_requests').insert({ user_id: userId, kind: 'delete' });
  if (error) throw error;
}

/** Download everything Neema holds about the user as a JSON file, and log the request. */
export async function exportMyData(userId: string) {
  const account = await loadAccount(userId);
  const all = await supabase.from('pregnancies').select('*').eq('user_id', userId);
  const blob = new Blob(
    [JSON.stringify({ exported_at: new Date().toISOString(), ...account, all_pregnancies: all.data ?? [] }, null, 2)],
    { type: 'application/json' },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `neema-my-data-${toIsoDate(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  await supabase.from('data_requests').insert({ user_id: userId, kind: 'export' });
}

// ---------------------------------------------------------------------------
// Pregnancy dating
// ---------------------------------------------------------------------------

export function toIsoDate(d: Date) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Current week and trimester from the due date (the doctor's date wins). Recomputed on every load. */
export function pregnancyFromRow(row: PregnancyRow): PregnancyData {
  const due = new Date((row.doctor_due_date ?? row.due_date) + 'T00:00:00');
  const start = new Date(due.getTime() - 280 * DAY);
  const days = Math.floor((Date.now() - start.getTime()) / DAY);
  const currentWeek = Math.min(42, Math.max(1, Math.floor(days / 7)));
  return {
    id: row.id,
    userId: row.user_id,
    startDate: start,
    dueDate: due,
    doctorDueDate: row.doctor_due_date ? new Date(row.doctor_due_date + 'T00:00:00') : undefined,
    currentWeek,
    trimester: currentWeek <= 13 ? 1 : currentWeek <= 27 ? 2 : 3,
    babyName: row.baby_nickname ?? undefined,
    birthDate: row.status === 'born' && row.outcome_date ? new Date(row.outcome_date + 'T00:00:00') : undefined,
  };
}

/** Stand-in for women who are planning a family and not pregnant. */
export function notPregnant(userId: string): PregnancyData {
  return { id: 'none', userId, startDate: new Date(), dueDate: new Date(Date.now() + 280 * DAY), currentWeek: 1, trimester: 1 };
}

// ---------------------------------------------------------------------------
// Support-person link (like Flo for Partners): she creates a code, they enter it
// ---------------------------------------------------------------------------

export type PartnerLink = { code: string; expiresAt: Date; linked: boolean; partnerName: string; relationship: string | null };
export type SharedView = {
  motherName: string; journey: Journey; sharing: boolean; relationship: string | null;
  pregnancy: PregnancyRow | null;
};

export async function createPartnerInvite(): Promise<{ code: string; expiresAt: Date }> {
  const { data, error } = await supabase.rpc('create_partner_invite');
  if (error) throw error;
  const row = data?.[0];
  if (!row) throw new Error('No code returned');
  return { code: row.code, expiresAt: new Date(row.expires_at) };
}

export async function loadMyPartnerLink(): Promise<PartnerLink | null> {
  const { data, error } = await supabase.rpc('my_partner_link');
  if (error) throw error;
  const row = data?.[0];
  return row ? { code: row.code, expiresAt: new Date(row.expires_at), linked: !!row.accepted_at, partnerName: row.partner_first_name, relationship: row.relationship } : null;
}

export async function redeemPartnerInvite(code: string, relationship: string) {
  const clean = inviteCodeSchema.parse(code);
  if (!clean) throw new Error('invalid_code');
  const { error } = await supabase.rpc('redeem_partner_invite', { p_code: clean, p_relationship: relationship });
  if (error) throw error;
}

export async function endPartnerLink() {
  const { error } = await supabase.rpc('end_partner_link');
  if (error) throw error;
}

/** What the linked mother shares with this support person, or null if not linked. */
export async function loadSharedView(): Promise<SharedView | null> {
  const { data, error } = await supabase.rpc('partner_shared_view');
  if (error) throw error;
  const r = data?.[0];
  if (!r) return null;
  const pregnancy = r.sharing && r.due_date
    ? ({ id: 'shared', user_id: 'shared', due_date: r.due_date, doctor_due_date: r.doctor_due_date, status: r.status ?? 'active', outcome_date: r.outcome_date, baby_nickname: r.baby_nickname } as PregnancyRow)
    : null;
  return { motherName: r.mother_first_name, journey: r.journey, sharing: r.sharing, relationship: r.relationship, pregnancy };
}
