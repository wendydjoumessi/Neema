/**
 * WhatsApp helpers. Numbers are stored in international form, digits only (e.g. 237677123456),
 * which is what wa.me links need. Cameroon numbers typed without the country code get +237.
 */
export function normalizeWhatsApp(input: string): string | null {
  let d = input.trim().replace(/[\s().-]/g, '');
  if (!d) return null;
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (/^[236]\d{8}$/.test(d)) d = `237${d}`; // local Cameroon number (9 digits)
  if (!/^\d{8,15}$/.test(d)) return null;
  return d;
}

/** Shows 237677123456 as +237 6 77 12 34 56. */
export function formatWhatsApp(digits: string): string {
  const m = digits.match(/^237(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/);
  return m ? `+237 ${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5]}` : `+${digits}`;
}

/** Opens WhatsApp with the text ready: in her chat if we know her number, otherwise to pick a contact. */
export function whatsAppLink(text: string, digits?: string | null): string {
  return `https://wa.me/${digits ?? ''}?text=${encodeURIComponent(text)}`;
}
