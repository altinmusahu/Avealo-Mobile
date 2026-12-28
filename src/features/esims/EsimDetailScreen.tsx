import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { Notice } from '../account/components/Notice';
import InstallBlock from '../checkout/components/InstallBlock';
import PaymentSheet from '../checkout/components/PaymentSheet';
import DestinationFlag from '../destinations/components/DestinationFlag';
import { LoadingState, MessageState } from '../destinations/components/StateViews';
import { colors } from '../destinations/theme';
import { StatusBadge, UsageBar } from './components/EsimParts';
import HistoryCard from './components/HistoryCard';
import { TopUpCard, TopUpStatus } from './components/TopUpCard';
import { daysLeft, ESIM_TONE, formatDate, planSummary } from './lib/esimFormat';
import { useEsimDetailViewModel } from './viewModels/useEsimDetailViewModel';

export default function EsimDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const vm = useEsimDetailViewModel(id);
  const { t } = useI18n();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/myesims'));

  const header = (
    <View style={styles.topBar}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.common.back} hitSlop={10} onPress={goBack} style={styles.back}>
        <Ionicons name="arrow-back" size={21} color={colors.navy} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.topTitle}>{t.esim.title}</Text>
      <View style={styles.back} />
    </View>
  );

  if (!vm.esim) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" />
        {header}
        {vm.loading ? (
          <LoadingState label={t.esim.loading} />
        ) : vm.notFound ? (
          <MessageState icon="search-outline" title={t.esim.notFound} actionLabel={t.esim.backToList} onAction={goBack} />
        ) : (
          <MessageState title={t.esim.loadFailed} body={vm.error ?? undefined} actionLabel={t.common.tryAgain} onAction={vm.retry} />
        )}
      </SafeAreaView>
    );
  }

  const { esim } = vm;
  const status = { label: t.esims.status[esim.status], tone: ESIM_TONE[esim.status] };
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
              code={esim.flagCode}
              size={52}
            />
            <View style={styles.headText}>
              <Text style={styles.name}>{esim.countryName}</Text>
              <Text style={styles.plan}>
                {planSummary(esim, t)}
              </Text>
            </View>
          </View>
          <StatusBadge label={status.label} tone={status.tone} />
          {esim.status === 'ACTIVE' && (
            <>
              <UsageBar esim={esim} />
              {days !== null && <Text style={styles.days}>{t.esims.daysLeft(days)}</Text>}
              {esim.usageUpdatedAt && (
                <Text style={styles.small}>{t.esim.usageUpdated(formatDate(esim.usageUpdatedAt))}</Text>
              )}
            </>
          )}
        </View>

        <TopUpStatus vm={vm.topUp} />

        {esim.status === 'PROVISIONING' ? (
          <View style={[styles.card, styles.center]}>
            <ActivityIndicator color={colors.blue} />
            <Text style={styles.cardTitle}>{t.esim.preparing}</Text>
            <Text style={styles.muted}>{t.esim.preparingBody}</Text>
          </View>
        ) : esim.lpaString ? (
          <View style={styles.card}>
            <View style={styles.cardHeadRow}>
              <Text style={styles.cardTitle}>{esim.status === 'READY' ? t.esim.installTitle : t.esim.codesTitle}</Text>
              {esim.status !== 'READY' && (
                <Pressable accessibilityRole="button" onPress={vm.toggleCodes} hitSlop={8}>
                  <Text style={styles.link}>{vm.codesVisible ? t.esim.hide : t.esim.show}</Text>
                </Pressable>
              )}
            </View>
            {esim.status === 'READY' && (
              <Text style={styles.muted}>{t.esim.installFirst}</Text>
            )}
            {vm.codesVisible && <InstallBlock lpa={esim.lpaString} />}
          </View>
        ) : null}

        <TopUpCard vm={vm.topUp} />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.esim.details}</Text>
          {esim.iccid ? <Row label="ICCID" value={esim.iccid} /> : null}
          {esim.phoneNumber ? <Row label={t.esim.phoneNumber} value={esim.phoneNumber} /> : null}
          <Row label={t.esim.order} value={esim.orderNumber} />
          <Row label={t.esim.purchased} value={formatDate(esim.purchasedAt)} />
          {esim.expiresAt ? <Row label={t.esim.expires} value={formatDate(esim.expiresAt)} /> : null}
        </View>

        <HistoryCard history={esim.history} downloading={vm.invoice.downloading} onInvoice={vm.invoice.download} />
      </ScrollView>
      <Notice notice={vm.notice} />
      <PaymentSheet {...vm.topUp.paymentSheet} />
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
