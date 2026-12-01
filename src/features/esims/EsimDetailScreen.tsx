import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import InstallBlock from '../checkout/components/InstallBlock';
import DestinationFlag from '../destinations/components/DestinationFlag';
import { LoadingState, MessageState } from '../destinations/components/StateViews';
import { colors } from '../destinations/theme';
import { StatusBadge, UsageBar } from './components/EsimParts';
import { daysLeft, ESIM_STATUS, formatData, formatDate } from './lib/esimFormat';
import { useEsimDetailViewModel } from './viewModels/useEsimDetailViewModel';

export default function EsimDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const vm = useEsimDetailViewModel(id);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/myesims'));

  const header = (
    <View style={styles.topBar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={10} onPress={goBack} style={styles.back}>
        <Ionicons name="arrow-back" size={21} color={colors.navy} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.topTitle}>eSIM details</Text>
      <View style={styles.back} />
    </View>
  );

  if (!vm.esim) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" />
        {header}
        {vm.loading ? (
          <LoadingState label="Loading your eSIM…" />
        ) : vm.notFound ? (
          <MessageState icon="search-outline" title="eSIM not found" actionLabel="Back to My eSIMs" onAction={goBack} />
        ) : (
          <MessageState title="Couldn’t load this eSIM" body={vm.error ?? undefined} actionLabel="Try again" onAction={vm.retry} />
        )}
      </SafeAreaView>
    );
  }

  const { esim } = vm;
  const status = ESIM_STATUS[esim.status];
  const days = daysLeft(esim.expiresAt);

  return (
    <SafeAreaView style={[styles.screen, Platform.OS === 'web' && styles.webScreen]} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.blue} />}
      >
        <View style={styles.card}>
          <View style={styles.head}>
            <DestinationFlag
              entry={{ kind: esim.flagCode ? 'country' : 'super', code: esim.flagCode ?? '' }}
              size={52}
            />
            <View style={styles.headText}>
              <Text style={styles.name}>{esim.countryName}</Text>
              <Text style={styles.plan}>
                {esim.planName} · {esim.dataTotalMb ? formatData(esim.dataTotalMb) : 'Unlimited'} · {esim.validityDays} days
              </Text>
            </View>
          </View>
          <StatusBadge label={status.label} tone={status.tone} />
          {esim.status === 'ACTIVE' && (
            <>
              <UsageBar esim={esim} />
              {days !== null && <Text style={styles.days}>{days} {days === 1 ? 'day' : 'days'} left</Text>}
              {esim.usageUpdatedAt && (
                <Text style={styles.small}>Usage updated {formatDate(esim.usageUpdatedAt)}</Text>
              )}
            </>
          )}
        </View>

        {esim.status === 'PROVISIONING' ? (
          <View style={[styles.card, styles.center]}>
            <ActivityIndicator color={colors.blue} />
            <Text style={styles.cardTitle}>Preparing your eSIM…</Text>
            <Text style={styles.muted}>
              This usually takes a few seconds. This screen updates by itself, and we’ll email you when it’s ready.
            </Text>
          </View>
        ) : esim.lpaString ? (
          <View style={styles.card}>
            <View style={styles.cardHeadRow}>
              <Text style={styles.cardTitle}>{esim.status === 'READY' ? 'Install your eSIM' : 'Installation codes'}</Text>
              {esim.status !== 'READY' && (
                <Pressable accessibilityRole="button" onPress={vm.toggleCodes} hitSlop={8}>
                  <Text style={styles.link}>{vm.codesVisible ? 'Hide' : 'Show'}</Text>
                </Pressable>
              )}
            </View>
            {esim.status === 'READY' && (
              <Text style={styles.muted}>
                Install it before you travel. The plan only starts when it first connects at your destination.
              </Text>
            )}
            {vm.codesVisible && <InstallBlock lpa={esim.lpaString} />}
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Details</Text>
          {esim.iccid ? <Row label="ICCID" value={esim.iccid} /> : null}
          <Row label="Order" value={esim.orderNumber} />
          <Row label="Purchased" value={formatDate(esim.purchasedAt)} />
          <Row label="Network partner" value={esim.providerName} />
          {esim.expiresAt ? <Row label="Expires" value={formatDate(esim.expiresAt)} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text selectable style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topTitle: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  content: { padding: 16, gap: 14 },
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 18, gap: 12 },
  center: { alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headText: { flex: 1, gap: 3 },
  name: { color: colors.navy, fontSize: 22, fontWeight: '700', letterSpacing: -0.6 },
  plan: { color: colors.muted, fontSize: 13 },
  days: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  small: { color: colors.faint, fontSize: 11 },
  cardHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'left' },
  link: { color: colors.blue, fontSize: 14, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowLabel: { color: colors.muted, fontSize: 13 },
  rowValue: { flexShrink: 1, color: colors.navy, fontSize: 13, fontWeight: '600', textAlign: 'right' },
});
