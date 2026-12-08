import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import { colors } from '../../destinations/theme';
import { Notice, type NoticeState } from './Notice';

type Props = {
  title: string;
  children: ReactNode;
  notice?: NoticeState;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Pinned under the scroll view. */
  footer?: ReactNode;
  /** Shown at the right of the top bar (e.g. a Save button). */
  headerRight?: ReactNode;
  /** Called when the user scrolls near the end, to load the next page. */
  onEndReached?: () => void;
};

/** How close to the bottom (px) counts as "near the end". */
const END_THRESHOLD = 400;

const nearEnd = ({ layoutMeasurement, contentOffset, contentSize }: NativeScrollEvent) =>
  layoutMeasurement.height + contentOffset.y >= contentSize.height - END_THRESHOLD;

/** Layout for Account sub-screens: back button, title, scrolling grouped content. */
export default function AccountScaffold({
  title,
  children,
  notice = null,
  refreshing,
  onRefresh,
  footer,
  headerRight,
  onEndReached,
}: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/account'));

  return (
    <SafeAreaView style={[styles.screen, Platform.OS === 'web' && styles.webScreen]} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.topBar}>
        <View style={styles.side}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.common.back} hitSlop={10} onPress={goBack} style={styles.back}>
            <Ionicons name="arrow-back" size={22} color={colors.navy} />
          </Pressable>
        </View>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</Text>
        <View style={[styles.side, styles.sideRight]}>{headerRight}</View>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        scrollEventThrottle={onEndReached ? 200 : undefined}
        onScroll={onEndReached ? (event) => nearEnd(event.nativeEvent) && onEndReached() : undefined}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.blue} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
      <Notice notice={notice} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, minHeight: 52 },
  side: { width: 80, flexDirection: 'row', alignItems: 'center' },
  sideRight: { justifyContent: 'flex-end' },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: colors.navy, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  content: { padding: 16, paddingBottom: 40, gap: 22 },
  footer: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, backgroundColor: colors.paper },
});
