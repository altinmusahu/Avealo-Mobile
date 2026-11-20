import { Slot } from 'expo-router';
import { SessionProvider } from '@/state/session';

export default function RootLayout() {
  return (
    <SessionProvider>
      <Slot />
    </SessionProvider>
  );
}
