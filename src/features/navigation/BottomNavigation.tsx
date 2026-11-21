import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { type ComponentProps } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const colors = {
  muted: '#66708f',
  purple: '#514fea',
  white: '#ffffff',
};

type Tab = 'home' | 'explore' | 'esims' | 'account';

const tabs: { id: Tab; label: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { id: 'home', label: 'Home', icon: 'home-outline' },
  { id: 'explore', label: 'Explore', icon: 'compass-outline' },
  { id: 'esims', label: 'My eSIMs', icon: 'phone-portrait-outline' },
  { id: 'account', label: 'Account', icon: 'person-outline' },
];

type BottomNavigationProps = {
  activeTab: Tab;
  onExplorePress?: () => void;
};

function showAccountMessage() {
  const message = 'Account settings will be available soon.';
  if (Platform.OS === 'web') {
    window.alert(`Account\n\n${message}`);
    return;
  }

  Alert.alert('Account', message);
}

export default function BottomNavigation({ activeTab, onExplorePress }: BottomNavigationProps) {
  const router = useRouter();

  function navigate(tab: Tab) {
    if (tab === activeTab) return;

    switch (tab) {
      case 'home':
        router.replace('/home');
        break;
      case 'explore':
        if (onExplorePress) onExplorePress();
        else router.replace('/home');
        break;
      case 'esims':
        router.replace('/myesims');
        break;
      case 'account':
        showAccountMessage();
        break;
    }
  }

  return (
    <SafeAreaView style={styles.footer} edges={['bottom', 'left', 'right']}>
      <View style={styles.tabBar}>
        {tabs.map(({ id, label, icon }) => {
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
