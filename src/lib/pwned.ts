/**
 * Checks a password against the Have I Been Pwned list of leaked passwords, the same list the
 * Neema backend uses to refuse passwords at sign-up. Private by design (k-anonymity): only the
 * first 5 characters of the password's SHA-1 hash are sent, never the password.
 *
 * Returns true if leaked, false if not, or null if the check couldn't run (offline, blocked).
 */
export async function isPasswordLeaked(password: string, signal?: AbortSignal): Promise<boolean | null> {
  try {
    if (!password || !globalThis.crypto?.subtle) return null;
    const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password));
    const hash = Array.from(new Uint8Array(bytes)).map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, { headers: { 'Add-Padding': 'true' }, signal });
    if (!res.ok) return null;
    const text = await res.text();
    return text.split('\n').some((line) => {
      const [s, count] = line.trim().split(':');
      return s === suffix && Number(count) > 0;
    });
  } catch {
    return null;
  }
}
