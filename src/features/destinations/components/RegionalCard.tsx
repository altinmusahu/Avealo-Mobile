import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { formatPrice, kindLabel } from '../lib/catalogueLogic';
import { colors } from '../theme';
import DestinationFlag from './DestinationFlag';

type Props = { entry: CatalogueEntry; onPress: () => void };

/** Regional or global plan: navy card with tag, country count and a preview of covered countries. */
export default function RegionalCard({ entry, onPress }: Props) {
  const { t } = useI18n();
  const covered = entry.coverage?.filter((country) => country.status === 'covered') ?? [];
  const preview = covered.slice(0, 4).map((country) => country.name).join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entry.name} ${kindLabel(entry, t)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <DestinationFlag entry={entry} size={34} />
        <Text style={styles.tag}>{entry.tagline ?? kindLabel(entry, t)}</Text>
      </View>
      <Text numberOfLines={1} style={styles.name}>{entry.name}</Text>
      {entry.countryCount ? <Text style={styles.meta}>{t.common.countries(entry.countryCount)}</Text> : null}
      {preview ? (
        <Text numberOfLines={1} style={styles.preview}>
          {t.catalogue.includes(`${preview}${covered.length > 4 ? '…' : ''}`)}
        </Text>
      ) : null}
      <View style={styles.foot}>
        <Text style={styles.price}>
          {entry.priceFrom !== null ? t.common.from(formatPrice(entry.priceFrom)) : t.catalogue.seePlans}
        </Text>
        <View style={styles.arrow}>
          <Ionicons name="arrow-forward" size={16} color={colors.navy} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.navy, borderRadius: 20, padding: 16, gap: 4 },
  pressed: { opacity: 0.85 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  tag: {
    color: colors.navy,
    backgroundColor: colors.teal,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  name: { color: colors.white, fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  meta: { color: '#c7d1e3', fontSize: 13 },
  preview: { color: '#9fb0cc', fontSize: 12 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  price: { color: colors.white, fontSize: 14, fontWeight: '600' },
  arrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
