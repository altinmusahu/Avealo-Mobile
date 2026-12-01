import { useState } from 'react';
import { ApiError } from '@/services/api/apiClient';
import { authService } from '@/services/auth/authService';
import { useSession } from '@/state/session';
import { EMAIL_PATTERN, toFormErrors, type FormErrors } from './formErrors';

type Field = 'name' | 'email' | 'password' | 'acceptTerms';
const FIELDS: readonly Field[] = ['name', 'email', 'password', 'acceptTerms'];

export const PASSWORD_MIN_LENGTH = 8;

export function useSignUpViewModel() {
  const { startSession } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors<Field>>({ fields: {} });

  function validate(): FormErrors<Field> {
    const fields: FormErrors<Field>['fields'] = {};
    if (!name.trim()) fields.name = 'Enter your name';
    if (!EMAIL_PATTERN.test(email.trim())) fields.email = 'Enter a valid email address';
    if (password.length < PASSWORD_MIN_LENGTH) {
      fields.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
    }
    if (!acceptTerms) fields.acceptTerms = 'Please accept the Terms of Service to continue';
    return { fields };
  }

  async function submit() {
    if (isSubmitting) return;

    const local = validate();
    setErrors(local);
    if (Object.keys(local.fields).length > 0) return;

    setIsSubmitting(true);
    try {
      const session = await authService.signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        acceptTerms: true,
      });
      // The new account is unverified, so the root layout opens the verify-email screen.
      startSession(session);
    } catch (error) {
      const result = toFormErrors(error, FIELDS);
      if (error instanceof ApiError && error.status === 409 && !result.fields.email) {
        result.form = undefined;
        result.fields.email = 'An account with this email already exists. Try logging in.';
      }
      setErrors(result);
      setIsSubmitting(false);
    }
  }

  function clearField(field: Field) {
    setErrors((prev) => ({ fields: { ...prev.fields, [field]: undefined } }));
  }

  return {
    name,
    email,
    password,
    acceptTerms,
    showPassword,
    isSubmitting,
    errors,
    setName: (value: string) => {
      setName(value);
      clearField('name');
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
