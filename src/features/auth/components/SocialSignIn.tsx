import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { getMessages, useI18n } from '@/i18n';
import type { useGoogleSignInViewModel } from '../viewModels/useGoogleSignInViewModel';
import { authColors as colors } from './authTheme';
import FormMessage from './FormMessage';
import GoogleLogo from './GoogleLogo';

function showComingSoon(provider: string) {
  const t = getMessages().auth.social;
  const message = t.comingSoon(provider);
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert(t.comingSoonTitle, message);
}

type Props = {
  google: ReturnType<typeof useGoogleSignInViewModel>;
  /** The email form is submitting. */
  disabled?: boolean;
  /**
   * below (default): under the email form, after an "or continue with" divider.
   * above: before the email form, followed by an "or sign up with email" divider.
   */
  placement?: 'above' | 'below';
};

/** Google and Apple buttons with an "or" divider, shared by log in and sign up. */
export default function SocialSignIn({ google, disabled, placement = 'below' }: Props) {
  const { t } = useI18n();
  const busy = disabled || google.isSigningIn;

  return (
    <View style={styles.container}>
      {placement === 'below' && <Divider label={t.auth.social.orContinueWith} />}
      <FormMessage message={google.error} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: google.isSigningIn, disabled: busy }}
        disabled={busy}
        onPress={google.signIn}
        style={({ pressed }) => [styles.providerButton, pressed && styles.pressed, disabled && styles.disabled]}
      >
        {google.isSigningIn ? (
          <ActivityIndicator color={colors.navy} />
        ) : (
          <GoogleLogo size={20} />
        )}
        <Text style={styles.providerLabel}>{t.auth.social.google}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => showComingSoon('Apple')}
        style={({ pressed }) => [styles.providerButton, pressed && styles.pressed, disabled && styles.disabled]}
      >
        <Ionicons name="logo-apple" size={22} color={colors.navy} />
        <Text style={styles.providerLabel}>{t.auth.social.apple}</Text>
      </Pressable>
      {placement === 'above' && <Divider label={t.auth.social.orSignUpWithEmail} />}
    </View>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <View style={styles.separator}>
      <View style={styles.separatorLine} />
      <Text style={styles.separatorLabel}>{label}</Text>
      <View style={styles.separatorLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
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
});
