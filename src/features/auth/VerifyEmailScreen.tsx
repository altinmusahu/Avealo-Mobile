import { type ComponentRef, useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AuthLayout from './components/AuthLayout';
import { authColors as colors } from './components/authTheme';
import FormMessage from './components/FormMessage';
import PrimaryButton from './components/PrimaryButton';
import { CODE_LENGTH, useVerifyEmailViewModel } from './viewModels/useVerifyEmailViewModel';

export default function VerifyEmailScreen() {
  const vm = useVerifyEmailViewModel();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const digits = Array.from({ length: CODE_LENGTH }, (_, i) => vm.code[i] ?? '');

  return (
    <AuthLayout
      hideBack
      title="Check your email"
      subtitle={
        <>
          We sent a {CODE_LENGTH}-digit code to{' '}
          <Text style={styles.email}>{vm.email}</Text>. Enter it below to verify your account.
        </>
      }
    >
      {/* One hidden input drives the six boxes, so paste and SMS/email autofill work. */}
      <Pressable
        accessibilityLabel={`Verification code, ${vm.code.length} of ${CODE_LENGTH} digits entered`}
        onPress={() => input.current?.focus()}
        style={styles.codeRow}
      >
        {digits.map((digit, i) => {
          const active = !vm.isVerifying && i === Math.min(vm.code.length, CODE_LENGTH - 1);
          return (
            <View
              key={i}
              style={[styles.codeBox, active && styles.codeBoxActive, vm.error && styles.codeBoxError]}
            >
              <Text style={styles.codeDigit}>{digit}</Text>
            </View>
          );
        })}
        <TextInput
          ref={input}
          autoFocus
          autoComplete="one-time-code"
          caretHidden
          editable={!vm.isVerifying}
          inputMode="numeric"
          keyboardType="number-pad"
          maxLength={CODE_LENGTH}
          textContentType="oneTimeCode"
          value={vm.code}
          onChangeText={vm.setCode}
          style={styles.hiddenInput}
        />
      </Pressable>

      <View style={styles.actions}>
        <FormMessage message={vm.error} />
        <FormMessage message={vm.notice} tone="success" />
        <PrimaryButton
          label="Verify email"
          onPress={vm.verify}
          loading={vm.isVerifying}
          disabled={vm.code.length !== CODE_LENGTH}
        />

        <Pressable
          accessibilityRole="button"
          disabled={vm.isResending || vm.resendInSeconds > 0}
          onPress={vm.resend}
          hitSlop={8}
        >
          <Text style={styles.linkRow}>
            Didn’t get it?{' '}
            <Text style={vm.resendInSeconds > 0 || vm.isResending ? styles.linkMuted : styles.link}>
              {vm.isResending
                ? 'Sending…'
                : vm.resendInSeconds > 0
                  ? `Resend in ${vm.resendInSeconds}s`
                  : 'Resend code'}
            </Text>
          </Text>
        </Pressable>

        <Pressable accessibilityRole="button" onPress={vm.useAnotherEmail} hitSlop={8}>
          <Text style={[styles.linkRow, styles.link]}>Use a different email</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  email: { color: '#101936', fontWeight: '600' },
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  codeBox: {
    flex: 1,
    maxWidth: 54,
    aspectRatio: 0.85,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxActive: { borderColor: colors.purple, borderWidth: 2 },
  codeBoxError: { borderColor: colors.danger },
  codeDigit: { color: colors.navy, fontSize: 24, fontWeight: '700' },
  hiddenInput: { position: 'absolute', width: '100%', height: '100%', opacity: 0 },
  actions: { gap: 16 },
  linkRow: { color: colors.muted, fontSize: 14, textAlign: 'center', paddingVertical: 4 },
  link: { color: colors.purple, fontWeight: '700' },
  linkMuted: { color: colors.muted, fontWeight: '600' },
});
