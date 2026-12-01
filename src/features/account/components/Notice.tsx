import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../destinations/theme';

export type NoticeTone = 'success' | 'error';
export type NoticeState = { message: string; tone: NoticeTone; id: number } | null;

/** A short confirmation ("Language saved") that hides itself, like the web's toast. */
export function useNotice(durationMs = 2800) {
  const [notice, setNotice] = useState<NoticeState>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function show(message: string, tone: NoticeTone = 'success') {
    if (timer.current) clearTimeout(timer.current);
    setNotice({ message, tone, id: Date.now() });
    timer.current = setTimeout(() => setNotice(null), tone === 'error' ? durationMs * 1.6 : durationMs);
  }

  return { notice, show };
}

export function Notice({ notice }: { notice: NoticeState }) {
  if (!notice) return null;
  const error = notice.tone === 'error';
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole={error ? 'alert' : 'text'}
      style={[styles.toast, error && styles.toastError]}
    >
      <Ionicons name={error ? 'alert-circle' : 'checkmark-circle'} size={19} color={colors.white} />
      <Text style={styles.text}>{notice.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: colors.navy,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  toastError: { backgroundColor: colors.danger },
  text: { flex: 1, color: colors.white, fontSize: 14, fontWeight: '600', lineHeight: 19 },
});
