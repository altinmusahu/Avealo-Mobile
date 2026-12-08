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
import { useLoginViewModel } from './viewModels/useLoginViewModel';

export default function LoginScreen() {
  const router = useRouter();
  const vm = useLoginViewModel();
  const { t } = useI18n();
  const google = useGoogleSignInViewModel();
  const busy = vm.isSubmitting || google.isSigningIn;
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <AuthLayout
      title={t.auth.login.title}
      subtitle={t.auth.login.subtitle}
    >
      <View style={styles.form}>
        <AuthTextField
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
          autoComplete="current-password"
          placeholder={t.auth.login.passwordPlaceholder}
          returnKeyType="done"
          textContentType="password"
          value={vm.password}
          onChangeText={vm.setPassword}
          onSubmitEditing={vm.submit}
          passwordVisible={vm.showPassword}
          onTogglePasswordVisible={vm.toggleShowPassword}
          error={vm.errors.fields.password}
          editable={!busy}
        />
      </View>

      <View style={styles.actions}>
        <FormMessage message={vm.errors.form} />
        <PrimaryButton
          label={t.auth.login.submit}
          onPress={vm.submit}
          loading={vm.isSubmitting}
          disabled={google.isSigningIn}
        />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace('/signup')}
          hitSlop={8}
        >
          <Text style={styles.switchText}>
            {t.auth.login.newHere}<Text style={styles.switchLink}>{t.auth.login.createAccount}</Text>
          </Text>
        </Pressable>
      </View>

      <View style={styles.bottom}>
        <SocialSignIn google={google} disabled={vm.isSubmitting} />
        <Text style={styles.legal}>{t.auth.login.legal}</Text>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { gap: 20 },
  actions: { gap: 16 },
  switchText: { color: colors.muted, fontSize: 14, textAlign: 'center', paddingVertical: 4 },
  switchLink: { color: colors.purple, fontWeight: '700' },
  bottom: { gap: 12, marginTop: 'auto', marginBottom: 28 },
  legal: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
