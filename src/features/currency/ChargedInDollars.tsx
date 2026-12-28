import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { useI18n } from '@/i18n';
import { useCurrency } from '@/state/currency';
import { colors } from '../destinations/theme';

type Props = { usdMinor: number; style?: StyleProp<TextStyle> };

/** What will really be charged, wherever the price shown is a conversion. */
export default function ChargedInDollars({ usdMinor, style }: Props) {
  const { t } = useI18n();
  const { currency, usdPrice } = useCurrency();
  if (currency === 'USD') return null;
  return <Text style={[styles.note, style]}>{t.common.chargedInUsd(usdPrice(usdMinor))}</Text>;
}

const styles = StyleSheet.create({
  note: { color: colors.muted, fontSize: 12, lineHeight: 17 },
});
