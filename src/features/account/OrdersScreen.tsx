import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, formatMoney, useI18n } from '@/i18n';
import type { OrderSummary } from '@/services/account/accountTypes';
import { LoadingState, MessageState } from '../destinations/components/StateViews';
import { colors } from '../destinations/theme';
import { StatusBadge } from '../esims/components/EsimParts';
import { ORDER_TONE } from '../esims/lib/esimFormat';
import AccountScaffold from './components/AccountScaffold';
import { useOrdersViewModel } from './viewModels/useOrdersViewModel';

export default function OrdersScreen() {
  const vm = useOrdersViewModel();
  const { t } = useI18n();

  return (
    <AccountScaffold
      title={t.orders.title}
      refreshing={vm.refreshing}
      onRefresh={vm.orders ? vm.refresh : undefined}
      onEndReached={vm.loadMore}
    >
      {vm.loading ? (
        <LoadingState label={t.orders.loading} />
      ) : vm.unverified ? (
        <MessageState
          icon="mail-unread-outline"
          title={t.orders.verifyTitle}
          body={t.orders.verifyBody}
          actionLabel={t.orders.verifyAction}
          onAction={vm.verifyEmail}
        />
      ) : vm.error || !vm.orders ? (
        <MessageState title={t.orders.loadFailed} body={vm.error ?? undefined} actionLabel={t.common.tryAgain} onAction={vm.retry} />
      ) : vm.orders.length === 0 ? (
        <MessageState
          icon="bag-outline"
          title={t.orders.emptyTitle}
          body={t.orders.emptyBody}
          actionLabel={t.orders.browse}
          onAction={vm.browse}
        />
      ) : (
        <View style={styles.list}>
          {vm.orders.map((order) => (
            <OrderRow key={order.id} order={order} onPress={() => vm.openOrder(order)} />
          ))}

          {vm.loadingMore ? (
            <View style={styles.more} accessibilityRole="progressbar" accessibilityLabel={t.orders.loadingMore}>
              <ActivityIndicator color={colors.blue} />
            </View>
          ) : vm.moreFailed ? (
            <View style={styles.more}>
              <Text style={styles.moreText}>{t.orders.moreFailed}</Text>
              <MoreButton label={t.common.tryAgain} onPress={vm.retryMore} />
            </View>
          ) : vm.hasMore ? (
            // Scrolling loads the next page; the button is for screen readers and short screens.
            <View style={styles.more}>
              <MoreButton label={t.orders.showMore} onPress={vm.loadMore} />
            </View>
          ) : null}
        </View>
      )}
    </AccountScaffold>
  );
}

function OrderRow({ order, onPress }: { order: OrderSummary; onPress: () => void }) {
  const { t } = useI18n();
  const date = formatDate(order.createdAt);
  const total = formatMoney(order.totalMinor, order.currency);
  const status = t.orderStatus[order.status];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.orders.rowLabel(order.item, order.orderNumber, date, total, status)}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.head}>
        <View style={styles.text}>
          <Text style={styles.number}>{order.orderNumber}</Text>
          <Text style={styles.item}>{order.item}</Text>
          <Text style={styles.meta}>{date}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.faint} />
      </View>
      <View style={styles.foot}>
        <StatusBadge label={status} tone={ORDER_TONE[order.status]} />
        <Text style={styles.total}>{total}</Text>
      </View>
    </Pressable>
  );
}

function MoreButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
    >
      <Text style={styles.moreLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12 },
  pressed: { opacity: 0.8 },
  head: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  text: { flex: 1, gap: 3 },
  number: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  item: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  total: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  more: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  moreText: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  moreButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreLabel: { color: colors.blue, fontSize: 14, fontWeight: '700' },
});
