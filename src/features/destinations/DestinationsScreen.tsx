import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import BottomNavigation from '../navigation/BottomNavigation';
import DestinationRow from './components/DestinationRow';
import PhotoCard from './components/PhotoCard';
import RegionalCard from './components/RegionalCard';
import RegionHighlightCard from './components/RegionHighlightCard';
import { LoadingState, MessageState, PreviewBanner } from './components/StateViews';
import { KINDS, REGIONS, type KindFilter } from './lib/catalogueLogic';
import { colors } from './theme';
import { useDestinationsViewModel } from './viewModels/useDestinationsViewModel';

type Item =
  | { type: 'popular'; entries: CatalogueEntry[] }
  | { type: 'highlights'; entries: CatalogueEntry[] }
  | { type: 'regional'; entry: CatalogueEntry }
  | { type: 'country'; entry: CatalogueEntry };

type Section = { key: string; title: string; note?: string; data: Item[] };

const KIND_PARAMS: KindFilter[] = ['all', 'country', 'super', 'global'];

export default function DestinationsScreen() {
  const params = useLocalSearchParams<{ q?: string; kind?: string }>();
  const vm = useDestinationsViewModel({
    initialQuery: params.q ?? '',
    initialKind: KIND_PARAMS.find((kind) => kind === params.kind) ?? 'all',
  });
  const { t } = useI18n();

  const sections: Section[] = [];
  if (vm.popular.length) {
    sections.push({ key: 'popular', title: t.destinations.popular, data: [{ type: 'popular', entries: vm.popular }] });
  }
  if (vm.featuredRegional.length || vm.otherRegional.length) {
    const data: Item[] = vm.otherRegional.map((entry) => ({ type: 'regional', entry }));
    if (vm.featuredRegional.length) data.unshift({ type: 'highlights', entries: vm.featuredRegional });
    sections.push({
      key: 'regional',
      title: t.destinations.regional,
      note: t.destinations.regionalNote,
      data,
    });
  }
  if (vm.countries.length) {
    sections.push({
      key: 'countries',
      title: vm.filtered ? t.destinations.countries : t.destinations.allCountries,
      note: t.destinations.destinationCount(vm.countries.length),
      data: vm.countries.map((entry) => ({ type: 'country', entry })),
    });
  }

  function renderItem({ item }: { item: Item }) {
    if (item.type === 'popular') {
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.popularRow}
          style={styles.bleed}
        >
          {item.entries.map((entry) => (
            <PhotoCard key={entry.slug} entry={entry} onPress={() => vm.openEntry(entry)} />
          ))}
        </ScrollView>
      );
    }
    if (item.type === 'highlights') {
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.highlightRow}
          style={styles.bleed}
          decelerationRate="fast"
          snapToInterval={236 + 14}
          snapToAlignment="start"
        >
          {item.entries.map((entry, index) => (
            <RegionHighlightCard key={entry.slug} entry={entry} index={index} onPress={() => vm.openEntry(entry)} />
          ))}
        </ScrollView>
      );
    }
    if (item.type === 'regional') {
      return <RegionalCard entry={item.entry} onPress={() => vm.openEntry(item.entry)} />;
    }
    return <DestinationRow entry={item.entry} onPress={() => vm.openEntry(item.entry)} />;
  }

  const listHeader = (
    <View style={styles.controls}>
      <View style={styles.segments} accessibilityRole="tablist">
        {KINDS.map((id) => {
          const active = vm.kind === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => vm.setKind(id)}
              style={[styles.segment, active && styles.segmentActive]}
            >
              <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{t.catalogue.kinds[id]}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sortRow}>
        <Ionicons name="swap-vertical" size={16} color={colors.muted} />
        {vm.sorts.map((id) => {
          const active = vm.sort === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t.catalogue.sortBy(t.catalogue.sorts[id])}
              onPress={() => vm.setSort(id)}
              hitSlop={6}
            >
              <Text style={[styles.sortLabel, active && styles.sortLabelActive]}>{t.catalogue.sorts[id]}</Text>
            </Pressable>
          );
        })}
      </View>

      {vm.isPreview && <PreviewBanner />}
      {vm.unavailable && (
        <MessageState title={t.catalogue.unavailable} body={t.catalogue.pullToRetry} />
      )}
    </View>
  );

  return (
    <View style={[styles.screen, Platform.OS === 'web' && styles.webScreen]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <SafeAreaView edges={['top', 'left', 'right']}>
          <View style={styles.headerInner}>
            <Text accessibilityRole="header" style={styles.title}>
              {t.destinations.title}<Text style={styles.dot}>.</Text>
            </Text>
            <Text style={styles.subtitle}>{t.destinations.subtitle}</Text>
            <View style={styles.search}>
              <Ionicons name="search-outline" size={19} color={colors.blue} />
              <TextInput
                accessibilityLabel={t.home.searchLabel}
                autoCorrect={false}
                placeholder={t.destinations.searchPlaceholder}
                placeholderTextColor={colors.muted}
                returnKeyType="search"
                style={styles.searchInput}
                value={vm.query}
                onChangeText={vm.setQuery}
              />
              {!!vm.query && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.home.clearSearch}
                  hitSlop={8}
                  onPress={() => vm.setQuery('')}
                >
                  <Ionicons name="close-circle" size={19} color={colors.muted} />
                </Pressable>
              )}
            </View>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {REGIONS.map((id) => {
              const active = vm.region === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => vm.setRegion(id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{t.catalogue.regions[id]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </View>

      {vm.loading ? (
        <LoadingState />
      ) : vm.error ? (
        <MessageState title={t.catalogue.loadFailed} body={vm.error} actionLabel={t.common.tryAgain} onAction={vm.retry} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item, index) =>
            item.type === 'popular' || item.type === 'highlights' ? item.type : `${item.entry.slug}-${index}`
          }
          renderItem={renderItem}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHead}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{section.title}</Text>
              {section.note ? <Text style={styles.sectionNote}>{section.note}</Text> : null}
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={
            vm.isEmpty && !vm.unavailable ? (
              <MessageState
                icon="search-outline"
                title={t.destinations.emptyTitle}
                body={t.destinations.emptyBody}
                actionLabel={t.destinations.clearFilters}
                onAction={vm.clearFilters}
              />
            ) : undefined
          }
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.blue} />
          }
          initialNumToRender={14}
        />
      )}

      <BottomNavigation activeTab="explore" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  webScreen: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  header: {
    backgroundColor: colors.navy,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingBottom: 14,
  },
  headerInner: { paddingHorizontal: 20, paddingTop: 14 },
  title: { color: colors.white, fontSize: 30, fontWeight: '700', letterSpacing: -1.4 },
  dot: { color: colors.teal },
  subtitle: { color: '#c9d3e5', fontSize: 13, marginTop: 2, marginBottom: 14 },
  search: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderRadius: 16,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.navy },
  chips: { gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  chip: {
    paddingHorizontal: 14,
    minHeight: 34,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: colors.navySoft,
  },
  chipActive: { backgroundColor: colors.teal },
  chipLabel: { color: '#dfe6f2', fontSize: 13, fontWeight: '600' },
  chipLabelActive: { color: colors.navy },
  listContent: { paddingHorizontal: 20, paddingBottom: 24 },
  controls: { gap: 12, paddingTop: 16 },
  segments: { flexDirection: 'row', backgroundColor: colors.chip, padding: 4, borderRadius: 14 },
  segment: { flex: 1, minHeight: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: colors.white },
  segmentLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  segmentLabelActive: { color: colors.navy, fontWeight: '700' },
  sortRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 2 },
  sortLabel: { color: colors.muted, fontSize: 13 },
  sortLabelActive: { color: colors.blue, fontWeight: '700', textDecorationLine: 'underline' },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: 22,
    paddingBottom: 12,
  },
  sectionTitle: { color: colors.navy, fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  sectionNote: { color: colors.muted, fontSize: 12 },
  separator: { height: 10 },
  bleed: { marginHorizontal: -20 },
  popularRow: { gap: 12, paddingHorizontal: 20 },
  // Vertical padding leaves room for the cards' shadows inside the horizontal scroller.
  highlightRow: { gap: 14, paddingHorizontal: 20, paddingTop: 2, paddingBottom: 14 },
});
