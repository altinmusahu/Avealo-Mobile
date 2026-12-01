import * as WebBrowser from 'expo-web-browser';
import { Alert, Platform } from 'react-native';
import { SITE_URL } from '@/config/env';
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

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
  { value: 'it', label: 'Italiano' },
  { value: 'sq', label: 'Shqip' },
] as const;

export const CURRENCIES: { value: Currency; label: string }[] = [
  { value: 'EUR', label: 'Euro' },
  { value: 'USD', label: 'US Dollar' },
  { value: 'GBP', label: 'British Pound' },
  { value: 'CHF', label: 'Swiss Franc' },
];

export const languageLabel = (locale: string) =>
  LANGUAGES.find((item) => item.value === locale.split('-')[0])?.label ?? locale;

export const memberSince = (createdAt: string) =>
  new Date(createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

// ─── Validation: the same rules as the server's updateProfileSchema ──────────

export const NAME_MAX = 100;
export const PHONE_MAX = 32;

export type ProfileFieldErrors = Partial<Record<'firstName' | 'lastName' | 'phoneNumber', string>>;

export function validateProfile(fields: { firstName: string; lastName: string; phoneNumber: string }) {
  const errors: ProfileFieldErrors = {};
  const first = fields.firstName.trim();
  const last = fields.lastName.trim();
  if (first.length > NAME_MAX) errors.firstName = `Use at most ${NAME_MAX} characters.`;
  if (last.length > NAME_MAX) errors.lastName = `Use at most ${NAME_MAX} characters.`;
  if (!errors.firstName && !errors.lastName && [first, last].filter(Boolean).join(' ').length > NAME_MAX) {
    errors.lastName = `Use at most ${NAME_MAX} characters for your full name.`;
  }

  const phone = fields.phoneNumber.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, '').length;
    if (phone.length > PHONE_MAX || !/^\+?[\d\s().-]+$/.test(phone)) {
      errors.phoneNumber = 'Enter a valid phone number.';
    } else if (digits < 4 || digits > 15) {
      errors.phoneNumber = 'Enter a number with 4 to 15 digits.';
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
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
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

export const openSite = (path: string) => WebBrowser.openBrowserAsync(`${SITE_URL}${path}`);
