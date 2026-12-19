/** Bangladesh's country calling code, assumed for any number typed without one. */
export const DEFAULT_COUNTRY_CODE = '880';

/**
 * A phone number as international digits without the "+" (the form wa.me needs), or null if it cannot be one.
 * Numbers typed without a country code are treated as Bangladeshi:
 *   01712-345678   → 8801712345678  (local form: the leading 0 gets +88 in front)
 *   1712345678     → 8801712345678  (mobile number missing its leading 0)
 *   8801712345678  → 8801712345678  (country code without the +)
 * Numbers written with "+" or "00" keep their own country code. "+0…" is a local number with a stray
 * "+" (country codes never start with 0), so it is treated as Bangladeshi too.
 */
export function toInternationalPhone(raw: string | null | undefined): string | null {
  const text = String(raw ?? '').trim();
  let digits = text.replace(/\D/g, '');
  let international = text.startsWith('+');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
    international = true;
  }
  if (digits.startsWith('0')) international = false;
  if (!international) {
    if (digits.startsWith('0')) digits = `88${digits}`;
    else if (/^1[3-9]\d{8}$/.test(digits)) digits = `${DEFAULT_COUNTRY_CODE}${digits}`;
  }
  if (!/^[1-9]\d{6,14}$/.test(digits)) return null;
  // A Bangladeshi number never continues with 0 after the country code (rejects 0000000000 and the like).
  if (digits.startsWith(DEFAULT_COUNTRY_CODE) && !/^880[1-9]/.test(digits)) return null;
  return digits;
}
