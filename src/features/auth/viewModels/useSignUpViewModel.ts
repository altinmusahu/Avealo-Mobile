import { useState } from 'react';
import { getLocale, useI18n } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import { ApiError } from '@/services/api/apiClient';
import { authService } from '@/services/auth/authService';
import { useSession } from '@/state/session';
import { EMAIL_PATTERN, toFormErrors, type FormErrors } from './formErrors';

type Field = 'firstName' | 'lastName' | 'email' | 'password' | 'acceptTerms';
const FIELDS: readonly Field[] = ['firstName', 'lastName', 'email', 'password', 'acceptTerms'];

export const PASSWORD_MIN_LENGTH = 8;
/** The server stores "First Last" as `name`, at most 100 characters. */
export const FULL_NAME_MAX = 100;

export function useSignUpViewModel() {
  const { startSession } = useSession();
  const { t } = useI18n();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors<Field>>({ fields: {} });

  function validate(): FormErrors<Field> {
    const fields: FormErrors<Field>['fields'] = {};
    const first = firstName.trim();
    const last = lastName.trim();
    if (!first) fields.firstName = t.auth.signUp.enterFirstName;
    if (!last) fields.lastName = t.auth.signUp.enterLastName;
    if (first && last && `${first} ${last}`.length > FULL_NAME_MAX) {
      fields.lastName = t.auth.signUp.nameTooLong(FULL_NAME_MAX);
    }
    if (!EMAIL_PATTERN.test(email.trim())) fields.email = t.auth.invalidEmail;
    if (password.length < PASSWORD_MIN_LENGTH) {
      fields.password = t.auth.signUp.passwordTooShort(PASSWORD_MIN_LENGTH);
    }
    if (!acceptTerms) fields.acceptTerms = t.auth.signUp.acceptTerms;
    return { fields };
  }

  async function submit() {
    if (isSubmitting) return;

    const local = validate();
    setErrors(local);
    if (Object.keys(local.fields).length > 0) return;

    setIsSubmitting(true);
    const first = firstName.trim();
    const last = lastName.trim();
    try {
      const session = await authService.signUp({
        name: `${first} ${last}`,
        email: email.trim(),
        password,
        acceptTerms: true,
      });
      // Sign-up only takes a full name; store the two parts too, so a first name
      // with a space (e.g. "Mary Ann") isn't split wrongly later. Also keep the
      // language the person signed up in (new accounts start in English). The
      // response set the session cookie, and unverified accounts may update
      // their profile. Best effort: the account exists either way.
      const user = await accountService
        .updateProfile({ nameParts: { firstName: first, lastName: last }, locale: getLocale() })
        .catch(() => session.user);
      // The new account is unverified, so the root layout opens the verify-email screen.
      startSession({ ...session, user });
    } catch (error) {
      const result = toFormErrors(error, FIELDS);
      // The server reports the combined name as `name`.
      const nameError = error instanceof ApiError ? error.fieldErrors.name?.[0] : undefined;
      if (nameError) {
        result.form = undefined;
        result.fields.firstName ??= nameError;
      }
      if (error instanceof ApiError && error.status === 409 && !result.fields.email) {
        result.form = undefined;
        result.fields.email = t.auth.signUp.emailTaken;
      }
      setErrors(result);
      setIsSubmitting(false);
    }
  }

  function clearField(field: Field) {
    setErrors((prev) => ({ fields: { ...prev.fields, [field]: undefined } }));
  }

  return {
    firstName,
    lastName,
    email,
    password,
    acceptTerms,
    showPassword,
    isSubmitting,
    errors,
    setFirstName: (value: string) => {
      setFirstName(value);
      clearField('firstName');
    },
    setLastName: (value: string) => {
      setLastName(value);
      clearField('lastName');
    },
    setEmail: (value: string) => {
      setEmail(value);
      clearField('email');
    },
    setPassword: (value: string) => {
      setPassword(value);
      clearField('password');
    },
    toggleAcceptTerms: () => {
      setAcceptTerms((value) => !value);
      clearField('acceptTerms');
    },
    toggleShowPassword: () => setShowPassword((value) => !value),
    submit,
  };
}
