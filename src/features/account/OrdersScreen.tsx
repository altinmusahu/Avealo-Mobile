import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../checkout/lib/esimInstall';
import { LoadingState, MessageState } from '../destinations/components/StateViews';
import { colors } from '../destinations/theme';
import { StatusBadge } from '../esims/components/EsimParts';
import { formatDate, ORDER_STATUS } from '../esims/lib/esimFormat';
import AccountScaffold from './components/AccountScaffold';
import { useOrdersViewModel } from './viewModels/useOrdersViewModel';

export default function OrdersScreen() {
  const vm = useOrdersViewModel();

  return (
    <AccountScaffold title="Orders & invoices" notice={vm.notice} refreshing={vm.refreshing} onRefresh={vm.refresh}>
      {vm.loading ? (
        <LoadingState label="Loading your orders…" />
      ) : vm.unavailable ? (
        <MessageState
          icon="receipt-outline"
          title="Orders are coming to the app"
          body="Your orders and PDF invoices are in My eSIMs on avealo.com, and every invoice is also attached to your confirmation email."
          actionLabel="Open on avealo.com"
          onAction={vm.openOnWeb}
        />
      ) : vm.error ? (
        <MessageState title="Couldn’t load your orders" body={vm.error} actionLabel="Try again" onAction={vm.retry} />
      ) : !vm.orders?.length ? (
        <MessageState icon="bag-outline" title="No orders yet" body="Orders appear here after you buy an eSIM." />
      ) : (
        <View style={styles.list}>
          {vm.orders.map((order) => {
            const status = ORDER_STATUS[order.status];
            const busy = vm.downloading === order.id;
            return (
              <View key={order.id} style={styles.card}>
                <View style={styles.head}>
                  <View style={styles.text}>
                    <Text style={styles.item}>{order.item}</Text>
                    <Text style={styles.meta}>{order.orderNumber} · {formatDate(order.createdAt)}</Text>
                  </View>
                  <Text style={styles.total}>{formatMoney(order.totalMinor, order.currency)}</Text>
                </View>
                <View style={styles.foot}>
                  <StatusBadge label={status.label} tone={status.tone} />
                  {order.invoiceUrl ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${vm.invoiceLabel} for order ${order.orderNumber}`}
                      accessibilityState={{ busy, disabled: Boolean(vm.downloading) }}
                      disabled={Boolean(vm.downloading)}
                      onPress={() => vm.downloadInvoice(order)}
                      style={({ pressed }) => [styles.invoice, pressed && styles.pressed]}
                    >
                      {busy ? (
                        <ActivityIndicator color={colors.blue} />
                      ) : (
                        <>
                          <Ionicons name="document-text-outline" size={17} color={colors.blue} />
                          <Text style={styles.invoiceLabel}>{vm.invoiceLabel}</Text>
                        </>
                      )}
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </AccountScaffold>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12 },
  head: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  text: { flex: 1, gap: 3 },
  item: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12 },
  total: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  invoice: {
    minHeight: 44,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.chip,
  },
  invoiceLabel: { color: colors.blue, fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
