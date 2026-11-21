import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Logo from '../welcome/Logo';

const colors = {
  navy: '#101936',
  purple: '#6259f5',
  lavender: '#8274f5',
  teal: '#43c9c4',
  background: '#f7f8ff',
  muted: '#64718e',
  white: '#ffffff',
};

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function continueSignIn() {
    router.push('/home');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={22} color={colors.navy} />
        </Pressable>
        <View style={styles.logo}>
          <Logo width={156} color="#000000" animated />
        </View>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        contentContainerStyle={styles.scrollContent}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View>
            <Text accessibilityRole="header" style={styles.title}>Log in</Text>
            <Text style={styles.subtitle}>
              Enter the email and password linked to your eSIM account.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={20} color={colors.muted} />
              <TextInput
                accessibilityLabel="Email"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                placeholder="you@example.com"
                placeholderTextColor="#9aa3b6"
                returnKeyType="next"
                style={styles.input}
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <Text style={[styles.label, styles.passwordLabel]}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.muted} />
              <TextInput
                accessibilityLabel="Password"
                autoComplete="current-password"
                placeholder="Enter your password"
                placeholderTextColor="#9aa3b6"
                returnKeyType="done"
                secureTextEntry={!showPassword}
                style={styles.input}
                textContentType="password"
                value={password}
                onChangeText={setPassword}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={8}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.muted}
                />
              </Pressable>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={continueSignIn}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={[colors.purple, colors.lavender]}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonLabel}>Log in</Text>
            </LinearGradient>
          </Pressable>

          <View style={styles.bottom}>
            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorLabel}>or continue with</Text>
              <View style={styles.separatorLine} />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={continueSignIn}
              style={({ pressed }) => [styles.providerButton, pressed && styles.pressed]}
            >
              <Ionicons name="logo-google" size={20} color="#4285f4" />
              <Text style={styles.providerLabel}>Continue with Google</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={continueSignIn}
              style={({ pressed }) => [styles.providerButton, pressed && styles.pressed]}
            >
              <Ionicons name="logo-apple" size={22} color={colors.navy} />
              <Text style={styles.providerLabel}>Continue with Apple</Text>
            </Pressable>
            <Text style={styles.legal}>
              By logging in, you agree to Avealo’s Terms of Service and Privacy Policy.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  backButton: { width: 34, height: 40, justifyContent: 'center' },
  scrollContent: { flexGrow: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 34,
    paddingBottom: 18,
  },
  title: { color: colors.navy, fontSize: 28, fontWeight: '700', letterSpacing: -1.3 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 24, marginTop: 10 },
  form: { alignSelf: 'stretch' },
  label: { color: colors.navy, fontSize: 14, fontWeight: '600', marginBottom: 10 },
  passwordLabel: { marginTop: 20 },
  inputWrap: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderColor: '#e5e8f1',
    borderWidth: 1,
    borderRadius: 16,
  },
  input: { flex: 1, color: colors.navy, fontSize: 16, paddingVertical: 14 },
  bottom: { gap: 12, marginTop: 62, marginBottom: 46 },
  primaryButton: { height: 58, borderRadius: 19, overflow: 'hidden' },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
  },
  buttonLabel: { color: colors.white, fontSize: 16, fontWeight: '700' },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  separatorLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#e1e5ef' },
  separatorLabel: { color: colors.muted, fontSize: 12 },
  providerButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e1e5ef',
    backgroundColor: colors.white,
  },
  providerLabel: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.86 },
  legal: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  logo: { marginTop: 16 }
});
