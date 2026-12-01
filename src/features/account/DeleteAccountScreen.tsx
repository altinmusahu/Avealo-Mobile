import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../destinations/theme';
import AccountScaffold from './components/AccountScaffold';
import { DELETE_CONFIRMATION, useDeleteAccountViewModel } from './viewModels/useDeleteAccountViewModel';

const CONSEQUENCES = [
  { icon: 'person-remove-outline' as const, text: 'Your profile, photo and sign-in methods are removed, and you’re signed out everywhere.' },
  { icon: 'cellular-outline' as const, text: 'Installed eSIMs keep working until they expire.' },
  { icon: 'receipt-outline' as const, text: 'Receipts are kept as required by law.' },
  { icon: 'alert-circle-outline' as const, text: 'This can’t be undone. To use Avealo again you’d create a new account.' },
];

export default function DeleteAccountScreen() {
  const vm = useDeleteAccountViewModel();

  return (
    <AccountScaffold title="Delete account">
      <View style={styles.card}>
        <View style={styles.badge}>
          <Ionicons name="trash-outline" size={26} color={colors.danger} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>Delete your Avealo account</Text>
        <Text style={styles.body}>
          This removes your profile and sign-in methods. Installed eSIMs keep working until they expire; receipts are kept as required by law.
        </Text>
        <View style={styles.list}>
          {CONSEQUENCES.map((item) => (
            <View key={item.text} style={styles.item}>
              <Ionicons name={item.icon} size={18} color={colors.muted} />
              <Text style={styles.itemText}>{item.text}</Text>
            </View>
          ))}
        </View>
      </View>

      {vm.unavailable ? (
        <View style={styles.card} accessibilityRole="alert">
          <Text style={styles.cardTitle}>Not available in the app yet</Text>
          <Text style={styles.body}>
            We’re still connecting account deletion. Send us a request from {vm.email} and we’ll delete your account for you.
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={vm.contactSupport}
            style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryLabel}>Contact support</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.label}>
            Type <Text style={styles.code}>{DELETE_CONFIRMATION}</Text> to confirm
          </Text>
          <TextInput
            accessibilityLabel={`Type ${DELETE_CONFIRMATION} to confirm`}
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
            {vm.deleting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.dangerLabel}>Delete my account</Text>}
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
