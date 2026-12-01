import { useState } from 'react';
import { authService } from '@/services/auth/authService';
import { useSession } from '@/state/session';
import { EMAIL_PATTERN, toFormErrors, type FormErrors } from './formErrors';

type Field = 'email' | 'password';
const FIELDS: readonly Field[] = ['email', 'password'];

export function useLoginViewModel() {
  const { startSession } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors<Field>>({ fields: {} });

  function validate(): FormErrors<Field> {
    const fields: FormErrors<Field>['fields'] = {};
    if (!EMAIL_PATTERN.test(email.trim())) fields.email = 'Enter a valid email address';
    if (!password) fields.password = 'Enter your password';
    return { fields };
  }

  async function submit() {
    if (isSubmitting) return;

    const local = validate();
    setErrors(local);
    if (Object.keys(local.fields).length > 0) return;

    setIsSubmitting(true);
    try {
      const session = await authService.login({ email: email.trim(), password });
      // The root layout navigates to home (or email verification) from here.
      startSession(session);
    } catch (error) {
      setErrors(toFormErrors(error, FIELDS));
      setIsSubmitting(false);
    }
  }

  return {
    email,
    password,
    showPassword,
    isSubmitting,
    errors,
    setEmail: (value: string) => {
      setEmail(value);
      setErrors((prev) => ({ fields: { ...prev.fields, email: undefined } }));
    },
    setPassword: (value: string) => {
      setPassword(value);
      setErrors((prev) => ({ fields: { ...prev.fields, password: undefined } }));
    },
    toggleShowPassword: () => setShowPassword((value) => !value),
    submit,
  };
}
