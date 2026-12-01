import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../destinations/theme';
import BottomNavigation from '../navigation/BottomNavigation';
import Avatar from './components/Avatar';
import { SettingsGroup, SettingsRow } from './components/SettingsList';
import { useAccountViewModel } from './viewModels/useAccountViewModel';

export default function AccountScreen() {
  const vm = useAccountViewModel();
  const user = vm.user;

  return (
    <View style={[styles.screen, Platform.OS === 'web' && styles.webScreen]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.white} />}
      >
        <View style={styles.hero}>
          <SafeAreaView edges={['top', 'left', 'right']}>
            <View style={styles.heroInner}>
              <Text accessibilityRole="header" style={styles.screenTitle}>
                Account<Text style={styles.dot}>.</Text>
              </Text>
              {user && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${user.name || 'Your profile'}, ${user.email}. Edit personal details`}
                  onPress={() => vm.open('/account/profile')}
                  style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
                >
                  <Avatar user={user} size={68} ring />
                  <View style={styles.profileText}>
                    <Text numberOfLines={2} style={styles.name}>{user.name || 'Add your name'}</Text>
                    <Text numberOfLines={1} style={styles.email}>{user.email}</Text>
                    {user.emailVerified ? (
                      <View style={styles.verified}>
                        <Ionicons name="checkmark-circle" size={14} color={colors.teal} />
                        <Text style={styles.verifiedText}>Verified email</Text>
                      </View>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
                </Pressable>
              )}
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.content}>
          {vm.error ? (
            <View style={styles.offline} accessibilityRole="alert">
              <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
              <Text style={styles.offlineText}>{vm.error} Showing saved details.</Text>
              <Pressable accessibilityRole="button" onPress={vm.refresh} hitSlop={10} style={styles.retry}>
                <Text style={styles.retryLabel}>Retry</Text>
              </Pressable>
            </View>
          ) : null}

          {user && !user.emailVerified ? (
            <SettingsGroup>
              <SettingsRow
                icon="mail-unread-outline"
                label="Verify your email"
                detail="Enter the 6-digit code we sent you to finish setting up your account."
                onPress={vm.verifyEmail}
              />
            </SettingsGroup>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              vm.activeEsims === null ? 'My eSIMs' : `${vm.activeEsims} active eSIMs. Open My eSIMs`
            }
            onPress={vm.openEsims}
            style={({ pressed }) => [styles.summary, pressed && styles.pressed]}
          >
            <View style={styles.summaryIcon}>
              <Ionicons name="phone-portrait-outline" size={22} color={colors.blue} />
            </View>
            <View style={styles.summaryText}>
              <Text style={styles.summaryValue}>
                {vm.activeEsims === null
                  ? 'My eSIMs'
                  : `${vm.activeEsims} active ${vm.activeEsims === 1 ? 'eSIM' : 'eSIMs'}`}
              </Text>
              <Text style={styles.summaryLabel}>
                {vm.memberSince ? `Member since ${vm.memberSince}` : 'Install, track and manage your plans'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.faint} />
          </Pressable>

          <SettingsGroup title="Account">
            <SettingsRow icon="person-outline" label="Personal details" detail="Name, photo and phone" onPress={() => vm.open('/account/profile')} />
            <SettingsRow icon="options-outline" label="Preferences" value={vm.preferencesSummary} onPress={() => vm.open('/account/preferences')} />
            <SettingsRow icon="receipt-outline" label="Orders & invoices" onPress={() => vm.open('/account/orders')} />
          </SettingsGroup>

          <SettingsGroup title="Security">
            <SettingsRow icon="shield-checkmark-outline" label="Password & security" detail="Password, sign out, delete account" onPress={() => vm.open('/account/security')} />
          </SettingsGroup>

          <SettingsGroup title="Payments & notifications">
            <SettingsRow icon="card-outline" label="Payment methods" detail="Chosen at checkout" onPress={() => vm.open('/account/payments')} />
            <SettingsRow icon="notifications-outline" label="Notifications" detail="Sent to your email" onPress={() => vm.open('/account/notifications')} />
          </SettingsGroup>

          <SettingsGroup title="Help">
            <SettingsRow icon="book-outline" label="Install guide" external onPress={() => vm.openSite('guide')} />
            <SettingsRow icon="phone-portrait-outline" label="Compatible devices" external onPress={() => vm.openSite('devices')} />
            <SettingsRow icon="help-circle-outline" label="FAQ" external onPress={() => vm.openSite('faq')} />
            <SettingsRow icon="chatbubble-ellipses-outline" label="Contact us" external onPress={() => vm.openSite('contact')} />
          </SettingsGroup>

          <SettingsGroup title="Legal">
            <SettingsRow icon="document-text-outline" label="Terms & conditions" external onPress={() => vm.openSite('terms')} />
            <SettingsRow icon="lock-closed-outline" label="Privacy policy" external onPress={() => vm.openSite('privacy')} />
          </SettingsGroup>

          <SettingsGroup>
            <SettingsRow icon="log-out-outline" label="Sign out" destructive loading={vm.signingOut} onPress={vm.signOut} />
          </SettingsGroup>

          <Text style={styles.version}>Avealo · {vm.version}</Text>
        </View>
      </ScrollView>
      <BottomNavigation activeTab="account" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  scroll: { paddingBottom: 24 },
  hero: { backgroundColor: colors.navy, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroInner: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 26, gap: 18 },
  screenTitle: { color: colors.white, fontSize: 30, fontWeight: '700', letterSpacing: -1.4 },
  dot: { color: colors.teal },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72 },
  pressed: { opacity: 0.8 },
  profileText: { flex: 1, gap: 3 },
  name: { color: colors.white, fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  email: { color: '#c9d3e5', fontSize: 14 },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  verifiedText: { color: colors.teal, fontSize: 12, fontWeight: '600' },
  content: { padding: 16, gap: 22 },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.warningSoft,
  },
  offlineText: { flex: 1, color: colors.warning, fontSize: 13, lineHeight: 18 },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  retryLabel: { color: colors.blue, fontSize: 14, fontWeight: '700' },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    minHeight: 72,
    borderRadius: 20,
    backgroundColor: colors.card,
    marginTop: -2,
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#eaf0f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: { flex: 1, gap: 2 },
  summaryValue: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  summaryLabel: { color: colors.muted, fontSize: 13 },
  version: { color: colors.faint, fontSize: 12, textAlign: 'center' },
});
