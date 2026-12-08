import { useRouter } from 'expo-router';
import { useState } from 'react';
import { getMessages, type Messages } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import { ApiError } from '@/services/api/apiClient';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useNotice } from '../components/Notice';

/** Length limits match the server (../Avealo server/modules/auth/auth.schema.ts). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/**
 * The app's rules for a new password. The server only checks the length; the
 * number and symbol are asked for here.
 */
export function passwordRules(password: string) {
  return {
    length: password.length >= PASSWORD_MIN,
    number: /\p{N}/u.test(password),
    // Anything that isn't a letter, a digit or a space: ! ? # @ - _ . € …
    symbol: /[^\p{L}\p{N}\s]/u.test(password),
  };
}

export type PasswordFields = { current: string; next: string; confirm: string };
type PasswordErrors = Partial<Record<keyof PasswordFields | 'form', string>>;

const EMPTY: PasswordFields = { current: '', next: '', confirm: '' };

function retryText(seconds?: number) {
  const t = getMessages();
  if (!seconds) return t.security.waitMoment;
  return t.security.tryAgainIn(seconds < 90 ? t.common.waitSeconds(seconds) : t.common.waitMinutes(Math.ceil(seconds / 60)));
}

function validate({ current, next, confirm }: PasswordFields, t: Messages['security']): PasswordErrors {
  const errors: PasswordErrors = {};
  if (!current) errors.current = t.enterCurrent;
  const rules = passwordRules(next);
  if (!rules.length) errors.next = t.tooShort;
  else if (next.length > PASSWORD_MAX) errors.next = t.tooLong;
  else if (!rules.number) errors.next = t.needNumber;
  else if (!rules.symbol) errors.next = t.needSymbol;
  else if (next === current) errors.next = t.sameAsCurrent;
  if (confirm !== next) errors.confirm = t.mismatch;
  return errors;
}

/** The server's answer, in the app's language (the API answers in English). */
function serverErrors(err: unknown): PasswordErrors {
  const t = getMessages().security;
  if (!(err instanceof ApiError)) return { form: errorMessage(err) };
  if (err.status === 429) return { form: t.tooMany(retryText(err.retryAfterSeconds)) };
  if (err.code === 'VALIDATION_ERROR') {
    const { currentPassword, newPassword } = err.fieldErrors;
    if (currentPassword?.length) return { current: t.wrongCurrent };
    if (newPassword?.length) return { next: t.sameAsCurrent };
    // No field to blame: the account has no password yet (it signs in with Google).
    return { form: t.noPassword };
  }
  return { form: errorMessage(err) };
}

export function useSecurityViewModel() {
  const router = useRouter();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<PasswordFields>(EMPTY);
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);
  /** The email a reset link was just sent to. */
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null);
  const { notice, show } = useNotice(4000);

  function close() {
    setOpen(false);
    setFields(EMPTY);
    setErrors({});
    setVisible(false);
    setLinkSentTo(null);
  }

  function setField(name: keyof PasswordFields, value: string) {
    setFields((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined, form: undefined }));
  }

  async function save() {
    if (saving || sendingLink) return;
    const t = getMessages().security;
    const found = validate(fields, t);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const { signedOutSessions } = await accountService.changePassword(fields.current, fields.next);
      close();
      show(signedOutSessions > 0 ? t.changedSignedOut : t.changed);
    } catch (err) {
      // 401: the API client has signed the user out; nothing to show here.
      if (err instanceof ApiError && err.status === 401) return;
      setErrors(serverErrors(err));
    } finally {
      setSaving(false);
    }
  }

  async function sendLink() {
    if (saving || sendingLink) return;
    setSendingLink(true);
    setErrors({});
    try {
      const { email } = await accountService.sendPasswordLink();
      setFields(EMPTY);
      setLinkSentTo(email || user?.email || '');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      const t = getMessages().security;
      setErrors({
        form: err instanceof ApiError && err.status === 429 ? t.tooMany(retryText(err.retryAfterSeconds)) : errorMessage(err),
      });
    } finally {
      setSendingLink(false);
    }
  }

  return {
    email: user?.email ?? '',
    open,
    fields,
    errors,
    visible,
    saving,
    sendingLink,
    linkSentTo,
    busy: saving || sendingLink,
    canSave: Boolean(fields.current && fields.next && fields.confirm),
    /** Live checklist under "New password". */
    rules: passwordRules(fields.next),
    /**
     * true / false once "Confirm new password" is filled in; null while it's
     * empty or still shorter than the new password (no "don't match" mid-typing).
     */
    matches:
      fields.confirm === ''
        ? null
        : fields.confirm === fields.next
          ? true
          : fields.confirm.length >= fields.next.length
            ? false
            : null,
    notice,
    openForm: () => setOpen(true),
    cancel: close,
    setCurrent: (value: string) => setField('current', value),
    setNext: (value: string) => setField('next', value),
    setConfirm: (value: string) => setField('confirm', value),
    toggleVisible: () => setVisible((shown) => !shown),
    save,
    sendLink,
    deleteAccount: () => router.push('/account/delete'),
  };
}
