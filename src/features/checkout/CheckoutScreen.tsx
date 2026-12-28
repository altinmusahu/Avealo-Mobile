import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { useCurrency } from '@/state/currency';
import ChargedInDollars from '../currency/ChargedInDollars';
import DestinationFlag from '../destinations/components/DestinationFlag';
import { LoadingState, MessageState } from '../destinations/components/StateViews';
import { daysLabel, flagCodeOf, kindLabel, planFacts, planSizeLabel } from '../destinations/lib/catalogueLogic';
import { colors } from '../destinations/theme';
import PaymentSheet from './components/PaymentSheet';
import { useCheckoutViewModel } from './viewModels/useCheckoutViewModel';

/** Confirm screen: what you're buying and what it costs, then pay on Paysera's page. */
export default function CheckoutScreen() {
  const { slug, planId } = useLocalSearchParams<{ slug: string; planId: string }>();
  const router = useRouter();
  const vm = useCheckoutViewModel(slug, planId);
  const { t } = useI18n();
  const { price, usdPrice } = useCurrency();

  const header = (
    <View style={styles.topBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.common.back}
        hitSlop={10}
        onPress={() => (router.canGoBack() ? router.back() : vm.backToDestination())}
        style={styles.back}
      >
        <Ionicons name="arrow-back" size={21} color={colors.navy} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.topTitle}>{t.checkout.title}</Text>
      <View style={styles.back} />
    </View>
  );

  if (vm.loading || vm.loadError || vm.planGone || !vm.entry || !vm.plan) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" />
        {header}
        {vm.loading ? (
          <LoadingState label={t.checkout.loading} />
        ) : vm.loadError ? (
          <MessageState title={t.checkout.loadFailed} body={vm.loadError} actionLabel={t.common.tryAgain} onAction={vm.retry} />
        ) : (
          <MessageState
            icon="pricetag-outline"
            title={t.checkout.goneTitle}
            body={t.checkout.goneBody}
            actionLabel={t.checkout.seeCurrent}
            onAction={vm.backToDestination}
          />
        )}
      </SafeAreaView>
    );
  }

  const { entry, plan } = vm;
  const facts = planFacts(entry, plan, t).filter((fact) => fact.value !== null).slice(0, 4);

  return (
    <SafeAreaView style={[styles.screen, Platform.OS === 'web' && styles.webScreen]} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      {header}
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.summaryHead}>
            <DestinationFlag code={flagCodeOf(entry)} size={46} />
            <View style={styles.summaryText}>
              <Text style={styles.kind}>{kindLabel(entry, t)}</Text>
              <Text style={styles.destination}>{entry.name}</Text>
            </View>
          </View>
          <View style={styles.planBox}>
            <View>
              <Text style={styles.planSize}>{planSizeLabel(plan.dataMb, t)}</Text>
              <Text style={styles.planDays}>{daysLabel(plan.validityDays, t)}</Text>
            </View>
          </View>
          {facts.map((fact) => (
            <View key={fact.label} style={styles.fact}>
              <Ionicons name="checkmark-circle" size={17} color={colors.success} />
              <Text style={styles.factText}>
                <Text style={styles.factLabel}>{fact.label}: </Text>
                {fact.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{t.checkout.total}</Text>
            <Text style={styles.total}>{price(plan.priceMinor)}</Text>
          </View>
          <ChargedInDollars usdMinor={plan.priceMinor} />
          <View style={styles.secure}>
            <Ionicons name="lock-closed-outline" size={15} color={colors.muted} />
            <Text style={styles.secureText}>{t.checkout.secure}</Text>
          </View>
        </View>

        {vm.info ? (
          <View style={styles.infoBox} accessibilityLiveRegion="polite">
            <Ionicons name="information-circle-outline" size={19} color={colors.blue} />
            <Text style={styles.infoBoxText}>{vm.info}</Text>
          </View>
        ) : null}

        {vm.error ? (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={19} color={colors.danger} />
            <Text style={styles.errorBoxText}>{vm.error}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: vm.submitting, disabled: vm.submitting }}
          disabled={vm.submitting}
          onPress={vm.pay}
          style={({ pressed }) => [styles.pay, pressed && styles.pressed]}
        >
          {vm.submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name="card-outline" size={19} color={colors.white} />
              <Text style={styles.payLabel}>{t.checkout.pay(usdPrice(plan.priceMinor))}</Text>
            </>
          )}
        </Pressable>
      </View>

      <PaymentSheet {...vm.paymentSheet} />
    </SafeAreaView>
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
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  summaryText: { flex: 1 },
  kind: { color: colors.muted, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 },
  destination: { color: colors.navy, fontSize: 22, fontWeight: '700', letterSpacing: -0.6 },
  planBox: { backgroundColor: colors.paper, borderRadius: 16, padding: 14, gap: 6 },
  planSize: { color: colors.navy, fontSize: 26, fontWeight: '700' },
  planDays: { color: colors.muted, fontSize: 14 },
  fact: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  factText: { flex: 1, color: colors.navy, fontSize: 13, lineHeight: 19 },
  factLabel: { fontWeight: '700' },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  totalLabel: { color: colors.muted, fontSize: 14 },
  total: { color: colors.navy, fontSize: 26, fontWeight: '700' },
  secure: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  secureText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 18 },
  errorBox: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.dangerSoft },
  errorBoxText: { flex: 1, color: colors.danger, fontSize: 14, lineHeight: 20 },
  infoBox: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: '#e9eef6' },
  infoBoxText: { flex: 1, color: colors.navy, fontSize: 14, lineHeight: 20 },
  footer: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 },
  pay: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pressed: { opacity: 0.85 },
  payLabel: { color: colors.white, fontSize: 16, fontWeight: '700' },
});
