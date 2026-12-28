import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { useCurrency } from '@/state/currency';
import { entrySubtitle, flagCodeOf } from '../lib/catalogueLogic';
import { colors, radius } from '../theme';
import DestinationFlag from './DestinationFlag';

type Props = { entry: CatalogueEntry; onPress: () => void };

/** One destination in a list: flag, name, "from €x" or region, chevron. */
export default function DestinationRow({ entry, onPress }: Props) {
  const { t } = useI18n();
  const { price } = useCurrency();
  const subtitle = entrySubtitle(entry, t, price);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entry.name}, ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <DestinationFlag code={flagCodeOf(entry)} size={38} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>{entry.name}</Text>
        <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderRadius: radius.row,
  },
  pressed: { opacity: 0.75 },
  text: { flex: 1, gap: 2 },
  name: { color: colors.navy, fontSize: 15, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 12 },
});
