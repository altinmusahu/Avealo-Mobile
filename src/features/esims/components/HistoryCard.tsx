import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMoney, useI18n } from '@/i18n';
import type { EsimHistoryEntry } from '@/services/account/accountTypes';
import { planSizeLabel } from '../../destinations/lib/catalogueLogic';
import { colors } from '../../destinations/theme';
import { formatDate } from '../lib/esimFormat';

type Props = {
  history: EsimHistoryEntry[];
  /** The order whose invoice is being downloaded. */
  downloading: string | null;
  onInvoice: (invoiceUrl: string | null, orderNumber: string) => void;
};

/** The purchase and every top-up, in the amount and currency that were paid. */
export default function HistoryCard({ history, downloading, onInvoice }: Props) {
  const { t, locale } = useI18n();
  if (!history.length) return null;
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>{t.esim.history}</Text>
      {history.map((entry) => {
        const data = planSizeLabel(entry.dataMb, t);
        return (
          <View key={entry.id} style={styles.row}>
            <View style={styles.text}>
              <Text style={styles.label}>
                {entry.kind === 'TOP_UP' ? t.esim.topUpEntry(data) : t.esim.purchase(data)}
              </Text>
              <Text style={styles.small}>{formatDate(entry.createdAt)} · {entry.orderNumber}</Text>
              {entry.pending && <Text style={styles.pending}>{t.esim.beingAdded}</Text>}
            </View>
            <Text style={styles.amount}>{formatMoney(entry.amountMinor, entry.currency, locale)}</Text>
            {entry.invoiceUrl ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t.orders.downloadInvoice}, ${entry.orderNumber}`}
                disabled={downloading !== null}
                hitSlop={10}
                onPress={() => onInvoice(entry.invoiceUrl, entry.orderNumber)}
              >
                {downloading === entry.orderNumber ? (
                  <ActivityIndicator size="small" color={colors.blue} />
                ) : (
                  <Ionicons name="download-outline" size={20} color={colors.blue} />
                )}
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 18, gap: 12 },
  title: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  text: { flex: 1, gap: 2 },
  label: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  small: { color: colors.muted, fontSize: 12 },
  pending: { color: colors.warning, fontSize: 12, fontWeight: '700' },
  amount: { color: colors.navy, fontSize: 14, fontWeight: '700' },
});
