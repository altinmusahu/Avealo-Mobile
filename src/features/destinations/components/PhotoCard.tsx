import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { useCurrency } from '@/state/currency';
import { flagCodeOf } from '../lib/catalogueLogic';
import { colors } from '../theme';
import DestinationFlag from './DestinationFlag';
import DestinationPhoto from './DestinationPhoto';

type Props = { entry: CatalogueEntry; onPress: () => void; width?: number };

/** Popular destination: tall photo card with the flag and name over a shade. */
export default function PhotoCard({ entry, onPress, width = 148 }: Props) {
  const { t } = useI18n();
  const { price } = useCurrency();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={entry.name}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
    >
      <DestinationPhoto entry={entry} />
      <LinearGradient colors={['rgba(10,20,39,0.05)', 'rgba(10,20,39,0.85)']} style={StyleSheet.absoluteFill} />
      <DestinationFlag code={flagCodeOf(entry)} size={30} ring />
      <View>
        <Text numberOfLines={1} style={styles.name}>{entry.name}</Text>
        {entry.fromPriceMinor !== null && (
          <Text style={styles.price}>{t.common.from(price(entry.fromPriceMinor))}</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    aspectRatio: 0.68,
    borderRadius: 20,
    overflow: 'hidden',
    padding: 12,
    justifyContent: 'space-between',
    backgroundColor: '#b7c8d7',
  },
  pressed: { opacity: 0.85 },
  name: { color: colors.white, fontSize: 15, fontWeight: '700' },
  price: { color: '#d9e2f0', fontSize: 12, marginTop: 2 },
});
