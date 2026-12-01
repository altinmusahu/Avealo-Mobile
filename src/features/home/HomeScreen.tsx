import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Alert, Image, Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DestinationRow from '../destinations/components/DestinationRow';
import PhotoCard from '../destinations/components/PhotoCard';
import RegionalCard from '../destinations/components/RegionalCard';
import { LoadingState, MessageState, PreviewBanner } from '../destinations/components/StateViews';
import BottomNavigation from '../navigation/BottomNavigation';
import Logo from '../welcome/Logo';
import { HOME_CATEGORIES, useHomeViewModel } from './viewModels/useHomeViewModel';

const colors = {
  navy: '#111d35',
  blue: '#203c70',
  teal: '#49d4ca',
  paper: '#f8f5f1',
  muted: '#65738b',
  white: '#ffffff',
};

function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  Alert.alert(title, message);
}

export default function HomeScreen() {
  const vm = useHomeViewModel();
  const categoryLabel = HOME_CATEGORIES.find((item) => item.id === vm.category)?.label ?? '';

  return (
    <View style={[styles.screen, Platform.OS === 'web' && styles.webScreen]}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.topInset} edges={['top']} />
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.white} />}
      >
        <View style={styles.hero}>
          <Image source={require('./assets/backg.png')} style={styles.fullImage} />
          <LinearGradient
            colors={[colors.navy, 'rgba(17,29,53,0.35)', colors.navy]}
            locations={[0, 0.44, 1]}
            style={styles.fullImage}
          />
          <SafeAreaView edges={['left', 'right']}>
            <View style={styles.heroContent}>
              <View style={styles.brandRow}>
                <View>
                  <Logo width={92} color="#ffffff" animated />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  hitSlop={8}
                  onPress={() => showMessage('Notifications', 'You have no new notifications.')}
                  style={styles.notification}
                >
                  <Ionicons name="notifications-outline" size={23} color={colors.white} />
                </Pressable>
              </View>
              <Text accessibilityRole="header" style={styles.headline}>
                Where to <Text style={styles.accent}>next?</Text>
              </Text>
              <Text style={styles.tagline}>Travel eSIMs for your next adventure.</Text>
              <View style={styles.search}>
                <Ionicons name="search-outline" size={20} color={colors.blue} />
                <TextInput
                  style={styles.searchInput}
                  accessibilityLabel="Search destinations"
                  autoCorrect={false}
                  placeholder="Where are you travelling?"
                  placeholderTextColor={colors.muted}
                  value={vm.query}
                  onChangeText={vm.setQuery}
                  onSubmitEditing={() => vm.searching && vm.searchAll()}
                  returnKeyType="search"
                />
                {!!vm.query && (
                  <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8} onPress={() => vm.setQuery('')}>
                    <Ionicons name="close-circle" size={20} color={colors.muted} />
                  </Pressable>
                )}
              </View>
              <View style={styles.segments} accessibilityRole="tablist">
                {HOME_CATEGORIES.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: vm.category === item.id }}
                    onPress={() => vm.setCategory(item.id)}
                    style={[styles.segment, vm.category === item.id && styles.selectedSegment]}
                  >
                    <Text style={[styles.segmentLabel, vm.category === item.id && styles.selectedLabel]}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </SafeAreaView>
        </View>

        <SafeAreaView edges={['left', 'right']}>
          <View style={styles.content}>
            {vm.isPreview && <PreviewBanner />}

            {vm.loading ? (
              <LoadingState />
            ) : vm.error ? (
              <MessageState title="Couldn’t load destinations" body={vm.error} actionLabel="Try again" onAction={vm.retry} />
            ) : vm.unavailable ? (
              <MessageState title="The eSIM catalogue is temporarily unavailable" body="Pull down to try again." />
            ) : vm.searching ? (
              <View style={styles.section}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Results</Text>
                {vm.results.length ? (
                  <View style={styles.list}>
                    {vm.results.map((entry) => (
                      <DestinationRow key={entry.slug} entry={entry} onPress={() => vm.openEntry(entry)} />
                    ))}
                  </View>
                ) : (
                  <Text style={styles.empty}>No {categoryLabel.toLowerCase()} plans match “{vm.query.trim()}”.</Text>
                )}
                <Pressable accessibilityRole="button" onPress={vm.searchAll} hitSlop={8}>
                  <Text style={styles.seeAll}>
                    {vm.moreResults > 0 ? `See all ${vm.results.length + vm.moreResults} results` : 'Search all destinations'}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {vm.popular.length > 0 && (
                  <View style={styles.section}>
                    <SectionHeading title="Popular destinations" onSeeAll={vm.seeAll} />
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.cards}
                      style={styles.bleed}
                    >
                      {vm.popular.map((entry) => (
                        <PhotoCard key={entry.slug} entry={entry} onPress={() => vm.openEntry(entry)} />
                      ))}
                    </ScrollView>
                  </View>
                )}

                <View style={styles.section}>
                  <SectionHeading
                    title={vm.category === 'country' ? 'Top countries' : `${categoryLabel} eSIMs`}
                    onSeeAll={vm.seeAll}
                  />
                  {vm.list.length ? (
                    <View style={styles.list}>
                      {vm.list.map((entry) =>
                        vm.category === 'country' ? (
                          <DestinationRow key={entry.slug} entry={entry} onPress={() => vm.openEntry(entry)} />
                        ) : (
                          <RegionalCard key={entry.slug} entry={entry} onPress={() => vm.openEntry(entry)} />
                        ),
                      )}
                    </View>
                  ) : (
                    <Text style={styles.empty}>No {categoryLabel.toLowerCase()} plans available right now.</Text>
                  )}
                </View>
              </>
            )}
          </View>
        </SafeAreaView>
      </ScrollView>
      <BottomNavigation activeTab="home" />
    </View>
  );
}

function SectionHeading({ title, onSeeAll }: { title: string; onSeeAll: () => void }) {
  return (
    <View style={styles.sectionHeading}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`See all: ${title}`} hitSlop={8} onPress={onSeeAll}>
        <Text style={styles.seeAll}>See all</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  topInset: { backgroundColor: colors.navy },
  scroll: { flex: 1 },
  hero: { backgroundColor: colors.navy, overflow: 'hidden' },
  fullImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  heroContent: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 16 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  notification: { alignItems: 'center', justifyContent: 'center', width: 44, height: 38 },
  accent: { color: colors.teal },
  headline: { color: colors.white, fontSize: 34, fontWeight: '700', letterSpacing: -2.4, marginTop: 42 },
  tagline: { color: '#d4dbea', fontSize: 14, marginTop: 4, marginBottom: 13 },
  search: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, backgroundColor: colors.white, borderRadius: 18 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.navy },
  segments: { flexDirection: 'row', backgroundColor: '#1e304f', marginTop: 12, padding: 4, borderRadius: 15 },
  segment: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  selectedSegment: { backgroundColor: colors.white },
  segmentLabel: { color: '#e1e7f2', fontSize: 14 },
  selectedLabel: { color: colors.navy, fontWeight: '700' },
  content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 10, gap: 24 },
  section: { gap: 16 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: colors.navy, fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  seeAll: { color: colors.blue, fontSize: 13, fontWeight: '700' },
  bleed: { marginHorizontal: -24 },
  cards: { gap: 12, paddingHorizontal: 24 },
  list: { gap: 10 },
  empty: { color: colors.muted, fontSize: 14 },
});
