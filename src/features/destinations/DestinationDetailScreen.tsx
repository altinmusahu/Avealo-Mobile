import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import type { CoverageCountry, PlanOption } from '@/services/catalogue/catalogueTypes';
import CountryMap from './components/CountryMap';
import DestinationFlag from './components/DestinationFlag';
import { LoadingState, MessageState, PreviewBanner } from './components/StateViews';
import { daysLabel, formatPrice, kindLabel, planSizeLabel } from './lib/catalogueLogic';
import { capitalFor } from './lib/countryMaps';
import { colors } from './theme';
import { useDestinationDetailViewModel } from './viewModels/useDestinationDetailViewModel';

const COVERAGE_PREVIEW = 8;

export default function DestinationDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const vm = useDestinationDetailViewModel(slug);
  const { t } = useI18n();
  const [showAllCoverage, setShowAllCoverage] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { width } = useWindowDimensions();
  // Like the web's clamp(): a square that grows with the screen (the web layout is capped at 540).
  const mapSize = Math.round(Math.min(170, Math.max(112, Math.min(width, 540) * 0.34)));

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/destinations'));

  if (!vm.entry) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <BackButton onPress={goBack} dark />
        {vm.loading ? (
          <LoadingState label={t.destination.loading} />
        ) : vm.notFound ? (
          <MessageState
            icon="map-outline"
            title={t.destination.notFound}
            body={t.destination.notFoundBody}
            actionLabel={t.destination.browse}
            onAction={() => router.replace('/destinations')}
          />
        ) : (
          <MessageState
            title={t.destination.loadFailed}
            body={vm.error ?? undefined}
            actionLabel={t.common.tryAgain}
            onAction={vm.retry}
          />
        )}
      </SafeAreaView>
    );
  }

  const { entry, selected } = vm;
  const coverage = showAllCoverage ? vm.coverage : vm.coverage.slice(0, COVERAGE_PREVIEW);
  const capital = entry.kind === 'country' ? capitalFor(entry.code) : null;

  return (
    <View style={[styles.screen, Platform.OS === 'web' && styles.webScreen]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.white} />
        }
      >
        <View style={styles.hero}>
          {/* Plain navy, no photo, so the country map and its glow stand out. */}
          <LinearGradient
            colors={['#1d2f5c', colors.navy, '#0c1529']}
            locations={[0, 0.55, 1]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView edges={['top', 'left', 'right']}>
            <BackButton onPress={goBack} />
            <View style={styles.heroBody}>
              {/* Title row as on the web: flag, kind and name beside the country map. */}
              <View style={styles.titleRow}>
                <View style={styles.titleText}>
                  <DestinationFlag entry={entry} size={52} ring />
                  <Text style={styles.kind}>
                    {kindLabel(entry, t)}
                    {entry.kind !== 'country' && entry.countryCount ? ` · ${t.common.countries(entry.countryCount)}` : ''}
                  </Text>
                  <Text
                    accessibilityRole="header"
                    accessibilityLabel={capital ? t.destination.capital(entry.name, capital.name) : entry.name}
                    style={styles.name}
                  >
                    {entry.name}
                  </Text>
                </View>
                <View style={styles.territory}>
                  <CountryMap entry={entry} size={mapSize} />
                </View>
              </View>
              <Text style={styles.intro}>{vm.intro}</Text>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.body}>
          {vm.isPreview && <PreviewBanner />}

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.cardTitle}>{t.destination.choosePlan}</Text>
            {vm.plansUnavailable ? (
              <Text style={styles.muted}>{t.destination.plansUnavailable}</Text>
            ) : !vm.plans.length ? (
              <Text style={styles.muted}>{t.destination.noPlans}</Text>
            ) : (
              <View accessibilityRole="radiogroup" style={styles.options}>
                {vm.plans.map((plan) => (
                  <PlanRow
                    key={plan.id}
                    plan={plan}
                    selected={plan.id === selected?.id}
                    onPress={() => vm.selectPlan(plan.id)}
                  />
                ))}
              </View>
            )}
          </View>

          {selected && (
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.cardTitle}>{t.destination.planDetails}</Text>
              {selected.details?.name ? <Text style={styles.planName}>{selected.details.name}</Text> : null}
              {vm.facts.map((fact) => (
                <View key={fact.label} style={styles.fact}>
                  <Text style={styles.factLabel}>{fact.label}</Text>
                  <Text style={[styles.factValue, fact.value === null && styles.factPending]}>
                    {fact.value ?? t.destination.notConfirmed}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {vm.coverage.length > 0 && (
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.cardTitle}>{t.destination.coverage}</Text>
              {coverage.map((country) => (
                <CoverageRow key={country.code} country={country} />
              ))}
              {vm.coverage.length > COVERAGE_PREVIEW && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setShowAllCoverage((value) => !value)}
                  hitSlop={6}
                >
                  <Text style={styles.link}>
                    {showAllCoverage ? t.destination.showFewer : t.destination.showAll(vm.coverage.length)}
                  </Text>
                </Pressable>
              )}
              {vm.pendingCoverage && (
                <Text style={styles.note}>{t.destination.pendingNote}</Text>
              )}
            </View>
          )}

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.cardTitle}>{t.destination.questions}</Text>
            {vm.faqs.map((faq, index) => {
              const open = openFaq === index;
              return (
                <View key={faq.question} style={styles.faq}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={() => setOpenFaq(open ? null : index)}
                    style={styles.faqHead}
                  >
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                    <Ionicons name={open ? 'remove' : 'add'} size={20} color={colors.blue} />
                  </Pressable>
                  {open && <Text style={styles.faqAnswer}>{faq.answer}</Text>}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {selected && (
        <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.buyBar}>
          <View style={styles.buyInner}>
            <View style={styles.buyText}>
              <Text style={styles.buyLabel}>
                {planSizeLabel(selected.dataGb, t)} · {daysLabel(selected.validityDays, t)}
              </Text>
              <Text style={styles.buyPrice}>
                {formatPrice(selected.price)} <Text style={styles.buyCurrency}>USD</Text>
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !vm.canBuy }}
              disabled={!vm.canBuy}
              onPress={vm.buy}
              style={({ pressed }) => [styles.buyButton, !vm.canBuy && styles.buyDisabled, pressed && styles.pressed]}
            >
              <Text style={styles.buyButtonLabel}>{vm.isPreview ? t.destination.previewOnly : t.destination.buy}</Text>
              {vm.canBuy && <Ionicons name="arrow-forward" size={18} color={colors.white} />}
            </Pressable>
          </View>
        </SafeAreaView>
      )}
    </View>
  );
}

function BackButton({ onPress, dark = false }: { onPress: () => void; dark?: boolean }) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.common.back}
      hitSlop={10}
      onPress={onPress}
      style={[styles.back, dark && styles.backDark]}
    >
      <Ionicons name="arrow-back" size={21} color={dark ? colors.navy : colors.white} />
    </Pressable>
  );
}

function PlanRow({ plan, selected, onPress }: { plan: PlanOption; selected: boolean; onPress: () => void }) {
  const { t } = useI18n();
  const calls = plan.details?.kind === 'number';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${planSizeLabel(plan.dataGb, t)}, ${daysLabel(plan.validityDays, t)}${calls ? t.destination.withCalls : ''}, ${formatPrice(plan.price)}`}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected && <View style={styles.radioDot} />}
      </View>
      <View style={styles.optionText}>
        <View style={styles.optionTop}>
          <Text style={styles.optionData}>{planSizeLabel(plan.dataGb, t)}</Text>
          {plan.mostPicked && <Text style={styles.badge}>{t.destination.mostPicked}</Text>}
        </View>
        <Text style={styles.optionDays}>
          {daysLabel(plan.validityDays, t)}
          {calls ? t.destination.callsAndNumber : ''}
        </Text>
      </View>
      <Text style={styles.optionPrice}>{formatPrice(plan.price)}</Text>
    </Pressable>
  );
}

const STATUS: Record<CoverageCountry['status'], { color: string; icon: 'checkmark-circle' | 'time-outline' | 'close-circle-outline' }> = {
  covered: { color: colors.success, icon: 'checkmark-circle' },
  pending: { color: colors.warning, icon: 'time-outline' },
  excluded: { color: colors.muted, icon: 'close-circle-outline' },
};

function CoverageRow({ country }: { country: CoverageCountry }) {
  const { t } = useI18n();
  const status = STATUS[country.status];
  const networks = country.status === 'covered' && country.networks?.length ? country.networks.join(' · ') : null;
  return (
    <View style={styles.coverageRow}>
      <DestinationFlag entry={{ kind: 'country', code: country.code }} size={26} />
      <View style={styles.coverageText}>
        <Text style={styles.coverageName}>{country.name}</Text>
        {networks ? <Text style={styles.coverageNetworks}>{networks}{country.technology ? ` · ${country.technology}` : ''}</Text> : null}
      </View>
      <View style={styles.coverageStatus}>
        <Ionicons name={status.icon} size={15} color={status.color} />
        <Text style={[styles.coverageLabel, { color: status.color }]}>{t.destination.coverageStatus[country.status]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  scroll: { paddingBottom: 24 },
  hero: { minHeight: 330, backgroundColor: colors.navy, overflow: 'hidden' },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 16,
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  backDark: { backgroundColor: colors.chip },
  heroBody: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 24, gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titleText: { flex: 1, gap: 6 },
  // Overlaps the hero padding a little, like the web's margin-block: -20px.
  territory: { marginVertical: -14 },
  kind: { color: colors.teal, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 8 },
  name: { color: colors.white, fontSize: 32, fontWeight: '700', letterSpacing: -1.4 },
  intro: { color: '#d4dbea', fontSize: 14, lineHeight: 21 },
  body: { paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 18, gap: 12 },
  cardTitle: { color: colors.navy, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  options: { gap: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionSelected: { borderColor: colors.blue, backgroundColor: '#f2f5fb' },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.blue },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.blue },
  optionText: { flex: 1, gap: 2 },
  optionTop: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  optionData: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  optionDays: { color: colors.muted, fontSize: 13 },
  optionPrice: { color: colors.blue, fontSize: 16, fontWeight: '700' },
  badge: {
    color: colors.navy,
    backgroundColor: colors.teal,
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  planName: { color: colors.muted, fontSize: 13, marginTop: -6 },
  fact: { gap: 2, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  factLabel: { color: colors.muted, fontSize: 12 },
  factValue: { color: colors.navy, fontSize: 14, lineHeight: 20 },
  factPending: { color: colors.faint, fontStyle: 'italic' },
  coverageRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  coverageText: { flex: 1 },
  coverageName: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  coverageNetworks: { color: colors.muted, fontSize: 12 },
  coverageStatus: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coverageLabel: { fontSize: 12, fontWeight: '600' },
  link: { color: colors.blue, fontSize: 14, fontWeight: '700' },
  note: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  faq: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  faqHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  faqQuestion: { flex: 1, color: colors.navy, fontSize: 14, fontWeight: '600' },
  faqAnswer: { color: colors.muted, fontSize: 14, lineHeight: 21, paddingBottom: 12 },
  buyBar: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#17244c',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  buyInner: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 10 },
  buyText: { flex: 1 },
  buyLabel: { color: colors.muted, fontSize: 12 },
  buyPrice: { color: colors.navy, fontSize: 22, fontWeight: '700' },
  buyCurrency: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  buyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.blue,
    borderRadius: 16,
    paddingHorizontal: 20,
    minHeight: 52,
  },
  buyDisabled: { backgroundColor: colors.faint },
  pressed: { opacity: 0.85 },
  buyButtonLabel: { color: colors.white, fontSize: 15, fontWeight: '700' },
});
