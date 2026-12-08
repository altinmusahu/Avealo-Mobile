import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import type { EsimSummary } from '@/services/account/accountTypes';
import { colors } from '../../destinations/theme';
import { formatData, remainingShare, TONES } from '../lib/esimFormat';

export function StatusBadge({ label, tone }: { label: string; tone: keyof typeof TONES }) {
  const { color, background } = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

/** Data left bar; unlimited plans show a label instead. */
export function UsageBar({ esim }: { esim: Pick<EsimSummary, 'dataTotalMb' | 'dataUsedMb'> }) {
  const { t } = useI18n();
  const share = remainingShare(esim);
  if (share === null) {
    return <Text style={styles.usageLabel}>{t.esims.unlimitedUsed(formatData(esim.dataUsedMb))}</Text>;
  }
  const percent = Math.round(share * 100);
  return (
    <View style={styles.usage}>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={t.esims.dataRemaining}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <Text style={styles.usageLabel}>
        {t.esims.left(formatData(Math.max(0, esim.dataTotalMb! - esim.dataUsedMb)), formatData(esim.dataTotalMb!))}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 18,
    paddingHorizontal: 9,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  usage: { gap: 6 },
  track: { height: 9, borderRadius: 5, backgroundColor: '#d7deea', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5, backgroundColor: colors.teal },
  usageLabel: { color: colors.muted, fontSize: 12 },
});
