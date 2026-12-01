import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  FeGaussianBlur,
  Filter,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { LEAF, LEAF_VIEW_BOX } from '../../welcome/brandPaths';
import type { Capital } from '../lib/countryMaps';
import { useCountryMap } from '../viewModels/useCountryMap';

const PIN_COLOR = '#6ee7d8';
const GLOBE_COLOR = 'rgba(160,180,255,0.7)';

/**
 * CSS `linear-gradient(160deg, …)` over the 200×200 box: the gradient line
 * runs through the centre at 160° and is long enough to reach the corners
 * (|W·sin| + |H·cos| = 256.4), as CSS does.
 */
const LINEAR = { x1: 56.2, y1: -20.5, x2: 143.8, y2: 220.5 };
/** CSS `radial-gradient(circle at 35% 25%, white .35, transparent 45%)`: farthest corner is 198.5 away. */
const HIGHLIGHT = { cx: 70, cy: 50, r: 198.5 };

type Props = { entry: Pick<CatalogueEntry, 'kind' | 'code'>; size: number };

/**
 * The country outline filled with the web's glowing blue gradient, with the
 * pulsing teal Avealo leaf on the capital. Regional / global plans and
 * countries without a map show a globe. Decorative: hidden from screen readers.
 */
export default function CountryMap({ entry, size }: Props) {
  const map = useCountryMap(entry);
  const ready = map.status === 'ready';
  const fade = useSharedValue(ready && map.cached ? 1 : 0);

  useEffect(() => {
    if (ready) fade.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [ready, fade]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const id = entry.code.toLowerCase();

  return (
    <View
      style={[styles.box, { width: size, height: size }]}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {map.status === 'globe' ? (
        <Ionicons name="globe-outline" size={size * 0.7} color={GLOBE_COLOR} />
      ) : ready ? (
        <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]}>
          {Platform.OS === 'android' && <AndroidGlow d={map.d} size={size} id={id} />}

          {/* iOS: two layered shadows; web: the site's CSS drop-shadows. */}
          <View style={[StyleSheet.absoluteFill, dropShadow]}>
            <View style={[StyleSheet.absoluteFill, blueGlow]}>
              <Svg width={size} height={size} viewBox="0 0 200 200">
                <Defs>
                  <LinearGradient id={`fill-${id}`} gradientUnits="userSpaceOnUse" {...LINEAR}>
                    <Stop offset="0" stopColor="#4f74ff" />
                    <Stop offset="0.55" stopColor="#2441d8" />
                    <Stop offset="1" stopColor="#1a2c9e" />
                  </LinearGradient>
                  <RadialGradient id={`shine-${id}`} gradientUnits="userSpaceOnUse" {...HIGHLIGHT}>
                    <Stop offset="0" stopColor="#ffffff" stopOpacity={0.35} />
                    <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                {/* Same as the web mask: gradient first, highlight on top, both clipped to the outline. */}
                <Path d={map.d} fill={`url(#fill-${id})`} />
                <Path d={map.d} fill={`url(#shine-${id})`} />
              </Svg>
            </View>
          </View>

          <CapitalPin capital={map.capital} size={size} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/**
 * Android has no coloured shadows, so the glow is a blurred copy of the
 * outline drawn behind it (in a larger canvas so the blur isn't clipped).
 * If a device can't apply the filter, the copy sits exactly under the shape
 * and stays invisible.
 */
function AndroidGlow({ d, size, id }: { d: string; size: number; id: string }) {
  const pad = size * 0.25;
  return (
    <Svg
      width={size + pad * 2}
      height={size + pad * 2}
      viewBox="-50 -50 300 300"
      style={{ position: 'absolute', left: -pad, top: -pad }}
    >
      <Defs>
        <Filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <FeGaussianBlur stdDeviation={11} />
        </Filter>
      </Defs>
      <G transform="translate(0 14)">
        <Path d={d} fill="#050a28" fillOpacity={0.35} filter={`url(#glow-${id})`} />
      </G>
      <Path d={d} fill="#7896ff" fillOpacity={0.6} filter={`url(#glow-${id})`} />
    </Svg>
  );
}

/** The logo's teal leaf on the capital (centre of the map when there's no capital), with a pulsing ring. */
function CapitalPin({ capital, size }: { capital: Capital | null; size: number }) {
  const reduceMotion = useReducedMotion();
  const pin = Math.max(18, size * 0.12);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    progress.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.out(Easing.ease) }), -1, false);
    return () => cancelAnimation(progress);
  }, [reduceMotion, progress]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.8 * (1 - progress.value),
    transform: [{ scale: 0.6 + 1.2 * progress.value }],
  }));

  return (
    <View
      style={{
        position: 'absolute',
        left: `${capital?.x ?? 50}%`,
        top: `${capital?.y ?? 50}%`,
        width: pin,
        height: pin,
        marginLeft: -pin / 2,
        marginTop: -pin / 2,
      }}
    >
      {!reduceMotion && (
        <Animated.View
          style={[
            styles.ring,
            { top: -pin * 0.1, left: -pin * 0.1, right: -pin * 0.1, bottom: -pin * 0.1, borderRadius: pin },
            ringStyle,
          ]}
        />
      )}
      <View style={[StyleSheet.absoluteFill, pinShadow]}>
        <View style={[StyleSheet.absoluteFill, pinGlow]}>
          <Svg width={pin} height={pin} viewBox={LEAF_VIEW_BOX}>
            <Path d={LEAF} fill={PIN_COLOR} />
          </Svg>
        </View>
      </View>
    </View>
  );
}

// Shadows: iOS draws them from the SVG's alpha (the views have no background);
// the web uses the site's exact CSS filters; Android gets AndroidGlow instead.
const blueGlow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: 'rgb(120,150,255)', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  web: { filter: 'drop-shadow(0 0 18px rgba(120,150,255,0.55))' },
  default: {},
});
const dropShadow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: 'rgb(5,10,40)', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 18 } },
  web: { filter: 'drop-shadow(0 18px 24px rgba(5,10,40,0.45))' },
  default: {},
});
const pinGlow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: PIN_COLOR, shadowOpacity: 0.85, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  web: { filter: 'drop-shadow(0 0 6px rgba(110,231,216,0.85))' },
  default: {},
});
const pinShadow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: 'rgb(5,10,40)', shadowOpacity: 0.5, shadowRadius: 4, shadowOffset: { width: 0, height: 3 } },
  web: { filter: 'drop-shadow(0 3px 6px rgba(5,10,40,0.5))' },
  default: {},
});

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 2, borderColor: PIN_COLOR },
});
