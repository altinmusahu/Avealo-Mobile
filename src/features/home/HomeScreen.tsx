import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentRef, useRef, useState } from 'react';
import {
  Alert, Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Logo from '../welcome/Logo';

const colors = {
  navy: '#111d35',
  blue: '#203c70',
  teal: '#49d4ca',
  paper: '#f8f5f1',
  muted: '#65738b',
  white: '#ffffff',
};

const categories = ['Country', 'Regional', 'Global'] as const;
type Category = (typeof categories)[number];

const destinations = [
  { name: 'Switzerland', flag: '🇨🇭', image: require('./assets/switzerland.jpg') },
  { name: 'Japan', flag: '🇯🇵', image: require('./assets/japan.jpg') },
  { name: 'Italy', flag: '🇮🇹', image: require('./assets/italy.jpg') },
];

const tabs = [
  { label: 'Home', icon: 'home' },
  { label: 'Explore', icon: 'compass-outline' },
  { label: 'My eSIMs', icon: 'document-text-outline' },
  { label: 'Account', icon: 'person-outline' },
] as const;

function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  Alert.alert(title, message);
}

export default function HomeScreen() {
  const [category, setCategory] = useState<Category>('Country');
  const [query, setQuery] = useState('');
  const search = useRef<ComponentRef<typeof TextInput>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const normalizedQuery = query.trim().toLowerCase();
  const results = destinations.filter(({ name }) => name.toLowerCase().includes(normalizedQuery));
  const hasPlan = category === 'Country' && results.includes(destinations[0]);

  function browseDestinations() {
    setCategory('Country');
    setQuery('');
    scroll.current?.scrollTo({ y: 0 });
    search.current?.focus();
  }

  return (
    <View style={[styles.screen, Platform.OS === 'web' && styles.webScreen]}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.topInset} edges={['top']} />
      <ScrollView
        ref={scroll}
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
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
                  ref={search}
                  style={styles.searchInput}
                  accessibilityLabel="Search destinations"
                  placeholder="Where are you travelling?"
                  placeholderTextColor={colors.muted}
                  value={query}
                  onChangeText={setQuery}
                  returnKeyType="search"
                />
                {!!query && (
                  <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8} onPress={() => setQuery('')}>
                    <Ionicons name="close-circle" size={20} color={colors.muted} />
                  </Pressable>
                )}
              </View>
              <View style={styles.segments}>
                {categories.map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: category === item }}
                    onPress={() => setCategory(item)}
                    style={[styles.segment, category === item && styles.selectedSegment]}
                  >
                    <Text style={[styles.segmentLabel, category === item && styles.selectedLabel]}>{item}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </SafeAreaView>
        </View>

        <SafeAreaView edges={['left', 'right']}>
          <View style={styles.content}>
            {category === 'Country' && (
              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>Popular destinations</Text>
                  <Pressable accessibilityRole="button" hitSlop={8} onPress={browseDestinations}>
                    <Text style={styles.seeAll}>See all</Text>
                  </Pressable>
                </View>
                {results.length ? (
                  <View style={styles.destinations}>
                    {results.map(({ name, flag, image }) => (
                      <Pressable key={name} accessibilityRole="button" onPress={() => setQuery(name)} style={styles.destination}>
                        <Image source={image} style={styles.fullImage} resizeMode="cover" />
                        <LinearGradient colors={['transparent', 'rgba(10,20,39,0.85)']} style={styles.cardShade} />
                        <Text accessible={false} style={styles.flag}>{flag}</Text>
                        <Text style={styles.destinationName}>{name}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : <Text style={styles.empty}>No destinations match your search.</Text>}
              </View>
            )}
            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Popular eSIM plans</Text>
              {hasPlan ? (
                <View style={styles.plan}>
                  <Text style={styles.planName}>🇨🇭  Switzerland</Text>
                  <View style={styles.planRow}>
                    <View>
                      <Text style={styles.dataAmount}>5 GB</Text>
                      <Text style={styles.duration}>7 days</Text>
                    </View>
                    <Text style={styles.price}>CHF 8.90</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => showMessage('Switzerland eSIM', '5 GB of data for 7 days · CHF 8.90')}
                      style={styles.planButton}
                    >
                      <Text style={styles.planButtonLabel}>View plan</Text>
                    </Pressable>
                  </View>
                </View>
              ) : <Text style={styles.empty}>{category === 'Country' ? 'No plans match your search.' : `No ${category.toLowerCase()} plans available.`}</Text>}
            </View>
          </View>
        </SafeAreaView>
      </ScrollView>
      <SafeAreaView style={styles.footer} edges={['bottom', 'left', 'right']}>
        <View style={styles.tabBar}>
          {tabs.map(({ label, icon }) => {
            const active = label === 'Home';
            const disabled = label === 'My eSIMs' || label === 'Account';
            return (
              <Pressable
                key={label}
                accessibilityRole="tab"
                accessibilityState={{ selected: active, disabled }}
                disabled={disabled}
                onPress={active ? () => {
                  setCategory('Country');
                  setQuery('');
                  search.current?.blur();
                  scroll.current?.scrollTo({ y: 0 });
                } : browseDestinations}
                style={styles.tab}
              >
                <Ionicons name={icon} size={22} color={active ? colors.blue : colors.muted} />
                <Text style={[styles.tabLabel, active && styles.activeTab]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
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
  brand: { color: colors.white, fontSize: 31, fontWeight: '700', letterSpacing: -1.5 },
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
  section: { gap: 19 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: colors.navy, fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  seeAll: { color: colors.blue, fontSize: 12, fontWeight: '700' },
  destinations: { flexDirection: 'row', gap: 12 },
  destination: { width: '30%', flexGrow: 1, maxWidth: '34%', aspectRatio: 0.64, backgroundColor: '#b7c8d7', borderRadius: 18, overflow: 'hidden', padding: 12, justifyContent: 'space-between' },
  cardShade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '57%' },
  flag: { fontSize: 15 },
  destinationName: { color: colors.white, fontSize: 14, fontWeight: '600' },
  plan: { backgroundColor: colors.white, borderRadius: 22, padding: 20, gap: 20 },
  planName: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  planRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  dataAmount: { color: colors.navy, fontSize: 24, fontWeight: '700' },
  duration: { color: colors.muted, fontSize: 12, marginTop: 3 },
  price: { color: colors.blue, fontSize: 19, fontWeight: '700' },
  planButton: { backgroundColor: colors.blue, borderRadius: 12, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' },
  planButtonLabel: { color: colors.white, fontSize: 13, fontWeight: '600' },
  empty: { color: colors.muted, fontSize: 14 },
  footer: { backgroundColor: colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#eee9e4' },
  tabBar: { flexDirection: 'row', paddingHorizontal: 12 },
  tab: { flex: 1, minHeight: 65, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabLabel: { color: colors.muted, fontSize: 11 },
  activeTab: { color: colors.blue, fontWeight: '700' },
});
