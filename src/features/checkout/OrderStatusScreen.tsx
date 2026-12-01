import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SITE_URL } from '@/config/env';
import { colors } from '../destinations/theme';
import InstallBlock from './components/InstallBlock';
import { formatMoney } from './lib/esimInstall';
import { useOrderStatusViewModel, type OrderPhase } from './viewModels/useOrderStatusViewModel';

const openHelp = () => WebBrowser.openBrowserAsync(`${SITE_URL}/faq/?article=qr-wont-scan`);
const openSupport = () => WebBrowser.openBrowserAsync(`${SITE_URL}/contact/?topic=billing`);

type Tone = 'progress' | 'ok' | 'warn' | 'error';

const COPY: Record<OrderPhase, { tone: Tone; title: string; body: string }> = {
  checking: { tone: 'progress', title: 'Confirming your payment…', body: 'This only takes a moment.' },
  unconfirmable: {
    tone: 'warn',
    title: 'We’ll email you your eSIM',
    body: 'The app can’t confirm orders yet. If you completed the payment, your eSIM and invoice are on their way to your email and will appear in My eSIMs.',
  },
  unpaid: {
    tone: 'warn',
    title: 'Your payment hasn’t gone through',
    body: 'You haven’t been charged. You can try again whenever you’re ready.',
  },
  preparing: {
    tone: 'progress',
    title: 'Preparing your eSIM…',
    body: 'Payment received. Our network partner is creating your eSIM, which usually takes a few seconds and at busy times a few minutes. This screen updates by itself.',
  },
  slow: {
    tone: 'warn',
    title: 'It’s taking longer than usual',
    body: 'Your payment is safe. We’ll email you the moment your eSIM is ready, and it will appear in My eSIMs.',
  },
  ready: { tone: 'ok', title: 'You’re all set!', body: 'Payment received and your eSIM is ready. We’ve also emailed it to you.' },
  failed: {
    tone: 'error',
    title: 'We couldn’t issue your eSIM',
    body: 'Your payment went through, but our network partner couldn’t create the eSIM. Our team has been alerted and will issue it or refund you in full. You don’t need to do anything.',
  },
  refunded: { tone: 'warn', title: 'This order was refunded', body: 'The refund goes back to your original payment method.' },
  error: {
    tone: 'error',
    title: 'We couldn’t check your order',
    body: 'If you were charged, your order is safe. It will appear in My eSIMs shortly.',
  },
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
  const copy = COPY[vm.phase];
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
            {vm.orderNumber ? <Meta label="Order" value={vm.orderNumber} /> : null}
            {vm.order && vm.phase !== 'unpaid' ? (
              <Meta label="Paid" value={formatMoney(vm.order.totalMinor, vm.order.currency)} />
            ) : null}
            {vm.order ? <Meta label="Email" value={vm.order.email} /> : null}
          </View>
        </View>

        <View style={styles.actions}>
          {vm.phase === 'ready' && (
            <>
              <Button primary label="Open My eSIMs" onPress={vm.openMyEsims} />
              <Button label="Installation help" onPress={openHelp} />
            </>
          )}
          {vm.phase === 'unpaid' && (
            <>
              <Button primary label="Try again" onPress={vm.tryAgain} />
              <Button label="I’ve paid — check again" onPress={vm.checkAgain} />
            </>
          )}
          {(vm.phase === 'preparing' || vm.phase === 'checking') && (
            <Button label="Go to My eSIMs" onPress={vm.openMyEsims} />
          )}
          {(vm.phase === 'slow' || vm.phase === 'unconfirmable' || vm.phase === 'refunded') && (
            <>
              <Button primary label="Go to My eSIMs" onPress={vm.openMyEsims} />
              {vm.phase === 'slow' && <Button label="Check again" onPress={vm.checkAgain} />}
            </>
          )}
          {(vm.phase === 'failed' || vm.phase === 'error') && (
            <>
              {vm.phase === 'error' && <Button primary label="Check again" onPress={vm.checkAgain} />}
              <Button primary={vm.phase === 'failed'} label="Contact support" onPress={openSupport} />
              <Button label="Go to My eSIMs" onPress={vm.openMyEsims} />
            </>
          )}
          <Pressable accessibilityRole="button" onPress={vm.done} hitSlop={8}>
            <Text style={styles.link}>Back to home</Text>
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
