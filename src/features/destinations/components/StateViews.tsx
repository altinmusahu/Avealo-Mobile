import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import { colors } from '../theme';

export function LoadingState({ label: custom }: { label?: string }) {
  const { t } = useI18n();
  const label = custom ?? t.catalogue.loading;
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.blue} />
      <Text style={styles.body}>{label}</Text>
    </View>
  );
}

type MessageProps = {
  icon?: ComponentProps<typeof Ionicons>['name'];
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function MessageState({ icon = 'cloud-offline-outline', title, body, actionLabel, onAction }: MessageProps) {
  return (
    <View style={styles.center} accessibilityRole="summary">
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={26} color={colors.blue} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonLabel}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 40, paddingHorizontal: 24 },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#e9eef6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { color: colors.navy, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  button: {
    marginTop: 8,
    backgroundColor: colors.blue,
    borderRadius: 12,
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  buttonLabel: { color: colors.white, fontSize: 14, fontWeight: '700' },
});
