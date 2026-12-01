import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/state/session';
import { colors } from '../destinations/theme';
import AccountScaffold from './components/AccountScaffold';
import { SettingsGroup, SettingsRow } from './components/SettingsList';

const METHODS = ['Visa', 'Mastercard', 'American Express', 'Apple Pay'];

/** No saved cards: the payment method is picked on the secure checkout page each time. */
export function PaymentMethodsScreen() {
  const router = useRouter();
  return (
    <AccountScaffold title="Payment methods">
      <View style={styles.card}>
        <Ionicons name="lock-closed-outline" size={22} color={colors.blue} />
        <Text style={styles.title}>Choose your payment method at checkout</Text>
        <Text style={styles.body}>
          You pay on Stripe’s secure checkout page each time you buy an eSIM. Avealo doesn’t store your card details.
        </Text>
        <View style={styles.chips}>
          {METHODS.map((method) => (
            <Text key={method} style={styles.chip}>{method}</Text>
          ))}
        </View>
      </View>
      <SettingsGroup>
        <SettingsRow icon="receipt-outline" label="Recent orders and invoices" onPress={() => router.push('/account/orders')} />
      </SettingsGroup>
    </AccountScaffold>
  );
}

/** eSIM details and receipts go to the account email; there's no push yet. */
export function NotificationsScreen() {
  const { user } = useSession();
  return (
    <AccountScaffold title="Notifications">
      <View style={styles.card}>
        <Ionicons name="mail-outline" size={22} color={colors.blue} />
        <Text style={styles.title}>We email you everything important</Text>
        <Text style={styles.body}>Your eSIM installation details, QR codes and receipts are sent to your account email.</Text>
      </View>
      <SettingsGroup title="Account email" footer="This is also the email you sign in with.">
        <SettingsRow icon="at-outline" label={user?.email ?? ''} />
      </SettingsGroup>
    </AccountScaffold>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 20, gap: 10 },
  title: { color: colors.navy, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: {
    color: colors.navy,
    backgroundColor: colors.chip,
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
