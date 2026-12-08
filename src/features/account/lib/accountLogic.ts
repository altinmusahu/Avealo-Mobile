import * as WebBrowser from 'expo-web-browser';
import { Alert, Platform } from 'react-native';
import { formatMonthYear, getMessages, LOCALE_META, LOCALES, type Messages, siteUrl, toLocale } from '@/i18n';
import type { Currency, User } from '@/services/auth/authTypes';

/** "Altin Musa" → "AM"; no name → first letter of the email (as on the web). */
export function initials(name: string | null, email: string) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return email[0]?.toUpperCase() ?? '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** First / last name, falling back to splitting `name` (as the web settings page does). */
export function nameParts(user: Pick<User, 'name' | 'firstName' | 'lastName'>) {
  const [first = '', ...rest] = (user.name ?? '').trim().split(/\s+/);
  return { firstName: user.firstName ?? first, lastName: user.lastName ?? rest.join(' ') };
}

/** The languages the app and the backend support, each in its own name ("Deutsch"). */
export const LANGUAGES = LOCALES.map((value) => ({ value, label: LOCALE_META[value].nativeName }));

/** Currency codes; their names are in `t.preferences.currencies`. */
export const CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'GBP', 'CHF'];

export const languageLabel = (locale: string) => {
  const code = toLocale(locale);
  return code ? LOCALE_META[code].nativeName : locale;
};

export const memberSince = (createdAt: string) => formatMonthYear(createdAt);

// ─── Validation: the same rules as the server's updateProfileSchema ──────────

export const NAME_MAX = 100;
export const PHONE_MAX = 32;

export type ProfileFieldErrors = Partial<Record<'firstName' | 'lastName' | 'phoneNumber', string>>;

export function validateProfile(
  fields: { firstName: string; lastName: string; phoneNumber: string },
  t: Messages,
) {
  const errors: ProfileFieldErrors = {};
  const first = fields.firstName.trim();
  const last = fields.lastName.trim();
  if (first.length > NAME_MAX) errors.firstName = t.profile.maxChars(NAME_MAX);
  if (last.length > NAME_MAX) errors.lastName = t.profile.maxChars(NAME_MAX);
  if (!errors.firstName && !errors.lastName && [first, last].filter(Boolean).join(' ').length > NAME_MAX) {
    errors.lastName = t.profile.maxCharsFull(NAME_MAX);
  }

  const phone = fields.phoneNumber.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, '').length;
    if (phone.length > PHONE_MAX || !/^\+?[\d\s().-]+$/.test(phone)) {
      errors.phoneNumber = t.profile.invalidPhone;
    } else if (digits < 4 || digits > 15) {
      errors.phoneNumber = t.profile.phoneDigits;
    }
  }
  return errors;
}

// ─── Platform helpers ────────────────────────────────────────────────────────

/** A yes/no confirmation that works on iOS, Android and the web. */
export function confirmAction({
  title,
  message,
  confirmLabel,
  destructive = false,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
}): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: getMessages().common.cancel, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export const SITE_LINKS = {
  guide: '/guide/',
  devices: '/compatible-devices/',
  faq: '/faq/',
  contact: '/contact/',
  terms: '/terms-and-conditions/',
  privacy: '/privacy-policy/',
  esimsOnWeb: '/account/esims/',
} as const;

/** Opens the page in the app's language (/de/faq/ …). */
export const openSite = (path: string) => WebBrowser.openBrowserAsync(siteUrl(path));
