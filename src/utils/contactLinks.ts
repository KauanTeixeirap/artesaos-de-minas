/**
 * Normalizes Brazilian phone numbers for tel: and wa.me links.
 * Preserves 12-digit (55 + DDD + 8 digits) and 13-digit (55 + DDD + 9 digits)
 * inputs exactly without inventing or stripping a 9.
 */
export function normalizeBrazilDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;

  if ((digits.length === 10 || digits.length === 11) && !digits.startsWith('55')) {
    return `55${digits}`;
  }

  if (digits.length === 12 || digits.length === 13) {
    return digits;
  }

  // Fallback for other valid phone lengths (at least 8 digits)
  if (digits.length >= 8 && digits.length <= 15) {
    return digits.startsWith('55') ? digits : `55${digits}`;
  }

  return null;
}

export function buildTelHref(phone: string): string | null {
  const digits = normalizeBrazilDigits(phone);
  return digits ? `tel:+${digits}` : null;
}

export function buildWhatsAppHref(phone: string): string | null {
  const digits = normalizeBrazilDigits(phone);
  return digits ? `https://wa.me/${digits}` : null;
}

export function normalizeInstagramHandle(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const withoutUrl = trimmed
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^(www\.)?instagram\.com\//i, '')
    .split(/[?#]/)[0]
    .replace(/\/+$/, '');

  const handle = withoutUrl.replace(/^@+/, '').replace(/\s+/g, '');
  if (!handle) return null;

  // Reject characters invalid in Instagram handles
  if (!/^[A-Za-z0-9._]+$/.test(handle)) return null;

  return handle;
}

export function buildInstagramHref(input: string): string | null {
  const handle = normalizeInstagramHandle(input);
  return handle ? `https://instagram.com/${handle}` : null;
}

export function formatPhoneDisplay(phone: string): string {
  const digits = normalizeBrazilDigits(phone);
  if (!digits) return phone.trim();

  if (digits.length === 12 && digits.startsWith('55')) {
    return `+55 ${digits.slice(2, 4)} ${digits.slice(4, 8)}-${digits.slice(8)}`;
  }

  if (digits.length === 13 && digits.startsWith('55')) {
    return `+55 ${digits.slice(2, 4)} ${digits.slice(4, 9)}-${digits.slice(9)}`;
  }

  return phone.trim();
}
