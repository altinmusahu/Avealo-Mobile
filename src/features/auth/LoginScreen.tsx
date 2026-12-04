import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentRef, useRef } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AuthLayout from './components/AuthLayout';
import AuthTextField from './components/AuthTextField';
import { authColors as colors } from './components/authTheme';
import FormMessage from './components/FormMessage';
import PrimaryButton from './components/PrimaryButton';
import { useGoogleSignInViewModel } from './viewModels/useGoogleSignInViewModel';
import { useLoginViewModel } from './viewModels/useLoginViewModel';

function showComingSoon(provider: string) {
  const message = `Signing in with ${provider} is coming soon. Please use your email and password for now.`;
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert('Coming soon', message);
}

export default function LoginScreen() {
  const router = useRouter();
  const vm = useLoginViewModel();
  const google = useGoogleSignInViewModel();
  const busy = vm.isSubmitting || google.isSigningIn;
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <AuthLayout
      title="Log in"
      subtitle="Enter the email and password linked to your eSIM account."
    >
      <View style={styles.form}>
        <AuthTextField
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
          editable={!busy}
        />
        <AuthTextField
          ref={passwordInput}
          label="Password"
          icon="lock-closed-outline"
          autoComplete="current-password"
          placeholder="Enter your password"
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
          label="Log in"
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
            New to Avealo? <Text style={styles.switchLink}>Create an account</Text>
          </Text>
        </Pressable>
      </View>

      <View style={styles.bottom}>
        <View style={styles.separator}>
          <View style={styles.separatorLine} />
          <Text style={styles.separatorLabel}>or continue with</Text>
          <View style={styles.separatorLine} />
        </View>
        <FormMessage message={google.error} />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: google.isSigningIn, disabled: busy }}
          disabled={busy}
          onPress={google.signIn}
          style={({ pressed }) => [
            styles.providerButton,
            pressed && styles.pressed,
            vm.isSubmitting && styles.disabled,
          ]}
        >
          {google.isSigningIn ? (
            <ActivityIndicator color={colors.navy} />
          ) : (
            <Ionicons name="logo-google" size={20} color="#4285f4" />
          )}
          <Text style={styles.providerLabel}>Continue with Google</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => showComingSoon('Apple')}
          style={({ pressed }) => [styles.providerButton, pressed && styles.pressed]}
        >
          <Ionicons name="logo-apple" size={22} color={colors.navy} />
          <Text style={styles.providerLabel}>Continue with Apple</Text>
        </Pressable>
        <Text style={styles.legal}>
          By logging in, you agree to Avealo’s Terms of Service and Privacy Policy.
        </Text>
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
  separator: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  separatorLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.divider },
  separatorLabel: { color: colors.muted, fontSize: 12 },
  providerButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.divider,
    backgroundColor: colors.white,
  },
  providerLabel: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.86 },
  disabled: { opacity: 0.5 },
  legal: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
