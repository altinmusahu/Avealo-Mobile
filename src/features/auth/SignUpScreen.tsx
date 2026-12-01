import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentRef, useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AuthLayout from './components/AuthLayout';
import AuthTextField from './components/AuthTextField';
import { authColors as colors } from './components/authTheme';
import FormMessage from './components/FormMessage';
import PrimaryButton from './components/PrimaryButton';
import { PASSWORD_MIN_LENGTH, useSignUpViewModel } from './viewModels/useSignUpViewModel';

export default function SignUpScreen() {
  const router = useRouter();
  const vm = useSignUpViewModel();
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Sign up to buy eSIMs and manage your data plans in one place."
    >
      <View style={styles.form}>
        <AuthTextField
          label="Name"
          icon="person-outline"
          autoCapitalize="words"
          autoComplete="name"
          placeholder="Your full name"
          returnKeyType="next"
          submitBehavior="submit"
          textContentType="name"
          maxLength={100}
          value={vm.name}
          onChangeText={vm.setName}
          onSubmitEditing={() => emailInput.current?.focus()}
          error={vm.errors.fields.name}
          editable={!vm.isSubmitting}
        />
        <AuthTextField
          ref={emailInput}
          label="Email"
          icon="mail-outline"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="you@example.com"
          returnKeyType="next"
          submitBehavior="submit"
          textContentType="emailAddress"
          value={vm.email}
          onChangeText={vm.setEmail}
          onSubmitEditing={() => passwordInput.current?.focus()}
          error={vm.errors.fields.email}
          editable={!vm.isSubmitting}
        />
        <AuthTextField
          ref={passwordInput}
          label="Password"
          icon="lock-closed-outline"
          autoComplete="new-password"
          placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
          returnKeyType="done"
          textContentType="newPassword"
          maxLength={128}
          value={vm.password}
          onChangeText={vm.setPassword}
          passwordVisible={vm.showPassword}
          onTogglePasswordVisible={vm.toggleShowPassword}
          error={vm.errors.fields.password}
          editable={!vm.isSubmitting}
        />

        <View>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: vm.acceptTerms }}
            onPress={vm.toggleAcceptTerms}
            disabled={vm.isSubmitting}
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
              I agree to Avealo’s <Text style={styles.termsStrong}>Terms of Service</Text> and{' '}
              <Text style={styles.termsStrong}>Privacy Policy</Text>.
            </Text>
          </Pressable>
          {vm.errors.fields.acceptTerms ? (
            <Text style={styles.fieldError}>{vm.errors.fields.acceptTerms}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        <FormMessage message={vm.errors.form} />
        <PrimaryButton label="Create account" onPress={vm.submit} loading={vm.isSubmitting} />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace('/login')}
          hitSlop={8}
        >
          <Text style={styles.switchText}>
            Already have an account? <Text style={styles.switchLink}>Log in</Text>
          </Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { gap: 20 },
  actions: { gap: 16, marginBottom: 28 },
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
