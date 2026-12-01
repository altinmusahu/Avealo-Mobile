import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { authColors as colors } from './authTheme';

type Props = { message?: string; tone?: 'error' | 'success' };

/** Banner for errors that don't belong to a single field (wrong password, offline…). */
export default function FormMessage({ message, tone = 'error' }: Props) {
  if (!message) return null;
  const isError = tone === 'error';

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={isError ? 'alert' : undefined}
      style={[styles.box, isError ? styles.errorBox : styles.successBox]}
    >
      <Ionicons
        name={isError ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={20}
        color={isError ? colors.danger : colors.success}
      />
      <Text style={[styles.text, { color: isError ? colors.danger : colors.success }]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 14,
  },
  errorBox: { backgroundColor: colors.dangerSoft },
  successBox: { backgroundColor: colors.successSoft },
  text: { flex: 1, fontSize: 14, lineHeight: 20 },
});
