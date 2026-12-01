import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { EsimSummary } from '@/services/account/accountTypes';
import { formatMoney } from '../checkout/lib/esimInstall';
import DestinationFlag from '../destinations/components/DestinationFlag';
import { LoadingState, MessageState } from '../destinations/components/StateViews';
import { colors } from '../destinations/theme';
import BottomNavigation from '../navigation/BottomNavigation';
import Logo from '../welcome/Logo';
import { StatusBadge, UsageBar } from './components/EsimParts';
import { daysLeft, ESIM_STATUS, formatData, formatDate, ORDER_STATUS } from './lib/esimFormat';
import { useMyEsimsViewModel } from './viewModels/useMyEsimsViewModel';

const flagEntry = (esim: EsimSummary) => ({
  kind: esim.flagCode ? ('country' as const) : ('super' as const),
  code: esim.flagCode ?? '',
});

export default function MyEsimsScreen() {
  const vm = useMyEsimsViewModel();

  return (
    <View style={[styles.screen, Platform.OS === 'web' && styles.webScreen]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.white} />
        }
      >
        <View style={styles.hero}>
          <Image source={require('../home/assets/backg.png')} style={styles.heroImage} resizeMode="cover" accessible={false} />
          <LinearGradient
            colors={['rgba(9,24,49,0.82)', 'rgba(9,24,49,0.18)', 'rgba(9,24,49,0.76)']}
            locations={[0, 0.52, 1]}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView edges={['top']}>
            <View style={styles.heroContent}>
              <Logo width={92} color={colors.white} />
              <Text accessibilityRole="header" style={styles.title}>
                My <Text style={styles.titleAccent}>eSIMs</Text>
              </Text>
              <Text style={styles.subtitle}>Install, track and manage your plans.</Text>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.content}>
          {vm.loading ? (
            <View style={styles.panel}><LoadingState label="Loading your eSIMs…" /></View>
          ) : vm.unavailable ? (
            <View style={styles.panel}>
              <MessageState
                icon="phone-portrait-outline"
                title="Your eSIMs are coming to the app"
                body="We’re still connecting this screen. Your eSIMs, QR codes and invoices are in My eSIMs on avealo.com and in your confirmation emails."
                actionLabel="Open My eSIMs on the web"
                onAction={vm.openOnWeb}
              />
            </View>
          ) : vm.error ? (
            <View style={styles.panel}>
              <MessageState title="Couldn’t load your eSIMs" body={vm.error} actionLabel="Try again" onAction={vm.retry} />
            </View>
          ) : vm.isEmpty ? (
            <View style={styles.panel}>
              <MessageState
                icon="airplane-outline"
                title="No eSIMs yet"
                body="Pick a destination and you’ll be online the moment you land."
                actionLabel="Find an eSIM"
                onAction={vm.browse}
              />
            </View>
          ) : (
            <>
              {vm.featured && <FeaturedCard esim={vm.featured} onPress={() => vm.openEsim(vm.featured!)} />}

              {vm.current.length > 0 && (
                <View style={styles.section}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>More current eSIMs</Text>
                  {vm.current.map((esim) => (
                    <EsimRow key={esim.id} esim={esim} onPress={() => vm.openEsim(esim)} />
                  ))}
                </View>
              )}

              {vm.past.length > 0 && (
                <View style={styles.section}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>Past eSIMs</Text>
                  {vm.past.map((esim) => (
                    <EsimRow key={esim.id} esim={esim} onPress={() => vm.openEsim(esim)} />
                  ))}
                </View>
              )}
            </>
          )}

          {vm.orders && vm.orders.length > 0 && (
            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Recent orders</Text>
              <View style={styles.orders}>
                {vm.orders.map((order, index) => {
                  const status = ORDER_STATUS[order.status];
                  return (
                    <View key={order.id} style={[styles.order, index > 0 && styles.orderDivider]}>
                      <View style={styles.orderText}>
                        <Text numberOfLines={1} style={styles.orderItem}>{order.item}</Text>
                        <Text style={styles.orderMeta}>
                          {order.orderNumber} · {formatDate(order.createdAt)}
                        </Text>
                      </View>
                      <View style={styles.orderRight}>
                        <Text style={styles.orderTotal}>{formatMoney(order.totalMinor, order.currency)}</Text>
                        <StatusBadge label={status.label} tone={status.tone} />
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <Pressable accessibilityRole="button" onPress={vm.openGuide} style={styles.guideCard}>
            <View style={styles.guideIcon}>
              <Ionicons name="book-outline" size={23} color={colors.blue} />
            </View>
            <View style={styles.guideInfo}>
              <Text style={styles.guideTitle}>Installation guide</Text>
              <Text style={styles.guideDescription}>Learn how to install and use your eSIM.</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={colors.muted} />
          </Pressable>
        </View>
      </ScrollView>

      <BottomNavigation activeTab="esims" />
    </View>
  );
}

function FeaturedCard({ esim, onPress }: { esim: EsimSummary; onPress: () => void }) {
  const status = ESIM_STATUS[esim.status];
  const days = daysLeft(esim.expiresAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${esim.countryName}, ${status.label}`}
      onPress={onPress}
      style={({ pressed }) => [styles.featured, pressed && styles.pressed]}
    >
      <View style={styles.featuredHead}>
        <DestinationFlag entry={flagEntry(esim)} size={48} />
        <View style={styles.featuredInfo}>
          <Text numberOfLines={1} style={styles.featuredName}>{esim.countryName}</Text>
          <Text style={styles.featuredPlan}>
            {esim.planName} · {esim.dataTotalMb ? formatData(esim.dataTotalMb) : 'Unlimited'} · {esim.validityDays} days
          </Text>
        </View>
        <StatusBadge label={status.label} tone={status.tone} />
      </View>

      {esim.status === 'ACTIVE' && (
        <>
          <UsageBar esim={esim} />
          {days !== null && <Text style={styles.daysLeft}>{days} {days === 1 ? 'day' : 'days'} left</Text>}
        </>
      )}
      {esim.status === 'READY' && (
        <Text style={styles.hint}>Not installed yet. Tap to see your QR code and install it.</Text>
      )}
      {esim.status === 'PROVISIONING' && (
        <Text style={styles.hint}>Our partner is creating your eSIM. This usually takes a few seconds.</Text>
      )}

      <View style={styles.featuredAction}>
        <Text style={styles.featuredActionLabel}>
          {esim.status === 'READY' ? 'Install eSIM' : 'View details'}
        </Text>
        <Ionicons name="arrow-forward" size={17} color={colors.white} />
      </View>
    </Pressable>
  );
}

function EsimRow({ esim, onPress }: { esim: EsimSummary; onPress: () => void }) {
  const status = ESIM_STATUS[esim.status];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${esim.countryName}, ${status.label}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <DestinationFlag entry={flagEntry(esim)} size={40} />
      <View style={styles.rowInfo}>
        <Text numberOfLines={1} style={styles.rowName}>{esim.countryName}</Text>
        <Text numberOfLines={1} style={styles.rowMeta}>
          {esim.dataTotalMb ? formatData(esim.dataTotalMb) : 'Unlimited'} · {esim.validityDays} days
        </Text>
      </View>
      <StatusBadge label={status.label} tone={status.tone} />
    </Pressable>
  );
}

const shadow = {
  shadowColor: '#14213d',
  shadowOpacity: 0.11,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 7 },
  elevation: 5,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  scrollContent: { paddingBottom: 20 },
  hero: { backgroundColor: colors.navy, overflow: 'hidden' },
  heroImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  heroContent: { paddingHorizontal: 23, paddingTop: 8, paddingBottom: 58 },
  title: { color: colors.white, fontSize: 32, fontWeight: '700', letterSpacing: -1.1, marginTop: 21 },
  titleAccent: { color: colors.teal },
  subtitle: { color: '#e1e6f0', fontSize: 14, marginTop: 3 },
  content: { paddingHorizontal: 16, marginTop: -42, paddingBottom: 18, gap: 20 },
  panel: { backgroundColor: colors.white, borderRadius: 24, ...shadow },
  pressed: { opacity: 0.85 },
  featured: { backgroundColor: colors.white, borderRadius: 24, padding: 16, gap: 14, ...shadow },
  featuredHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featuredInfo: { flex: 1, minWidth: 0, gap: 3 },
  featuredName: { color: colors.navy, fontSize: 18, fontWeight: '700', letterSpacing: -0.5 },
  featuredPlan: { color: colors.muted, fontSize: 12 },
  daysLeft: { color: colors.navy, fontSize: 13, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  featuredAction: {
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  featuredActionLabel: { color: colors.white, fontSize: 14, fontWeight: '700' },
  section: { gap: 11 },
  sectionTitle: { color: colors.navy, fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
  rowInfo: { flex: 1, minWidth: 0, gap: 3 },
  rowName: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  rowMeta: { color: colors.muted, fontSize: 12 },
  orders: { backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 14 },
  order: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  orderDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  orderText: { flex: 1, minWidth: 0, gap: 3 },
  orderItem: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  orderMeta: { color: colors.muted, fontSize: 12 },
  orderRight: { alignItems: 'flex-end', gap: 5 },
  orderTotal: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  guideCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#eaf0f8',
  },
  guideIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#dbe5f4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideInfo: { flex: 1, gap: 4 },
  guideTitle: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  guideDescription: { color: colors.muted, fontSize: 11 },
});
