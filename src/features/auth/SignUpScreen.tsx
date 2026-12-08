import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentRef, useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useI18n } from '@/i18n';
import AuthLayout from './components/AuthLayout';
import AuthTextField from './components/AuthTextField';
import { authColors as colors } from './components/authTheme';
import FormMessage from './components/FormMessage';
import PrimaryButton from './components/PrimaryButton';
import SocialSignIn from './components/SocialSignIn';
import { useGoogleSignInViewModel } from './viewModels/useGoogleSignInViewModel';
import { FULL_NAME_MAX, PASSWORD_MIN_LENGTH, useSignUpViewModel } from './viewModels/useSignUpViewModel';

export default function SignUpScreen() {
  const router = useRouter();
  const vm = useSignUpViewModel();
  const { t } = useI18n();
  const google = useGoogleSignInViewModel();
  const busy = vm.isSubmitting || google.isSigningIn;
  const lastNameInput = useRef<ComponentRef<typeof TextInput>>(null);
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <AuthLayout
      title={t.auth.signUp.title}
      subtitle={t.auth.signUp.subtitle}
    >
      <SocialSignIn google={google} disabled={vm.isSubmitting} placement="above" />

      <View style={styles.form}>
        <View style={styles.nameRow}>
          <View style={styles.nameField}>
            <AuthTextField
              label={t.auth.signUp.firstName}
              icon="person-outline"
              compact
              autoCapitalize="words"
              autoComplete="given-name"
              placeholder={t.auth.signUp.firstName}
              returnKeyType="next"
              submitBehavior="submit"
              textContentType="givenName"
              maxLength={FULL_NAME_MAX}
              value={vm.firstName}
              onChangeText={vm.setFirstName}
              onSubmitEditing={() => lastNameInput.current?.focus()}
              error={vm.errors.fields.firstName}
              editable={!busy}
            />
          </View>
          <View style={styles.nameField}>
            <AuthTextField
              ref={lastNameInput}
              label={t.auth.signUp.lastName}
              icon="person-outline"
              compact
              autoCapitalize="words"
              autoComplete="family-name"
              placeholder={t.auth.signUp.lastName}
              returnKeyType="next"
              submitBehavior="submit"
              textContentType="familyName"
              maxLength={FULL_NAME_MAX}
              value={vm.lastName}
              onChangeText={vm.setLastName}
              onSubmitEditing={() => emailInput.current?.focus()}
              error={vm.errors.fields.lastName}
              editable={!busy}
            />
          </View>
        </View>
        <AuthTextField
          ref={emailInput}
          label={t.auth.email}
          icon="mail-outline"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder={t.auth.emailPlaceholder}
          returnKeyType="next"
          submitBehavior="submit"
          textContentType="emailAddress"
          value={vm.email}
          onChangeText={vm.setEmail}
          onSubmitEditing={() => passwordInput.current?.focus()}
          error={vm.errors.fields.email}
          editable={!busy}
        />
        <AuthTextField
          ref={passwordInput}
          label={t.auth.password}
          icon="lock-closed-outline"
          autoComplete="new-password"
          placeholder={t.auth.signUp.passwordPlaceholder(PASSWORD_MIN_LENGTH)}
          returnKeyType="done"
          textContentType="newPassword"
          maxLength={128}
          value={vm.password}
          onChangeText={vm.setPassword}
          passwordVisible={vm.showPassword}
          onTogglePasswordVisible={vm.toggleShowPassword}
          error={vm.errors.fields.password}
          editable={!busy}
        />

        <View>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: vm.acceptTerms }}
            onPress={vm.toggleAcceptTerms}
            disabled={busy}
            hitSlop={6}
            style={styles.termsRow}
          >
            <View
              style={[
                styles.checkbox,
                vm.acceptTerms && styles.checkboxChecked,
                vm.errors.fields.acceptTerms && styles.checkboxError,
              ]}
            >
              {vm.acceptTerms && <Ionicons name="checkmark" size={16} color={colors.white} />}
            </View>
            <Text style={styles.termsText}>
              {t.auth.termsAgreement.before}
              <Text style={styles.termsStrong}>{t.auth.termsAgreement.terms}</Text>
              {t.auth.termsAgreement.and}
              <Text style={styles.termsStrong}>{t.auth.termsAgreement.privacy}</Text>
              {t.auth.termsAgreement.after}
            </Text>
          </Pressable>
          {vm.errors.fields.acceptTerms ? (
            <Text style={styles.fieldError}>{vm.errors.fields.acceptTerms}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        <FormMessage message={vm.errors.form} />
        <PrimaryButton
          label={t.auth.signUp.submit}
          onPress={vm.submit}
          loading={vm.isSubmitting}
          disabled={google.isSigningIn}
        />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace('/login')}
          hitSlop={8}
        >
          <Text style={styles.switchText}>
            {t.auth.signUp.haveAccount}<Text style={styles.switchLink}>{t.auth.signUp.logIn}</Text>
          </Text>
        </Pressable>
      </View>

      <Text style={styles.legal}>{t.auth.signUp.legal}</Text>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { gap: 20 },
  nameRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  nameField: { flex: 1, minWidth: 0 },
  actions: { gap: 16 },
  legal: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginBottom: 28 },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: { backgroundColor: colors.purple, borderColor: colors.purple },
  checkboxError: { borderColor: colors.danger },
  termsText: { flex: 1, color: colors.muted, fontSize: 14, lineHeight: 22 },
  termsStrong: { color: colors.navy, fontWeight: '600' },
  fieldError: { color: colors.danger, fontSize: 13, lineHeight: 18, marginTop: 8 },
  switchText: { color: colors.muted, fontSize: 14, textAlign: 'center', paddingVertical: 4 },
  switchLink: { color: colors.purple, fontWeight: '700' },
});
