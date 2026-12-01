import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentRef, useRef } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors } from '../destinations/theme';
import AccountScaffold from './components/AccountScaffold';
import Avatar from './components/Avatar';
import { NAME_MAX, PHONE_MAX } from './lib/accountLogic';
import { useEditProfileViewModel } from './viewModels/useEditProfileViewModel';

export default function EditProfileScreen() {
  const vm = useEditProfileViewModel();
  const lastName = useRef<ComponentRef<typeof TextInput>>(null);
  const phone = useRef<ComponentRef<typeof TextInput>>(null);

  if (!vm.user) return null;

  return (
    <AccountScaffold
      title="Personal details"
      notice={vm.notice}
      footer={
        vm.dirty ? (
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={vm.discard}
              disabled={vm.saving}
              style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryLabel}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: vm.saving, disabled: vm.saving }}
              onPress={vm.save}
              disabled={vm.saving}
              style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}
            >
              {vm.saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryLabel}>Save changes</Text>}
            </Pressable>
          </View>
        ) : null
      }
    >
      <View style={styles.photoCard}>
        <View>
          <Avatar user={vm.user} size={96} />
          {vm.photoBusy && (
            <View style={styles.photoBusy} accessibilityLabel="Updating profile photo">
              <ActivityIndicator color={colors.white} />
            </View>
          )}
        </View>
        <View style={styles.photoActions}>
          <PhotoButton icon="images-outline" label="Choose photo" onPress={vm.choosePhoto} disabled={vm.photoBusy} />
          {Platform.OS !== 'web' && (
            <PhotoButton icon="camera-outline" label="Take photo" onPress={vm.takePhoto} disabled={vm.photoBusy} />
          )}
          {vm.canRemovePhoto && (
            <PhotoButton icon="trash-outline" label="Remove" onPress={vm.removePhoto} disabled={vm.photoBusy} danger />
          )}
        </View>
        <Text style={styles.hint}>JPEG, PNG or WebP. We crop it to a square.</Text>
      </View>

      <View style={styles.form}>
        <Field
          label="First name"
          value={vm.fields.firstName}
          onChangeText={vm.setFirstName}
          error={vm.errors.firstName}
          autoComplete="given-name"
          textContentType="givenName"
          autoCapitalize="words"
          maxLength={NAME_MAX}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => lastName.current?.focus()}
        />
        <Field
          ref={lastName}
          label="Last name"
          value={vm.fields.lastName}
          onChangeText={vm.setLastName}
          error={vm.errors.lastName}
          autoComplete="family-name"
          textContentType="familyName"
          autoCapitalize="words"
          maxLength={NAME_MAX}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phone.current?.focus()}
        />
        <View>
          <Text style={styles.label}>Email</Text>
          <View style={[styles.input, styles.readOnly]} accessible accessibilityLabel={`Email, ${vm.user.email}, can’t be changed`}>
            <Text style={styles.readOnlyText} numberOfLines={1}>{vm.user.email}</Text>
            <Ionicons name="lock-closed-outline" size={16} color={colors.faint} />
          </View>
          <Text style={styles.help}>Your email is how you sign in, so it can’t be changed here.</Text>
        </View>
        <Field
          ref={phone}
          label="Phone number"
          placeholder="+41 79 123 45 67"
          value={vm.fields.phoneNumber}
          onChangeText={vm.setPhoneNumber}
          error={vm.errors.phoneNumber}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          maxLength={PHONE_MAX}
          returnKeyType="done"
          onSubmitEditing={vm.save}
          help="Optional. Include your country code."
        />
        {vm.errors.form ? (
          <View style={styles.formError} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={styles.formErrorText}>{vm.errors.form}</Text>
          </View>
        ) : null}
      </View>
    </AccountScaffold>
  );
}

function PhotoButton({ icon, label, onPress, disabled, danger }: {
  icon: 'images-outline' | 'camera-outline' | 'trash-outline';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const tint = danger ? colors.danger : colors.blue;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.photoButton, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={17} color={tint} />
      <Text style={[styles.photoButtonLabel, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

type FieldProps = TextInputProps & {
  label: string;
  error?: string;
  help?: string;
  ref?: React.Ref<ComponentRef<typeof TextInput>>;
};

function Field({ label, error, help, ref, ...input }: FieldProps) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={error ?? help}
        placeholderTextColor={colors.faint}
        style={[styles.input, styles.inputText, error && styles.inputError]}
        {...input}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      ) : help ? (
        <Text style={styles.help}>{help}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  photoCard: { alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: 22, padding: 20 },
  photoBusy: {
    ...StyleSheet.absoluteFill,
    borderRadius: 48,
    backgroundColor: 'rgba(17,29,53,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  photoButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.chip,
  },
  photoButtonLabel: { fontSize: 14, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  form: { gap: 18 },
  label: { color: colors.navy, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
  },
  inputText: { color: colors.navy, fontSize: 16, paddingVertical: 14 },
  inputError: { borderColor: colors.danger },
  readOnly: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#f1efeb' },
  readOnlyText: { flex: 1, color: colors.muted, fontSize: 16 },
  help: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 6 },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18, marginTop: 6 },
  formError: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 14, backgroundColor: colors.dangerSoft },
  formErrorText: { flex: 1, color: colors.danger, fontSize: 14, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 10 },
  button: { flex: 1, minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.blue },
  secondary: { backgroundColor: colors.chip },
  primaryLabel: { color: colors.white, fontSize: 15, fontWeight: '700' },
  secondaryLabel: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
});
