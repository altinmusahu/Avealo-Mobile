import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { siteUrl, useI18n } from '@/i18n';
import { colors } from '../destinations/theme';
import InstallBlock from './components/InstallBlock';
import { formatMoney } from './lib/esimInstall';
import { useOrderStatusViewModel, type OrderPhase } from './viewModels/useOrderStatusViewModel';

const openHelp = () => WebBrowser.openBrowserAsync(siteUrl('/faq/?article=qr-wont-scan'));
const openSupport = () => WebBrowser.openBrowserAsync(siteUrl('/contact/?topic=billing'));

type Tone = 'progress' | 'ok' | 'warn' | 'error';

/** Badge style per phase; the title and body are in `t.order.phases`. */
const TONE: Record<OrderPhase, Tone> = {
  checking: 'progress',
  unconfirmable: 'warn',
  unpaid: 'warn',
  preparing: 'progress',
  slow: 'warn',
  ready: 'ok',
  failed: 'error',
  refunded: 'warn',
  error: 'error',
};

const BADGE: Record<Tone, { icon: ComponentProps<typeof Ionicons>['name']; color: string; background: string }> = {
  progress: { icon: 'hourglass-outline', color: colors.blue, background: '#e9eef6' },
  ok: { icon: 'checkmark', color: colors.white, background: colors.success },
  warn: { icon: 'alert', color: colors.warning, background: colors.warningSoft },
  error: { icon: 'alert', color: colors.danger, background: colors.dangerSoft },
};

export default function OrderStatusScreen() {
  const params = useLocalSearchParams<{
    orderId?: string;
    orderNumber?: string;
    sessionId?: string;
    session_id?: string;
    order?: string;
    slug?: string;
    planId?: string;
  }>();
  const vm = useOrderStatusViewModel({
    // Deep links from Stripe use snake_case (session_id, order); in-app navigation uses camelCase.
    orderId: params.orderId ?? params.order,
    orderNumber: params.orderNumber,
    sessionId: params.sessionId ?? params.session_id,
    slug: params.slug,
    planId: params.planId,
  });
  const { t } = useI18n();
  const copy = { tone: TONE[vm.phase], ...t.order.phases[vm.phase] };
  const badge = BADGE[copy.tone];
  const body = vm.phase === 'error' && vm.error ? `${vm.error} ${copy.body}` : copy.body;

  return (
    <SafeAreaView style={[styles.screen, Platform.OS === 'web' && styles.webScreen]} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={[styles.badge, { backgroundColor: badge.background }]}>
            {copy.tone === 'progress' ? (
              <ActivityIndicator color={colors.blue} />
            ) : (
              <Ionicons name={badge.icon} size={30} color={badge.color} />
            )}
          </View>
          <Text accessibilityRole="header" style={styles.title}>{copy.title}</Text>
          <Text accessibilityLiveRegion="polite" style={styles.body}>{body}</Text>
          {vm.item && vm.phase !== 'unpaid' ? <Text style={styles.plan}>{vm.item.label}</Text> : null}

          {vm.phase === 'ready' && vm.esim && <InstallBlock lpa={vm.esim.lpa} />}

          <View style={styles.meta}>
            {vm.orderNumber ? <Meta label={t.order.order} value={vm.orderNumber} /> : null}
            {vm.order && vm.phase !== 'unpaid' ? (
              <Meta label={t.order.paid} value={formatMoney(vm.order.totalMinor, vm.order.currency)} />
            ) : null}
            {vm.order ? <Meta label={t.order.email} value={vm.order.email} /> : null}
          </View>
        </View>

        <View style={styles.actions}>
          {vm.phase === 'ready' && (
            <>
              <Button primary label={t.order.openMyEsims} onPress={vm.openMyEsims} />
              <Button label={t.order.installHelp} onPress={openHelp} />
            </>
          )}
          {vm.phase === 'unpaid' && (
            <>
              <Button primary label={t.common.tryAgain} onPress={vm.tryAgain} />
              <Button label={t.order.paidCheckAgain} onPress={vm.checkAgain} />
            </>
          )}
          {(vm.phase === 'preparing' || vm.phase === 'checking') && (
            <Button label={t.order.goToMyEsims} onPress={vm.openMyEsims} />
          )}
          {(vm.phase === 'slow' || vm.phase === 'unconfirmable' || vm.phase === 'refunded') && (
            <>
              <Button primary label={t.order.goToMyEsims} onPress={vm.openMyEsims} />
              {vm.phase === 'slow' && <Button label={t.order.checkAgain} onPress={vm.checkAgain} />}
            </>
          )}
          {(vm.phase === 'failed' || vm.phase === 'error') && (
            <>
              {vm.phase === 'error' && <Button primary label={t.order.checkAgain} onPress={vm.checkAgain} />}
              <Button primary={vm.phase === 'failed'} label={t.common.contactSupport} onPress={openSupport} />
              <Button label={t.order.goToMyEsims} onPress={vm.openMyEsims} />
            </>
          )}
          {vm.canViewOrder && <Button label={t.order.viewOrder} onPress={vm.viewOrder} />}
          <Pressable accessibilityRole="button" onPress={vm.done} hitSlop={8}>
            <Text style={styles.link}>{t.order.backHome}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text selectable style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function Button({ label, onPress, primary = false }: { label: string; onPress: () => void; primary?: boolean }): ReactNode {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, primary ? styles.buttonPrimary : styles.buttonSoft, pressed && styles.pressed]}
    >
      <Text style={[styles.buttonLabel, primary && styles.buttonLabelPrimary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  content: { padding: 16, gap: 16, paddingTop: 28 },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 22, gap: 12, alignItems: 'center' },
  badge: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.navy, fontSize: 24, fontWeight: '700', letterSpacing: -0.8, textAlign: 'center' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  plan: { color: colors.navy, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  meta: { alignSelf: 'stretch', marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 10 },
  metaLabel: { color: colors.muted, fontSize: 13 },
  metaValue: { flexShrink: 1, color: colors.navy, fontSize: 13, fontWeight: '600', textAlign: 'right' },
  actions: { gap: 10 },
  button: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  buttonPrimary: { backgroundColor: colors.blue },
  buttonSoft: { backgroundColor: colors.chip },
  pressed: { opacity: 0.85 },
  buttonLabel: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  buttonLabelPrimary: { color: colors.white },
  link: { color: colors.blue, fontSize: 14, fontWeight: '600', textAlign: 'center', paddingVertical: 8 },
});
