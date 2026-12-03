import { z } from 'zod';
import { format, isValid, parseISO } from 'date-fns';
import { normalizePhone } from '@/neema/contacts';
import { CAMEROON, REGIONS } from '@/neema/location';

/** Where she lives: country, region (one of the 10 in Cameroon) and town. Shared by sign-up and Profile. */
export const locationSchema = z.object({
  country: z.string().trim().min(1, 'Choose your country.').max(60, 'Use 60 characters or fewer.'),
  region: z.string().trim().max(60, 'Use 60 characters or fewer.'),
  city: z.string().trim().max(80, 'Use 80 characters or fewer.'),
}).superRefine((data, ctx) => {
  if (data.country === CAMEROON && !(REGIONS as readonly string[]).includes(data.region)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['region'], message: 'Choose your region.' });
  }
});

/** Username used to log in: 3–24 letters, numbers, dots or underscores. Not case-sensitive. */
export const usernameSchema = z.string().trim().toLowerCase()
  .min(3, 'Use at least 3 characters for your username.')
  .max(24, 'Use 24 characters or fewer for your username.')
  .regex(/^[a-z0-9][a-z0-9._]*$/, 'Use only letters, numbers, dots or underscores, with no spaces.');

/** Email is optional at sign-up. */
export const optionalEmailSchema = z.string().trim().max(254, 'Use 254 characters or fewer.')
  .refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address, or leave it empty.');

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.'),
});

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Enter your full name.').max(120, 'Use 120 characters or fewer.'),
  username: usernameSchema,
  email: optionalEmailSchema,
  password: z.string().min(6, 'Use at least 6 characters for your password.'),
}).and(locationSchema);

/** The relationship a support person has to the mother. */
export const RELATIONSHIPS = ['partner', 'mother', 'sister', 'friend', 'other'] as const;
export type Relationship = (typeof RELATIONSHIPS)[number];

/** Her invite code: 6 letters or numbers, spaces and dashes ignored. Empty is fine (they can add it later). */
export const inviteCodeSchema = z.string().transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '')).refine((v) => v === '' || /^[A-HJ-NP-Z2-9]{6}$/.test(v), 'Enter the 6-character code she sent you.');

/** Support-person sign-up: no location or pregnancy questions, just who they are and her code. */
export const partnerSignupSchema = z.object({
  name: z.string().trim().min(1, 'Enter your full name.').max(120, 'Use 120 characters or fewer.'),
  relationship: z.enum(RELATIONSHIPS, { errorMap: () => ({ message: 'Choose how you are related to her.' }) }),
  username: usernameSchema,
  email: optionalEmailSchema,
  password: z.string().min(6, 'Use at least 6 characters for your password.'),
  code: inviteCodeSchema,
});

const dateSchema = z.string().refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value)), 'Enter a valid date.');
export const pregnancyDatingSchema = z.object({
  lastPeriodDate: z.union([z.literal(''), dateSchema.refine((value) => value <= format(new Date(), 'yyyy-MM-dd'), 'Your last period cannot start in the future.')]),
  gestationalWeeks: z.union([z.literal(''), z.string().refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 42, 'Enter a whole number of weeks from 1 to 42.')]),
}).superRefine((data, ctx) => {
  if (!data.lastPeriodDate && !data.gestationalWeeks) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['lastPeriodDate'], message: 'Enter your last period date or how many weeks pregnant you are.' });
});

export const doctorDateSchema = z.object({ doctorDueDate: z.union([z.literal(''), dateSchema]) });
export const babyNameSchema = z.object({ babyName: z.string().trim().max(60, 'Use 60 characters or fewer for the nickname.') });
export const pregnancySetupSchema = pregnancyDatingSchema.and(doctorDateSchema).and(babyNameSchema);

/** Emergency contact: shared by the contact form and the account save helper. Phone comes out as +237XXXXXXXXX. */
export const emergencyContactSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(80, 'Use 80 characters or fewer.'),
  relationship: z.string().trim().max(40, 'Use 40 characters or fewer.'),
  phone: z.string().transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (!phone) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a valid phone number, e.g. 6 77 12 34 56.' }); return z.NEVER; }
    return phone;
  }),
  sms: z.boolean(),
});

/** A shopping list item she adds or edits. */
export const shopItemSchema = z.object({
  name: z.string().trim().min(1, 'Enter the item name.').max(80, 'Use 80 characters or fewer.'),
  qty: z.string().trim().max(80, 'Use 80 characters or fewer.'),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((issue) => [String(issue.path[0]), issue.message]));
}