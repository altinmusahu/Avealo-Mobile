import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Alert, Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavigation from '../navigation/BottomNavigation';
import Logo from '../welcome/Logo';

const colors = {
  background: '#f7f5f2',
  navy: '#14213d',
  blue: '#244273',
  muted: '#64708b',
  teal: '#35cbb6',
  green: '#159568',
  white: '#ffffff',
};

const expiredPlans = [
  {
    name: 'Japan',
    flag: '🇯🇵',
    data: '5 GB',
    duration: '30 days completed',
    image: require('./assets/japan.jpg'),
  },
  {
    name: 'Italy',
    flag: '🇮🇹',
    data: '3 GB',
    duration: '15 days completed',
    image: require('./assets/italy.jpg'),
  },
];

function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  Alert.alert(title, message);
}

export default function MyesimsScreen() {
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Image
            source={require('./assets/backg.png')}
            style={styles.heroImage}
            resizeMode="cover"
            accessible={false}
          />
          <LinearGradient
            colors={['rgba(9,24,49,0.82)', 'rgba(9,24,49,0.18)', 'rgba(9,24,49,0.76)']}
            locations={[0, 0.52, 1]}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView edges={['top']} style={styles.heroSafeArea}>
            <View style={styles.heroContent}>
              <View style={styles.brandRow}>
                <Logo width={92} color={colors.white} />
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
              <Text accessibilityRole="header" style={styles.title}>
                My <Text style={styles.titleAccent}>eSIMs</Text>
              </Text>
              <Text style={styles.subtitle}>Manage your active and past plans.</Text>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.content}>
          <View style={styles.activePlan}>
            <View style={styles.activePlanHeader}>
              <Image
                source={require('./assets/switzerland.jpg')}
                style={styles.activeThumbnail}
                resizeMode="cover"
                accessible={false}
              />
              <View style={styles.planInfo}>
                <View style={styles.countryHeading}>
                  <Text style={styles.countryFlag}>🇨🇭</Text>
                  <Text numberOfLines={1} style={styles.countryName}>Switzerland</Text>
                  <View style={styles.statusBadge}>
                    <View style={styles.statusDot} />
                    <Text style={styles.statusText}>Active</Text>
                  </View>
                </View>
                <View style={styles.planMeta}>
                  <Ionicons name="layers-outline" size={17} color={colors.muted} />
                  <Text style={styles.planMetaText}>Travel data plan</Text>
                </View>
                <View style={styles.activationMeta}>
                  <Ionicons name="wifi-outline" size={17} color={colors.green} />
                  <Text style={styles.activationText}>Activation successful</Text>
                  <Ionicons name="checkmark-circle-outline" size={16} color={colors.green} />
                </View>
              </View>
            </View>

            <View style={styles.usageMetrics}>
              <View style={styles.metricColumn}>
                <Text style={styles.totalData}>10 GB</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={[styles.metricColumn, styles.centerMetric]}>
                <Text style={styles.remainingData}>6.4 GB left</Text>
                <Text style={styles.usedData}>3.6 GB used</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricColumn}>
                <Text style={styles.daysLeft}>12 days left</Text>
              </View>
            </View>

            <View style={styles.progressRow}>
              <View
                accessibilityRole="progressbar"
                accessibilityLabel="Data remaining"
                accessibilityValue={{ min: 0, max: 100, now: 64 }}
                style={styles.progressTrack}
              >
                <View style={styles.progressFill} />
              </View>
              <Text style={styles.progressLabel}>64% remaining</Text>
            </View>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => showMessage('Top up', 'Top-ups for Switzerland will be available soon.')}
                style={styles.topUpButton}
              >
                <Ionicons name="add-circle-outline" size={21} color={colors.white} />
                <Text style={styles.topUpLabel}>Top up</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => showMessage('eSIM details', 'Switzerland · 10 GB plan · 6.4 GB remaining · 12 days left')}
                style={styles.detailsButton}
              >
                <Ionicons name="information-circle-outline" size={21} color={colors.blue} />
                <Text style={styles.detailsLabel}>View details</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Usage overview</Text>
            <View style={styles.overviewRow}>
              <View style={styles.overviewCard}>
                <View style={styles.overviewLabelRow}>
                  <View style={styles.overviewIconPurple}>
                    <Ionicons name="layers-outline" size={19} color="#5754f3" />
                  </View>
                  <Text style={styles.overviewLabel}>Data left</Text>
                </View>
                <Text style={styles.overviewValue}>6.4 GB</Text>
              </View>
              <View style={styles.overviewCard}>
                <View style={styles.overviewLabelRow}>
                  <View style={styles.overviewIconPurple}>
                    <Ionicons name="calendar-outline" size={19} color="#5754f3" />
                  </View>
                  <Text style={styles.overviewLabel}>Days left</Text>
                </View>
                <Text style={styles.overviewValue}>12 days</Text>
              </View>
              <View style={styles.overviewCard}>
                <View style={styles.overviewLabelRow}>
                  <View style={styles.overviewIconGreen}>
                    <Ionicons name="ellipse-outline" size={19} color={colors.green} />
                  </View>
                  <Text style={styles.overviewLabel}>Status</Text>
                </View>
                <Text style={styles.overviewActive}>Active</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Expired eSIMs</Text>
            <View style={styles.expiredList}>
              {expiredPlans.map((plan) => (
                <View key={plan.name} style={styles.expiredCard}>
                  <Image
                    source={plan.image}
                    style={styles.expiredThumbnail}
                    resizeMode="cover"
                    accessible={false}
                  />
                  <View style={styles.expiredInfo}>
                    <View style={styles.expiredCountry}>
                      <Text style={styles.expiredFlag}>{plan.flag}</Text>
                      <Text style={styles.expiredName}>{plan.name}</Text>
                    </View>
                    <View style={styles.expiredMeta}>
                      <Text style={styles.expiredData}>{plan.data}</Text>
                      <View style={styles.expiredDivider} />
                      <Text numberOfLines={1} style={styles.expiredDuration}>{plan.duration}</Text>
                    </View>
                  </View>
                  <View style={styles.expiredBadge}>
                    <Text style={styles.expiredBadgeText}>Expired</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => showMessage('Installation guide', 'Follow the steps in your eSIM confirmation email to install your plan.')}
            style={styles.guideCard}
          >
            <View style={styles.guideIcon}>
              <Ionicons name="book-outline" size={23} color="#5754f3" />
            </View>
            <View style={styles.guideInfo}>
              <Text style={styles.guideTitle}>Installation guide</Text>
              <Text style={styles.guideDescription}>Learn how to install and use your eSIM.</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={colors.muted} />
          </Pressable>
        </View>
      </ScrollView>

      <BottomNavigation activeTab="esims" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingBottom: 20 },
  hero: { backgroundColor: colors.navy, overflow: 'hidden' },
  heroImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  heroSafeArea: { width: '100%' },
  heroContent: { paddingHorizontal: 23, paddingTop: 8, paddingBottom: 58 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  notification: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.white, fontSize: 32, fontWeight: '700', letterSpacing: -1.1, marginTop: 21 },
  titleAccent: { color: colors.teal },
  subtitle: { color: '#e1e6f0', fontSize: 14, marginTop: 3 },
  content: {
    paddingHorizontal: 16,
    marginTop: -42,
    paddingBottom: 18,
    gap: 20,
  },
  activePlan: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 14,
    gap: 17,
    shadowColor: '#14213d',
    shadowOpacity: 0.11,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },
  activePlanHeader: { flexDirection: 'row', gap: 12, minHeight: 92 },
  activeThumbnail: { width: 70, height: 92, borderRadius: 14 },
  planInfo: { flex: 1, justifyContent: 'center', gap: 8, minWidth: 0 },
  countryHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  countryFlag: { fontSize: 19 },
  countryName: { flex: 1, color: colors.navy, fontSize: 17, fontWeight: '700', letterSpacing: -0.5 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#d9f4e9',
    borderRadius: 18,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.green },
  statusText: { color: colors.green, fontSize: 11, fontWeight: '700' },
  planMeta: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  planMetaText: { color: colors.muted, fontSize: 12 },
  activationMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  activationText: { color: colors.green, fontSize: 11, flexShrink: 1 },
  usageMetrics: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  metricColumn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerMetric: { flex: 1.2 },
  metricDivider: { width: StyleSheet.hairlineWidth, height: 40, backgroundColor: '#cbd2df' },
  totalData: { color: colors.navy, fontSize: 25, fontWeight: '700', letterSpacing: -0.8 },
  remainingData: { color: colors.blue, fontSize: 14, fontWeight: '700' },
  usedData: { color: colors.muted, fontSize: 11, marginTop: 2 },
  daysLeft: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressTrack: { flex: 1, height: 9, borderRadius: 5, backgroundColor: '#d7deea', overflow: 'hidden' },
  progressFill: { width: '64%', height: '100%', borderRadius: 5, backgroundColor: colors.teal },
  progressLabel: { color: colors.muted, fontSize: 11, minWidth: 85, textAlign: 'right' },
  actions: { flexDirection: 'row', gap: 9 },
  topUpButton: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  topUpLabel: { color: colors.white, fontSize: 14, fontWeight: '700' },
  detailsButton: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#eef1f7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  detailsLabel: { color: colors.blue, fontSize: 14, fontWeight: '700' },
  section: { gap: 11 },
  sectionTitle: { color: colors.navy, fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  overviewRow: { flexDirection: 'row', gap: 8 },
  overviewCard: {
    flex: 1,
    minHeight: 82,
    borderRadius: 19,
    backgroundColor: colors.white,
    paddingHorizontal: 9,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 5,
  },
  overviewLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  overviewIconPurple: {
    width: 30,
    height: 30,
    borderRadius: 11,
    backgroundColor: '#efefff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewIconGreen: {
    width: 30,
    height: 30,
    borderRadius: 11,
    backgroundColor: '#e4faf3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewLabel: { color: colors.muted, fontSize: 10, flexShrink: 1 },
  overviewValue: { color: colors.navy, fontSize: 16, fontWeight: '700', paddingLeft: 36 },
  overviewActive: { color: colors.green, fontSize: 16, fontWeight: '700', paddingLeft: 36 },
  expiredList: { gap: 10 },
  expiredCard: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
  expiredThumbnail: { width: 62, height: 58, borderRadius: 13 },
  expiredInfo: { flex: 1, minWidth: 0, gap: 4 },
  expiredCountry: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  expiredFlag: { fontSize: 17 },
  expiredName: { color: colors.navy, fontSize: 16, fontWeight: '700' },
  expiredMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  expiredData: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  expiredDivider: { width: StyleSheet.hairlineWidth, height: 18, backgroundColor: '#cbd2df' },
  expiredDuration: { flex: 1, color: colors.muted, fontSize: 11 },
  expiredBadge: {
    backgroundColor: '#eef0f4',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  expiredBadgeText: { color: '#536078', fontSize: 11, fontWeight: '600' },
  guideCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#f0efff',
    borderWidth: 1,
    borderColor: colors.white,
  },
  guideIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#e5e4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideInfo: { flex: 1, gap: 4 },
  guideTitle: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  guideDescription: { color: colors.muted, fontSize: 11 },
});
