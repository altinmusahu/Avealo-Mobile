import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { CurrencyProvider } from '@/state/currency';
import { SessionProvider, useSession } from '@/state/session';

// Keep the splash screen up while the saved session is restored.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <SessionProvider>
      <CurrencyProvider>
        <RootNavigator />
      </CurrencyProvider>
    </SessionProvider>
  );
}

function RootNavigator() {
  const router = useRouter();
  const { status, user, returnTo, setReturnTo } = useSession();
  const signedIn = status === 'signedIn' && user !== null;
  const verified = signedIn && user.emailVerified;

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync().catch(() => undefined);
  }, [status]);

  // A request found the session expired and asked to come back afterwards
  // (e.g. checkout): log in first, then return there.
  useEffect(() => {
    if (!returnTo) return;
    if (status === 'signedOut') {
      router.replace('/login');
    } else if (verified) {
      router.push(returnTo);
      setReturnTo(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, verified, returnTo]);

  // When the session changes, Expo Router moves the user to the first screen
  // they are allowed to see (e.g. login → home after signing in).
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
      </Stack.Protected>

      <Stack.Protected guard={signedIn && !verified}>
        <Stack.Screen name="verify-email" />
      </Stack.Protected>

      <Stack.Protected guard={verified}>
        <Stack.Screen name="home" options={{ animation: 'none' }} />
        <Stack.Screen name="destinations" options={{ animation: 'none' }} />
        <Stack.Screen name="myesims" options={{ animation: 'none' }} />
        <Stack.Screen name="destination/[slug]" />
        <Stack.Screen name="checkout/confirm" />
        <Stack.Screen name="checkout/return" options={{ gestureEnabled: false }} />
        <Stack.Screen name="esim/[id]" />
        <Stack.Screen name="account" options={{ animation: 'none' }} />
        <Stack.Screen name="account/profile" />
        <Stack.Screen name="account/preferences" />
        <Stack.Screen name="account/security" />
        <Stack.Screen name="account/delete" />
        <Stack.Screen name="account/orders" />
        <Stack.Screen name="order/[id]" />
        <Stack.Screen name="account/notifications" />
      </Stack.Protected>
    </Stack>
  );
}
