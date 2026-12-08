import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useI18n } from '@/i18n';
import AuthTextField from '../auth/components/AuthTextField';
import { colors } from '../destinations/theme';
import AccountScaffold from './components/AccountScaffold';
import { SettingsGroup, SettingsRow } from './components/SettingsList';
import { PASSWORD_MAX, useSecurityViewModel } from './viewModels/useSecurityViewModel';

type ViewModel = ReturnType<typeof useSecurityViewModel>;

export default function SecurityScreen() {
  const vm = useSecurityViewModel();
  const { t } = useI18n();

  return (
    <AccountScaffold title={t.security.title} notice={vm.notice}>
      <SettingsGroup title={t.security.password}>
        {vm.linkSentTo !== null ? (
          <LinkSent vm={vm} />
        ) : vm.open ? (
          <PasswordForm vm={vm} />
        ) : (
          <SettingsRow icon="key-outline" label={t.security.changePassword} onPress={vm.openForm} />
        )}
      </SettingsGroup>

      <SettingsGroup title={t.security.danger} footer={t.security.dangerFooter}>
        <SettingsRow icon="trash-outline" label={t.security.deleteAccount} destructive onPress={vm.deleteAccount} />
      </SettingsGroup>
    </AccountScaffold>
  );
}

function PasswordForm({ vm }: { vm: ViewModel }) {
  const { t } = useI18n();
  const s = t.security;
  const next = useRef<ComponentRef<typeof TextInput>>(null);
  const confirm = useRef<ComponentRef<typeof TextInput>>(null);
  const common = {
    autoCapitalize: 'none',
    autoCorrect: false,
    maxLength: PASSWORD_MAX,
    editable: !vm.busy,
    passwordVisible: vm.visible,
    onTogglePasswordVisible: vm.toggleVisible,
  } as const;

  return (
    <View style={styles.panel}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>{s.changeTitle}</Text>
        <Text style={styles.body}>{s.changeHint}</Text>
      </View>

      <View style={styles.currentBlock}>
        <AuthTextField
          {...common}
          label={s.currentPassword}
          icon="lock-closed-outline"
          value={vm.fields.current}
          onChangeText={vm.setCurrent}
          error={vm.errors.current}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => next.current?.focus()}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: vm.sendingLink, disabled: vm.busy }}
          disabled={vm.busy}
          onPress={vm.sendLink}
          hitSlop={6}
          style={styles.forgot}
        >
          {vm.sendingLink ? <ActivityIndicator size="small" color={colors.blue} /> : null}
          <Text style={styles.forgotLabel}>{s.forgot}</Text>
        </Pressable>
      </View>

      <View style={styles.newBlock}>
        <AuthTextField
          {...common}
          ref={next}
          label={s.newPassword}
          icon="key-outline"
          value={vm.fields.next}
          onChangeText={vm.setNext}
          error={vm.errors.next}
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules={`minlength: 8; maxlength: ${PASSWORD_MAX}; required: digit; required: special;`}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => confirm.current?.focus()}
        />
        <View accessible accessibilityLabel={s.rulesLabel} style={styles.rules}>
          <Rule met={vm.rules.length} label={s.ruleLength} />
          <Rule met={vm.rules.number} label={s.ruleNumber} />
          <Rule met={vm.rules.symbol} label={s.ruleSymbol} />
        </View>
      </View>

      <View style={styles.newBlock}>
        <AuthTextField
          {...common}
          ref={confirm}
          label={s.confirmPassword}
          icon="checkmark-done-outline"
          value={vm.fields.confirm}
          onChangeText={vm.setConfirm}
          error={vm.errors.confirm ?? (vm.matches === false ? s.mismatch : undefined)}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={vm.save}
        />
        {vm.matches && !vm.errors.confirm ? <Rule met label={s.matches} /> : null}
      </View>

      {vm.errors.form ? (
        <Text accessibilityLiveRegion="polite" style={styles.formError}>{vm.errors.form}</Text>
      ) : null}

      <View style={styles.actions}>
        <Button label={t.common.cancel} onPress={vm.cancel} disabled={vm.busy} />
        <Button
          primary
          label={s.changePassword}
          onPress={vm.save}
          disabled={vm.busy || !vm.canSave}
          busy={vm.saving}
        />
      </View>
    </View>
  );
}

/** One line of the password checklist: green tick when met, grey circle when not. */
function Rule({ met, label }: { met: boolean; label: string }) {
  const { t } = useI18n();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${met ? t.security.ruleMet : t.security.ruleNotMet}`}
      style={styles.rule}
    >
      <Ionicons
        name={met ? 'checkmark-circle' : 'ellipse-outline'}
        size={16}
        color={met ? colors.success : colors.faint}
      />
      <Text style={[styles.ruleLabel, met && styles.ruleLabelMet]}>{label}</Text>
    </View>
  );
}

function LinkSent({ vm }: { vm: ViewModel }) {
  const { t } = useI18n();
  return (
    <View style={styles.panel} accessibilityLiveRegion="polite">
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>{t.security.linkSentTitle}</Text>
        <Text style={styles.body}>{t.security.linkSentBody(vm.linkSentTo || vm.email)}</Text>
      </View>
      <View style={styles.actions}>
        <Button primary label={t.security.done} onPress={vm.cancel} />
      </View>
    </View>
  );
}

function Button({
  label,
  onPress,
  primary = false,
  disabled = false,
  busy = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonOutline,
        disabled && !busy && styles.buttonDisabled,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={primary ? colors.white : colors.blue} />
      ) : (
        <Text style={[styles.buttonLabel, primary && styles.buttonLabelPrimary]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 16, gap: 16 },
  heading: { gap: 6 },
  title: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  currentBlock: { gap: 10 },
  forgot: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', minHeight: 32 },
  forgotLabel: { color: colors.blue, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline', textAlign: 'right' },
  newBlock: { gap: 10 },
  rules: { gap: 6 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruleLabel: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 18 },
  ruleLabelMet: { color: colors.success },
  formError: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10 },
  button: {
    minHeight: 46,
    minWidth: 96,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: { backgroundColor: colors.blue },
  buttonOutline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  buttonDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
  buttonLabel: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  buttonLabelPrimary: { color: colors.white },
});
