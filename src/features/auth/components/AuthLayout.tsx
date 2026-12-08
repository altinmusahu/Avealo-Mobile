import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import Logo from '../../welcome/Logo';
import { authColors as colors } from './authTheme';

type Props = {
  title: string;
  subtitle: ReactNode;
  /** Hide the back arrow, e.g. on a screen the user can't go back from. */
  hideBack?: boolean;
  children: ReactNode;
};

/** Top bar with logo, scrollable keyboard-aware body, title and subtitle. */
export default function AuthLayout({ title, subtitle, hideBack, children }: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const canGoBack = !hideBack && router.canGoBack();

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.topBar}>
        {canGoBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.common.back}
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={22} color={colors.navy} />
          </Pressable>
        ) : (
          <View style={styles.backButton} />
        )}
        <View style={styles.logo}>
          <Logo width={156} color="#000000" animated />
        </View>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        contentContainerStyle={styles.scrollContent}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  backButton: { width: 34, height: 40, justifyContent: 'center' },
  logo: { marginTop: 16 },
  scrollContent: { flexGrow: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 34,
    paddingBottom: 18,
    gap: 28,
  },
  title: { color: colors.navy, fontSize: 28, fontWeight: '700', letterSpacing: -1.3 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 24, marginTop: 10 },
});
