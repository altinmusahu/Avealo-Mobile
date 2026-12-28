import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { formatDate, formatMoney, useI18n } from '@/i18n';
import type { OrderDetail, OrderLine, OrderLineEsim } from '@/services/account/accountTypes';
import DestinationFlag from '../destinations/components/DestinationFlag';
import { LoadingState, MessageState } from '../destinations/components/StateViews';
import { daysLabel, planSizeLabel } from '../destinations/lib/catalogueLogic';
import { colors } from '../destinations/theme';
import { StatusBadge } from '../esims/components/EsimParts';
import { ESIM_TONE, ORDER_TONE } from '../esims/lib/esimFormat';
import AccountScaffold from './components/AccountScaffold';
import { isPreparing, useOrderDetailViewModel } from './viewModels/useOrderDetailViewModel';

type ViewModel = ReturnType<typeof useOrderDetailViewModel>;

/** White border around the QR code; scanners need it to find the code. */
const QUIET_ZONE = 16;
/** Matches AccountScaffold's web column. */
const MAX_COLUMN = 540;

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const vm = useOrderDetailViewModel(id);
  const { t } = useI18n();
  const order = vm.order;

  return (
    <AccountScaffold
      title={order?.orderNumber ?? t.orders.detail.title}
      notice={vm.notice}
      refreshing={vm.refreshing}
      onRefresh={order ? vm.refresh : undefined}
    >
      {vm.loading ? (
        <LoadingState label={t.orders.detail.loading} />
      ) : vm.unverified ? (
        <MessageState
          icon="mail-unread-outline"
          title={t.orders.verifyTitle}
          body={t.orders.verifyBody}
          actionLabel={t.orders.verifyAction}
          onAction={vm.verifyEmail}
        />
      ) : vm.notFound ? (
        <MessageState
          icon="search-outline"
          title={t.orders.detail.notFoundTitle}
          body={t.orders.detail.notFoundBody}
          actionLabel={t.orders.detail.backToOrders}
          onAction={vm.backToOrders}
        />
      ) : !order ? (
        <MessageState
          title={t.orders.detail.loadFailed}
          body={vm.error ?? undefined}
          actionLabel={t.common.tryAgain}
          onAction={vm.retry}
        />
      ) : (
        <>
          <OrderHeader order={order} />
          {order.items.map((item) => (
            <ItemCard key={item.id} item={item} vm={vm} />
          ))}
          {order.invoiceUrl ? (
            <ActionButton
              icon="document-text-outline"
              label={t.orders.downloadInvoice}
              busy={vm.downloading}
              onPress={vm.downloadInvoice}
            />
          ) : null}
        </>
      )}
    </AccountScaffold>
  );
}

function OrderHeader({ order }: { order: OrderDetail }) {
  const { t } = useI18n();
  return (
    <View style={styles.card}>
      <View style={styles.headerTop}>
        <View style={styles.flex}>
          <Text accessibilityRole="header" style={styles.orderNumber}>{order.orderNumber}</Text>
          <Text style={styles.muted}>{formatDate(order.createdAt)}</Text>
        </View>
        <Text style={styles.total}>{formatMoney(order.totalMinor, order.currency)}</Text>
      </View>
      <StatusBadge label={t.orderStatus[order.status]} tone={ORDER_TONE[order.status]} />
      <Text selectable style={styles.muted}>{t.orders.detail.sentTo(order.email)}</Text>
    </View>
  );
}

function ItemCard({ item, vm }: { item: OrderLine; vm: ViewModel }) {
  const { t } = useI18n();
  const d = t.orders.detail;

  return (
    <View style={styles.card}>
      <View style={styles.itemHead}>
        <DestinationFlag code={item.flagCode} size={40} />
        <View style={styles.flex}>
          <Text style={styles.itemLabel}>{item.label}</Text>
          <Text style={styles.muted}>{item.countryName}</Text>
        </View>
      </View>

      <View style={styles.facts}>
        <Fact label={d.data} value={planSizeLabel(item.dataTotalMb, t)} />
        <Fact label={d.validity} value={daysLabel(item.validityDays, t)} />
      </View>

      {item.esim ? (
        <EsimBlock esim={item.esim} vm={vm} />
      ) : item.status === 'FAILED' ? (
        <View style={[styles.state, styles.stateError]}>
          <Ionicons name="alert-circle-outline" size={22} color={colors.danger} />
          <Text style={styles.stateText}>{d.failed}</Text>
          <Pressable accessibilityRole="link" onPress={vm.contactSupport} hitSlop={8}>
            <Text style={styles.link}>{t.common.contactSupport}</Text>
          </Pressable>
        </View>
      ) : isPreparing(item) ? (
        <View style={styles.state} accessibilityLiveRegion="polite">
          {vm.pollTimedOut ? (
            <>
              <Ionicons name="time-outline" size={22} color={colors.warning} />
              <Text style={styles.stateText}>{d.slowBody}</Text>
              <Pressable accessibilityRole="button" onPress={vm.checkAgain} hitSlop={8}>
                <Text style={styles.link}>{d.checkAgain}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <ActivityIndicator color={colors.blue} />
              <Text style={styles.stateTitle}>{d.preparingTitle}</Text>
              <Text style={styles.stateText}>{d.preparingBody}</Text>
            </>
          )}
        </View>
      ) : item.status === 'FULFILLED' ? (
        // Delivered without an eSIM of its own: a top-up.
        <View style={styles.state}>
          <Ionicons name="checkmark-circle-outline" size={22} color={colors.success} />
          <Text style={styles.stateText}>{d.topUpAdded}</Text>
        </View>
      ) : null}
    </View>
  );
}

function EsimBlock({ esim, vm }: { esim: OrderLineEsim; vm: ViewModel }) {
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const d = t.orders.detail;
  const canInstall = vm.canInstall(esim.lpaString);
  // Screen padding (2×16) and card padding (2×16) around the code and its quiet zone.
  const qrSize = Math.min(300, Math.min(width, MAX_COLUMN) - 64 - QUIET_ZONE * 2);

  return (
    <View style={styles.esim}>
      <StatusBadge label={t.esims.status[esim.status]} tone={ESIM_TONE[esim.status]} />
      <View style={styles.qr} accessible accessibilityRole="image" accessibilityLabel={t.install.qrLabel}>
        <QRCode value={esim.lpaString} size={qrSize} quietZone={QUIET_ZONE} color="#000000" backgroundColor="#ffffff" ecl="M" />
      </View>
      <Text style={styles.hint}>{canInstall ? t.install.otherPhone : t.install.scan}</Text>

      <View style={styles.iccid}>
        <Text style={styles.iccidLabel}>{d.iccid}</Text>
        <Text selectable style={styles.iccidValue}>{esim.iccid}</Text>
      </View>

      <View style={styles.actions}>
        {canInstall ? (
          <ActionButton primary icon="download-outline" label={d.install} onPress={() => vm.install(esim.lpaString)} />
        ) : null}
        <ActionButton icon="copy-outline" label={d.copyCode} onPress={() => vm.copyCode(esim.lpaString)} />
      </View>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  primary = false,
  busy = false,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  primary?: boolean;
  busy?: boolean;
}) {
  const color = primary ? colors.white : colors.blue;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, primary ? styles.buttonPrimary : styles.buttonSoft, pressed && styles.pressed]}
    >
      {busy ? <ActivityIndicator color={color} /> : <Ionicons name={icon} size={19} color={color} />}
      <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12 },
  headerTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  orderNumber: { color: colors.navy, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  total: { color: colors.navy, fontSize: 18, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  itemHead: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  itemLabel: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  facts: { flexDirection: 'row', gap: 10 },
  fact: { flex: 1, gap: 2, padding: 12, borderRadius: 14, backgroundColor: colors.paper },
  factLabel: { color: colors.muted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  factValue: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  esim: { gap: 12, alignItems: 'center' },
  qr: { backgroundColor: '#ffffff', borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  iccid: { alignSelf: 'stretch', gap: 2, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  iccidLabel: { color: colors.muted, fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
  iccidValue: { color: colors.navy, fontSize: 14, fontFamily: mono },
  actions: { alignSelf: 'stretch', gap: 10 },
  button: {
    minHeight: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonPrimary: { backgroundColor: colors.blue },
  buttonSoft: { backgroundColor: colors.chip },
  buttonLabel: { fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.85 },
  state: { alignItems: 'center', gap: 8, padding: 16, borderRadius: 14, backgroundColor: colors.paper },
  stateError: { backgroundColor: colors.dangerSoft },
  stateTitle: { color: colors.navy, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.navy, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  link: { color: colors.blue, fontSize: 14, fontWeight: '700', paddingVertical: 4 },
});
