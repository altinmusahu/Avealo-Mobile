import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import { useCurrency } from '@/state/currency';
import ChargedInDollars from '../../currency/ChargedInDollars';
import { daysLabel, planSizeLabel } from '../../destinations/lib/catalogueLogic';
import { colors } from '../../destinations/theme';
import type { TopUpPhase, useTopUpViewModel } from '../viewModels/useTopUpViewModel';

type Props = { vm: ReturnType<typeof useTopUpViewModel> };

/** The refills this eSIM accepts. Hidden when there are none. */
export function TopUpCard({ vm }: Props) {
  const { t } = useI18n();
  const { price, usdPrice } = useCurrency();
  const { options, selected } = vm;
  if (!options.length || !selected) return null;

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>{t.esim.topUp.title}</Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {options.map((option) => {
          const active = option.id === selected.id;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: active, disabled: vm.submitting }}
              accessibilityLabel={`${planSizeLabel(option.dataMb, t)}, ${daysLabel(option.extraDays, t)}, ${price(option.priceMinor)}`}
              disabled={vm.submitting}
              onPress={() => vm.select(option.id)}
              style={[styles.option, active && styles.optionActive]}
            >
              <Ionicons
                name={active ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={active ? colors.blue : colors.faint}
              />
              <View style={styles.optionText}>
                <Text style={styles.optionData}>{planSizeLabel(option.dataMb, t)}</Text>
                <Text style={styles.small}>{daysLabel(option.extraDays, t)}</Text>
              </View>
              <Text style={styles.optionPrice}>{price(option.priceMinor)}</Text>
            </Pressable>
          );
        })}
      </View>
      {vm.info ? <Text accessibilityLiveRegion="polite" style={styles.info}>{vm.info}</Text> : null}
      {vm.error ? <Text accessibilityRole="alert" style={styles.error}>{vm.error}</Text> : null}
      <ChargedInDollars usdMinor={selected.priceMinor} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: vm.submitting, busy: vm.submitting }}
        disabled={vm.submitting}
        onPress={vm.pay}
        style={({ pressed }) => [styles.button, (pressed || vm.submitting) && styles.pressed]}
      >
        {vm.submitting ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.buttonLabel}>
            {t.esim.topUp.pay(planSizeLabel(selected.dataMb, t), usdPrice(selected.priceMinor))}
          </Text>
        )}
      </Pressable>
      <Text style={styles.small}>{t.esim.topUp.note}</Text>
    </View>
  );
}

const ICONS: Record<TopUpPhase, { name: ComponentProps<typeof Ionicons>['name']; color: string }> = {
  confirming: { name: 'hourglass-outline', color: colors.blue },
  adding: { name: 'hourglass-outline', color: colors.blue },
  added: { name: 'checkmark-circle', color: colors.success },
  failed: { name: 'alert-circle', color: colors.danger },
  refunded: { name: 'alert-circle', color: colors.warning },
  unconfirmed: { name: 'alert-circle', color: colors.warning },
  slow: { name: 'alert-circle', color: colors.warning },
};

/** What happened to the top-up just paid for. */
export function TopUpStatus({ vm }: Props) {
  const { t } = useI18n();
  if (!vm.phase) return null;
  const copy = t.esim.topUp.phases[vm.phase];
  const icon = ICONS[vm.phase];
  return (
    <View accessibilityLiveRegion="polite" style={[styles.card, styles.status]}>
      {vm.inProgress ? <ActivityIndicator color={colors.blue} /> : <Ionicons name={icon.name} size={30} color={icon.color} />}
      <Text style={styles.title}>{copy.title}</Text>
      <Text style={styles.body}>{copy.body}</Text>
      {vm.checkAgain && (
        <Pressable accessibilityRole="button" onPress={vm.checkAgain} hitSlop={8}>
          <Text style={styles.link}>{t.order.checkAgain}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 18, gap: 12 },
  status: { alignItems: 'center' },
  title: { color: colors.navy, fontSize: 17, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  options: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionActive: { borderColor: colors.blue },
  optionText: { flex: 1, gap: 2 },
  optionData: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  optionPrice: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  small: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  info: { color: colors.warning, fontSize: 13, lineHeight: 19 },
  error: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  button: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blue },
  pressed: { opacity: 0.8 },
  buttonLabel: { color: colors.white, fontSize: 15, fontWeight: '700' },
  link: { color: colors.blue, fontSize: 14, fontWeight: '700' },
});
