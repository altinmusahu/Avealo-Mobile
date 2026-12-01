import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Image, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Logo from './Logo';

const colors = {
  navy: '#101936',
  purple: '#6259f5',
  lavender: '#8274f5',
  teal: '#43c9c4',
  background: '#f7f8ff',
  muted: '#64718e',
  white: '#ffffff',
};

export default function WelcomeScreen() {
  const router = useRouter();

  function openLogin() {
    router.push('/login');
  }

  function openSignUp() {
    router.push('/signup');
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.topSafeArea} edges={['top']} />
      <View style={styles.main}>
        <View style={styles.hero}>
          <Image
            source={require('../home/assets/backg.png')}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['rgba(15,35,83,0.3)', 'rgba(20,33,76,0.15)', 'rgba(17,29,60,0.66)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.logo}>
            <Logo width={156} color="#ffffff" animated />
          </View>
        </View>

        <View style={styles.content}>
          <View>
            <Text accessibilityRole="header" style={styles.headline}>
              Data for your next{'\n'}
              <Text style={styles.destination}>destination</Text>
              <Text style={styles.destinationDot}>.</Text>
            </Text>
            <Text style={styles.description}>
              Get online in 190+ countries with an eSIM.{'\n'}
              No physical SIM, no roaming fees, no hassle.
            </Text>
          </View>

          <View style={styles.actions}>
            <View style={styles.pagination} accessibilityLabel="Page 1 of 3">
              <View style={styles.activePage} />
              <View style={styles.page} />
              <View style={styles.page} />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={openSignUp}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={[colors.purple, colors.lavender]}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonLabel}>Find my eSIM</Text>
                <Ionicons name="arrow-forward" size={19} color={colors.white} />
              </LinearGradient>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={openLogin} hitSlop={8}>
              <Text style={styles.loginLink}>I already have an eSIM</Text>
            </Pressable>
          </View>
        </View>
      </View>
      <SafeAreaView style={styles.bottomSafeArea} edges={['bottom']} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topSafeArea: { backgroundColor: '#1e3977' },
  main: { flex: 1 },
  bottomSafeArea: { backgroundColor: colors.background },
  hero: {
    flex: 1.2,
    minHeight: 370,
    backgroundColor: '#1e3977',
    overflow: 'hidden',
    borderBottomLeftRadius: 62,
    borderBottomRightRadius: 62,
    alignItems: 'center',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '-18.5%',
    width: '120%',
    height: '500'
  },
  logo: { marginTop: 16 },
  content: {
    flex: 1,
    minHeight: 320,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 18,
  },
  headline: {
    color: colors.navy,
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: -1.6,
    lineHeight: 41,
  },
  destination: { color: colors.purple },
  destinationDot: { color: colors.teal },
  description: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 20,
  },
  actions: { gap: 14 },
  pagination: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  activePage: { width: 24, height: 8, borderRadius: 4, backgroundColor: colors.purple },
  page: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#d9deed' },
  primaryButton: {
    height: 58,
    borderRadius: 19,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: colors.purple,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.26,
    shadowRadius: 13,
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
  },
  buttonLabel: { color: colors.white, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.86 },
  loginLink: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 5,
  },
});
