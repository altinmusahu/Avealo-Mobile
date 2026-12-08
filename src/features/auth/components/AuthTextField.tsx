import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useI18n } from '@/i18n';
import { authColors as colors } from './authTheme';

type Props = TextInputProps & {
  label: string;
  /** Leading icon; left out where two fields share a row and space is short. */
  icon?: ComponentProps<typeof Ionicons>['name'];
  error?: string;
  /** Adds a show / hide toggle for password fields. */
  passwordVisible?: boolean;
  onTogglePasswordVisible?: () => void;
  /** Tighter spacing, for two fields side by side. */
  compact?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export default function AuthTextField({
  label,
  icon,
  error,
  passwordVisible,
  onTogglePasswordVisible,
  compact,
  ref,
  ...inputProps
}: Props) {
  const { t } = useI18n();
  const isPassword = onTogglePasswordVisible !== undefined;

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, compact && styles.inputWrapCompact, error && styles.inputWrapError]}>
        {icon ? <Ionicons name={icon} size={20} color={error ? colors.danger : colors.muted} /> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={isPassword && !passwordVisible}
          style={styles.input}
          {...inputProps}
        />
        {isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? t.auth.hidePassword : t.auth.showPassword}
            onPress={onTogglePasswordVisible}
            hitSlop={8}
          >
            <Ionicons
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.muted}
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.navy, fontSize: 14, fontWeight: '600', marginBottom: 10 },
  inputWrap: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
  },
  inputWrapCompact: { gap: 10, paddingHorizontal: 14 },
  inputWrapError: { borderColor: colors.danger },
  input: { flex: 1, color: colors.navy, fontSize: 16, paddingVertical: 14 },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18, marginTop: 8 },
});
