import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useI18n } from '@/i18n';
import { colors } from '../destinations/theme';
import AccountScaffold from './components/AccountScaffold';
import { DELETE_CONFIRMATION, useDeleteAccountViewModel } from './viewModels/useDeleteAccountViewModel';

/** Icons for `t.deleteAccount.consequences`, in order. */
const CONSEQUENCES = [
  { key: 'profile', icon: 'person-remove-outline' },
  { key: 'esims', icon: 'cellular-outline' },
  { key: 'receipts', icon: 'receipt-outline' },
  { key: 'final', icon: 'alert-circle-outline' },
] as const;

export default function DeleteAccountScreen() {
  const vm = useDeleteAccountViewModel();
  const { t } = useI18n();

  return (
    <AccountScaffold title={t.deleteAccount.title}>
      <View style={styles.card}>
        <View style={styles.badge}>
          <Ionicons name="trash-outline" size={26} color={colors.danger} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>{t.deleteAccount.heading}</Text>
        <Text style={styles.body}>{t.deleteAccount.body}</Text>
        <View style={styles.list}>
          {CONSEQUENCES.map((item) => (
            <View key={item.key} style={styles.item}>
              <Ionicons name={item.icon} size={18} color={colors.muted} />
              <Text style={styles.itemText}>{t.deleteAccount.consequences[item.key]}</Text>
            </View>
          ))}
        </View>
      </View>

      {vm.unavailable ? (
        <View style={styles.card} accessibilityRole="alert">
          <Text style={styles.cardTitle}>{t.deleteAccount.unavailableTitle}</Text>
          <Text style={styles.body}>{t.deleteAccount.unavailableBody(vm.email)}</Text>
          <Pressable
            accessibilityRole="link"
            onPress={vm.contactSupport}
            style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryLabel}>{t.common.contactSupport}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.label}>
            {t.deleteAccount.typeBefore}
            <Text style={styles.code}>{DELETE_CONFIRMATION}</Text>
            {t.deleteAccount.typeAfter}
          </Text>
          <TextInput
            accessibilityLabel={t.deleteAccount.typeLabel(DELETE_CONFIRMATION)}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            value={vm.typed}
            onChangeText={vm.setTyped}
            editable={!vm.deleting}
            placeholder={DELETE_CONFIRMATION}
            placeholderTextColor={colors.faint}
            style={styles.input}
          />
          {vm.error ? <Text accessibilityRole="alert" style={styles.error}>{vm.error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !vm.confirmed || vm.deleting, busy: vm.deleting }}
            disabled={!vm.confirmed || vm.deleting}
            onPress={vm.remove}
            style={({ pressed }) => [styles.button, styles.danger, !vm.confirmed && styles.disabled, pressed && styles.pressed]}
          >
            {vm.deleting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.dangerLabel}>{t.deleteAccount.submit}</Text>}
          </Pressable>
        </View>
      )}
    </AccountScaffold>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 20, gap: 12 },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.navy, fontSize: 21, fontWeight: '700', letterSpacing: -0.5 },
  cardTitle: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  list: { gap: 10, marginTop: 4 },
  item: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  itemText: { flex: 1, color: colors.navy, fontSize: 14, lineHeight: 20 },
  label: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  code: { fontWeight: '800', color: colors.danger },
  input: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    color: colors.navy,
    fontSize: 16,
    letterSpacing: 2,
  },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  button: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  danger: { backgroundColor: colors.danger },
  dangerLabel: { color: colors.white, fontSize: 15, fontWeight: '700' },
  secondary: { backgroundColor: colors.chip },
  secondaryLabel: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
});
