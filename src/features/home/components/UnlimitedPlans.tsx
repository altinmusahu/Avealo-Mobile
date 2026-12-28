import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { useCurrency } from '@/state/currency';
import DestinationFlag from '../../destinations/components/DestinationFlag';
import { useUnlimitedPlans } from '../viewModels/useUnlimitedPlans';

/** Unlimited data plans at live prices, by trip length. Hidden when none are on sale. */
export default function UnlimitedPlans({ entries }: { entries: CatalogueEntry[] }) {
  const vm = useUnlimitedPlans(entries);
  const { t } = useI18n();
  const { price } = useCurrency();
  const copy = t.home.unlimited;
  const { active } = vm;
  if (!active) return null;

  return (
    <View style={styles.panel}>
      <View style={styles.eyebrowRow}>
        <Ionicons name="infinite" size={24} color={colors.teal} />
        <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {copy.title} <Text style={styles.accent}>{copy.titleAccent}</Text>
      </Text>
      <Text style={styles.lead}>{copy.lead}</Text>
      <View style={styles.benefits}>
        {copy.benefits.map((benefit) => (
          <View key={benefit} style={styles.benefit}>
            <Ionicons name="checkmark" size={16} color={colors.teal} />
            <Text style={styles.benefitText}>{benefit}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.question}>{copy.tripLength}</Text>
      <View style={styles.days}>
        {vm.tripLengths.map((days) => {
          const selected = days === active.days;
          return (
            <Pressable
              key={days}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => vm.setDays(days)}
              style={[styles.day, selected && styles.daySelected]}
            >
              <Text style={[styles.dayLabel, selected && styles.dayLabelSelected]}>{t.common.days(days)}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.offers}>
        {active.offers.map((offer) => (
          <Pressable
            key={offer.slug}
            accessibilityRole="button"
            onPress={() => vm.openOffer(offer)}
            style={({ pressed }) => [styles.offer, pressed && styles.pressed]}
          >
            <DestinationFlag code={offer.countryCode} size={34} />
            <View style={styles.place}>
              <Text numberOfLines={1} style={styles.name}>{offer.name}</Text>
              <Text style={styles.kind}>{offer.includesCalls ? copy.withCalls : copy.dataOnly}</Text>
            </View>
            <Text style={styles.price}>{price(offer.priceMinor)}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      <Pressable accessibilityRole="button" onPress={vm.seeAll} hitSlop={8}>
        <Text style={styles.seeAll}>{copy.seeAll}</Text>
      </Pressable>
      <Text style={styles.note}>{copy.note}</Text>
    </View>
  );
}

const colors = {
  navy: '#111d35',
  teal: '#49d4ca',
  chip: '#1e304f',
  soft: '#d4dbea',
  muted: '#65738b',
  white: '#ffffff',
};

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.navy, borderRadius: 24, padding: 20, gap: 14 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { color: colors.teal, fontSize: 13, fontWeight: '700' },
  title: { color: colors.white, fontSize: 24, fontWeight: '700', letterSpacing: -0.8 },
  accent: { color: colors.teal },
  lead: { color: colors.soft, fontSize: 14, lineHeight: 20 },
  benefits: { gap: 7 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  benefitText: { flex: 1, color: colors.white, fontSize: 13 },
  question: { color: colors.white, fontSize: 14, fontWeight: '700', marginTop: 4 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  day: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.chip },
  daySelected: { backgroundColor: colors.white },
  dayLabel: { color: colors.soft, fontSize: 13, fontWeight: '600' },
  dayLabelSelected: { color: colors.navy },
  offers: { gap: 8 },
  offer: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.white },
  pressed: { opacity: 0.85 },
  place: { flex: 1, gap: 2 },
  name: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  kind: { color: colors.muted, fontSize: 12 },
  price: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  seeAll: { color: colors.teal, fontSize: 14, fontWeight: '700' },
  note: { color: '#9fb0cc', fontSize: 11, lineHeight: 16 },
});
