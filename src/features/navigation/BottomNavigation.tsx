import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/i18n';

const colors = {
  muted: '#66708f',
  purple: '#514fea',
  white: '#ffffff',
};

type Tab = 'home' | 'explore' | 'esims' | 'account';

const tabs: { id: Tab; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { id: 'home', icon: 'home-outline' },
  { id: 'explore', icon: 'compass-outline' },
  { id: 'esims', icon: 'phone-portrait-outline' },
  { id: 'account', icon: 'person-outline' },
];

type BottomNavigationProps = {
  activeTab: Tab;
};

export default function BottomNavigation({ activeTab }: BottomNavigationProps) {
  const router = useRouter();
  const { t } = useI18n();

  function navigate(tab: Tab) {
    if (tab === activeTab) return;

    switch (tab) {
      case 'home':
        router.replace('/home');
        break;
      case 'explore':
        router.replace('/destinations');
        break;
      case 'esims':
        router.replace('/myesims');
        break;
      case 'account':
        router.replace('/account');
        break;
    }
  }

  return (
    <SafeAreaView style={styles.footer} edges={['bottom', 'left', 'right']}>
      <View style={styles.tabBar}>
        {tabs.map(({ id, icon }) => {
          const label = t.tabs[id];
          const isActive = id === activeTab;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => navigate(id)}
              style={styles.navItem}
            >
              <View style={[styles.iconContainer, isActive && styles.activeIconContainer]}>
                <Ionicons name={icon} size={21} color={isActive ? colors.purple : colors.muted} />
              </View>
              <Text style={[styles.navLabel, isActive && styles.activeNavLabel]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: 16, paddingBottom: 4, backgroundColor: 'transparent' },
  tabBar: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 25,
    paddingHorizontal: 8,
    shadowColor: '#17244c',
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  navItem: { flex: 1, height: 58, alignItems: 'center', justifyContent: 'center', gap: 3 },
  iconContainer: {
    width: 36,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconContainer: { backgroundColor: '#eeedff' },
  navLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  activeNavLabel: { color: colors.purple, fontWeight: '700' },
});
