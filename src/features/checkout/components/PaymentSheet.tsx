import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { useI18n } from '@/i18n';
import { MessageState } from '../../destinations/components/StateViews';
import { colors } from '../../destinations/theme';
import { classifyPaymentUrl } from '../lib/paymentReturn';

type Props = {
  /** Paysera's hosted payment page; null hides the sheet. */
  url: string | null;
  /** Paysera sent the customer back as paid. `returnUrl` is the site's success link. */
  onPaid: (orderId: string, returnUrl: string) => void;
  /** Paysera sent the customer back as cancelled or failed. */
  onCancelled: () => void;
  /** Closed by the customer (✕, swipe down, Android back) before finishing. */
  onDismiss: () => void;
};

/**
 * Paysera's secure payment page in a sheet over checkout, so the customer types
 * their card without leaving the app. Card details stay between the customer and
 * Paysera: the page isn't read or scripted from here (that would also turn off
 * Apple Pay), only its navigation is watched to know when paying is over.
 */
export default function PaymentSheet({ url, onPaid, onCancelled, onDismiss }: Props) {
  const { t } = useI18n();
  const p = t.checkout.payment;
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  /** Remounts the WebView for "Try again". */
  const [attempt, setAttempt] = useState(0);
  /** Paysera can redirect more than once; act on the first ending only. */
  const finished = useRef(false);

  function reset() {
    finished.current = false;
    setLoading(true);
    setFailed(false);
  }

  /** Returns whether the WebView may load `target`. */
  function handle(target: string): boolean {
    const next = classifyPaymentUrl(target);
    if (next.kind === 'continue') return true;
    if (next.kind === 'external') {
      Linking.openURL(target).catch(() => undefined);
      return false;
    }
    if (!finished.current) {
      finished.current = true;
      if (next.kind === 'paid') onPaid(next.orderId, next.url);
      else onCancelled();
    }
    return false;
  }

  const onShouldStart = (request: ShouldStartLoadRequest) => handle(request.url);
  // Android doesn't ask onShouldStartLoadWithRequest for some redirects; this catches them.
  const onNavigation = (state: WebViewNavigation) => {
    if (classifyPaymentUrl(state.url).kind !== 'continue') handle(state.url);
  };

  return (
    <Modal
      visible={url !== null}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
      onRequestClose={onDismiss}
      onShow={reset}
    >
      <SafeAreaView style={styles.sheet} edges={Platform.OS === 'ios' ? ['bottom'] : ['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.grabber} />
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Ionicons name="lock-closed" size={15} color={colors.success} />
              <Text accessibilityRole="header" style={styles.title}>{p.title}</Text>
              <Text style={styles.provider}>· {p.provider}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={p.close}
              hitSlop={10}
              onPress={onDismiss}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={22} color={colors.navy} />
            </Pressable>
          </View>
        </View>

        {url && !failed ? (
          <View style={styles.body}>
            <WebView
              key={attempt}
              source={{ uri: url }}
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={onShouldStart}
              onNavigationStateChange={onNavigation}
              onLoadEnd={() => setLoading(false)}
              onError={() => setFailed(true)}
              onHttpError={(event) => {
                // Only the payment page itself failing matters, not one of its images.
                if (event.nativeEvent.url === url) setFailed(true);
              }}
              // Bank and 3-D Secure pages sometimes open in a "new window": keep them in the sheet.
              setSupportMultipleWindows={false}
              javaScriptCanOpenWindowsAutomatically
              // Google Pay on Android.
              paymentRequestEnabled
              // The customer's card is theirs: nothing is cached or shared with the app's cookies.
              incognito
              sharedCookiesEnabled={false}
              cacheEnabled={false}
              autoManageStatusBarEnabled={false}
              style={styles.web}
            />
            {loading ? (
              <View style={styles.loading} accessibilityRole="progressbar" accessibilityLabel={p.loading}>
                <ActivityIndicator color={colors.blue} />
                <Text style={styles.loadingText}>{p.loading}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <MessageState
            title={p.loadFailed}
            body={t.common.networkError}
            actionLabel={t.common.tryAgain}
            onAction={() => {
              reset();
              setAttempt((n) => n + 1);
            }}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.white },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: 8,
    marginBottom: 6,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  headerText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  provider: { color: colors.muted, fontSize: 14 },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8 },
  body: { flex: 1 },
  web: { flex: 1, backgroundColor: colors.white },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.white,
  },
  loadingText: { color: colors.muted, fontSize: 14 },
});
