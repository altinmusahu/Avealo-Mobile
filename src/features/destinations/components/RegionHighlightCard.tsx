import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useI18n } from '@/i18n';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { formatPrice } from '../lib/catalogueLogic';
import { colors } from '../theme';

type Theme = { top: string; glow: string; glow2: string };

/** One soft colour mood per featured plan; the bottom always fades into the same deep navy. */
const THEMES: Record<string, Theme> = {
  'europe-plus': { top: '#7a5fa6', glow: '#f0b9c3', glow2: '#5b6fd0' },
  balkans: { top: '#9b6f66', glow: '#f2b08f', glow2: '#6a6fc4' },
  'asia-pacific': { top: '#4c8a80', glow: '#9fd8a8', glow2: '#4f66c2' },
  'middle-east': { top: '#a27c55', glow: '#f5c77e', glow2: '#7a5fb8' },
  americas: { top: '#8285cc', glow: '#c3aef5', glow2: '#4b6bd0' },
  africa: { top: '#a06a48', glow: '#f7a35c', glow2: '#5e64c0' },
  global: { top: '#3f64a8', glow: '#74dcd3', glow2: '#7a5fd0' },
};
const FALLBACK_THEMES = Object.values(THEMES);

/** Big faded letters behind the title; Global gets a globe instead. */
const WATERMARKS: Record<string, string> = {
  'europe-plus': 'EU',
  balkans: 'BK',
  'asia-pacific': 'AS',
  'middle-east': 'ME',
  americas: 'AM',
  africa: 'AF',
};

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

type Props = { entry: CatalogueEntry; index: number; onPress: () => void };

/** Featured regional / global plan: mesh-gradient card with a large watermark. */
export default function RegionHighlightCard({ entry, index, onPress }: Props) {
  const { t, intl } = useI18n();
  const theme = THEMES[entry.slug] ?? FALLBACK_THEMES[index % FALLBACK_THEMES.length];
  const watermark = entry.kind === 'global' ? null : (WATERMARKS[entry.slug] ?? entry.code);
  // SVG ids are global on the web, so each card needs its own.
  const id = entry.slug.replace(/[^a-z0-9]/gi, '');
  const eyebrow = [
    entry.countryCount ? t.common.countries(entry.countryCount) : null,
    entry.kind === 'global' ? t.catalogue.globalEsim : t.catalogue.regionalEsim,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.catalogue.exploreLabel(entry.name, eyebrow)}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`base-${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.top} />
            <Stop offset="0.58" stopColor="#3a468c" />
            <Stop offset="1" stopColor="#151a46" />
          </LinearGradient>
          <RadialGradient id={`glow-${id}`} cx="72" cy="22" r="48" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={theme.glow} stopOpacity="0.7" />
            <Stop offset="1" stopColor={theme.glow} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`glow2-${id}`} cx="12" cy="58" r="42" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={theme.glow2} stopOpacity="0.55" />
            <Stop offset="1" stopColor={theme.glow2} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#base-${id})`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#glow-${id})`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#glow2-${id})`} />
      </Svg>

      <View style={styles.watermark} pointerEvents="none" accessible={false}>
        {watermark ? (
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.watermarkText}>{watermark}</Text>
        ) : (
          <Ionicons name="globe-outline" size={96} color="rgba(255,255,255,0.28)" />
        )}
      </View>

      <View>
        <Text numberOfLines={1} style={styles.eyebrow}>{eyebrow.toLocaleUpperCase(intl)}</Text>
        <Text numberOfLines={1} style={styles.name}>{entry.name}</Text>
        <View style={styles.cta}>
          <Text style={styles.ctaLabel}>
            {entry.priceFrom !== null ? t.common.From(formatPrice(entry.priceFrom)) : t.catalogue.explorePlans}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={colors.white} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 236,
    height: 200,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 18,
    justifyContent: 'flex-end',
    backgroundColor: '#151a46',
    shadowColor: '#151a46',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  watermark: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingBottom: 46,
  },
  watermarkText: {
    color: 'rgba(255,255,255,0.14)',
    fontSize: 118,
    fontWeight: '800',
    letterSpacing: -4,
  },
  eyebrow: {
    color: colors.teal,
    fontFamily: mono,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  name: {
    color: colors.white,
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: 6,
  },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  ctaLabel: { color: colors.white, fontSize: 14, fontWeight: '700' },
});
