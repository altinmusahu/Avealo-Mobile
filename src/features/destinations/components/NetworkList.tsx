import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/i18n';
import { colors } from '../theme';

/** Longer lists, as on regional and global plans, open on request. */
const MAX_INLINE = 6;

/** A plan's mobile networks; none means they aren't confirmed yet. */
export default function NetworkList({ names }: { names: string[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  if (!names.length) return <Text style={[styles.text, styles.pending]}>{t.destination.notConfirmed}</Text>;
  if (names.length <= MAX_INLINE) return <Text style={styles.text}>{names.join(', ')}</Text>;
  return (
    <View style={styles.list}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        hitSlop={8}
        onPress={() => setOpen((value) => !value)}
        style={styles.toggle}
      >
        <Text style={styles.toggleLabel}>{t.destination.worksOnNetworks(names.length)}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.blue} />
      </Pressable>
      {open && <Text style={styles.text}>{names.join(', ')}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.navy, fontSize: 14, lineHeight: 20 },
  pending: { color: colors.faint, fontStyle: 'italic' },
  list: { gap: 6 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  toggleLabel: { color: colors.blue, fontSize: 14, fontWeight: '700' },
});
