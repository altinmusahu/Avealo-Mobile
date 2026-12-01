import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, isValidElement, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../destinations/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** An inset grouped list section, iOS Settings style. */
export function SettingsGroup({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={styles.group}>
      {title ? (
        <Text accessibilityRole="header" style={styles.groupTitle}>{title.toUpperCase()}</Text>
      ) : null}
      <View style={styles.card}>
        {rows.map((row, index) => (
          <View key={row.key ?? index}>
            {index > 0 && <View style={styles.divider} />}
            {row}
          </View>
        ))}
      </View>
      {footer ? <Text style={styles.footer}>{footer}</Text> : null}
    </View>
  );
}

type RowProps = {
  icon?: IconName;
  label: string;
  /** Secondary text under the label. */
  detail?: string;
  /** Short value on the right ("English"). */
  value?: string;
  badge?: string;
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** Opens a web page rather than a screen. */
  external?: boolean;
  accessibilityHint?: string;
};

export function SettingsRow({
  icon,
  label,
  detail,
  value,
  badge,
  onPress,
  destructive,
  disabled,
  loading,
  external,
  accessibilityHint,
}: RowProps) {
  const tint = destructive ? colors.danger : colors.blue;
  const content = (
    <>
      {icon && (
        <View style={[styles.icon, destructive && styles.iconDanger]}>
          <Ionicons name={icon} size={19} color={disabled ? colors.faint : tint} />
        </View>
      )}
      <View style={styles.text}>
        <Text style={[styles.label, destructive && styles.labelDanger, disabled && styles.labelDisabled]}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {badge ? <Text style={styles.badge}>{badge}</Text> : null}
      {value ? <Text numberOfLines={1} style={styles.value}>{value}</Text> : null}
      {loading ? (
        <ActivityIndicator color={colors.blue} />
      ) : onPress && !disabled ? (
        <Ionicons name={external ? 'open-outline' : 'chevron-forward'} size={external ? 16 : 18} color={colors.faint} />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={[label, detail, value, badge].filter(Boolean).join(', ')}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={[label, value, badge].filter(Boolean).join(', ')}
      accessibilityHint={accessibilityHint ?? detail}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

/** A selectable option in a list (language, currency). */
export function RadioRow({ label, detail, selected, onPress, disabled }: {
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {selected && <Ionicons name="checkmark" size={21} color={colors.blue} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  groupTitle: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, paddingHorizontal: 6 },
  card: { backgroundColor: colors.card, borderRadius: 18, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 62 },
  footer: { color: colors.muted, fontSize: 12, lineHeight: 17, paddingHorizontal: 6 },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pressed: { backgroundColor: '#f2f4f8' },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#eaf0f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDanger: { backgroundColor: colors.dangerSoft },
  text: { flex: 1, gap: 2 },
  label: { color: colors.navy, fontSize: 15, fontWeight: '600' },
  labelDanger: { color: colors.danger },
  labelDisabled: { color: colors.faint },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  value: { color: colors.muted, fontSize: 14, maxWidth: '45%' },
  badge: {
    color: colors.muted,
    backgroundColor: colors.chip,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
});
