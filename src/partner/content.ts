// Content for the support-person app. Written to the partner or family member ("you" = them,
// "she" = the mother). TODO: clinical reviewer to approve the guidance below.

/** The birth-readiness plan, in the order to do it. `week` is the week to have it done by. */
export const PLAN_TASKS = [
  { id: 'visit', title: 'Go with her to an antenatal visit', week: 20 },
  { id: 'signs', title: 'Learn the danger signs and when to call 119', week: 24 },
  { id: 'place', title: 'Choose where she will give birth, together', week: 26 },
  { id: 'money', title: 'Start saving for the birth and the mama kit', week: 28 },
  { id: 'companion', title: 'Agree who will stay with her during labour', week: 30 },
  { id: 'transport', title: 'Plan transport to the maternity unit, day and night', week: 32 },
  { id: 'bag', title: 'Pack the hospital bag together', week: 34 },
  { id: 'phones', title: 'Save the maternity unit’s and family phone numbers', week: 36 },
] as const;
export type PlanTaskId = (typeof PLAN_TASKS)[number]['id'];

/** One small way to help each day. */
export const DAILY_HELP = [
  'Fetch water or cook a meal today so she can rest.',
  'Ask how she is feeling, and really listen.',
  'Remind her to take her iron and folic acid tablet with an orange.',
  'Offer a gentle back or foot rub this evening.',
  'Make sure she sleeps under the treated bed net tonight.',
  'Go for a short walk together this evening.',
  'Buy fruit or groundnuts for her snack today.',
];

/** How the support person can help, by trimester. */
export const HELP_BY_TRIMESTER: Record<1 | 2 | 3, string[]> = {
  1: [
    'Let her rest: tiredness is strong in the first weeks.',
    'Keep small dry snacks nearby, like roasted corn, for nausea.',
    'Go with her to book the first antenatal visit.',
    'Keep smoke and alcohol away from her.',
  ],
  2: [
    'Cook iron-rich food: ndolè, folong, beans and eggs.',
    'Go with her to the clinic and ask questions together.',
    'Take over heavy chores like carrying water and wood.',
    'Ask how she is sleeping, and help her rest on her left side.',
  ],
  3: [
    'Keep the phone charged and some money ready at all times.',
    'Know the way to the maternity unit, day and night.',
    'Do the heavy work at home so she can rest.',
    'Learn the signs of labour and time contractions with her.',
  ],
};

/** Something kind to say, by trimester. */
export const SAY_THIS: Record<1 | 2 | 3, string> = {
  1: '“Rest, I’ll cook tonight.”',
  2: '“How is the baby moving today?”',
  3: '“I’m ready. Tell me when you need me.”',
};

/** Get her to the maternity unit straight away if any of these happen. */
export const GO_NOW_PARTNER = [
  'Her waters break, especially if the fluid is green or brown',
  'Bleeding from the vagina',
  'The baby moves less or stops moving',
  'Fever, fits, a severe headache or blurred vision',
  'Constant, severe belly pain',
];

/** When labour starts: when to set off. */
export const GO_WHEN_PARTNER = [
  'Contractions come regularly, about every 5 minutes, each lasting about a minute, for an hour.',
  'Leave earlier if you live far away, have no transport at night, or this is not her first baby.',
];

export const RELATIONSHIP_LABEL: Record<string, string> = {
  partner: 'Husband or partner', mother: 'Her mother', sister: 'Her sister', friend: 'Her friend', other: 'Family',
};
