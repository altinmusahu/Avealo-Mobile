import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import { useSession } from '@/state/session';
import { colors } from '../destinations/theme';
import AccountScaffold from './components/AccountScaffold';
import { SettingsGroup, SettingsRow } from './components/SettingsList';

/** eSIM details and receipts go to the account email; there's no push yet. */
export function NotificationsScreen() {
  const { user } = useSession();
  const { t } = useI18n();
  return (
    <AccountScaffold title={t.notifications.title}>
      <View style={styles.card}>
        <Ionicons name="mail-outline" size={22} color={colors.blue} />
        <Text style={styles.title}>{t.notifications.heading}</Text>
        <Text style={styles.body}>{t.notifications.body}</Text>
      </View>
      <SettingsGroup title={t.notifications.accountEmail} footer={t.notifications.accountEmailFooter}>
        <SettingsRow icon="at-outline" label={user?.email ?? ''} />
      </SettingsGroup>
    </AccountScaffold>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 20, gap: 10 },
  title: { color: colors.navy, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21 },
});
