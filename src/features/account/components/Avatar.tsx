import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SITE_URL } from '@/config/env';
import { sessionHeaders } from '@/services/api/apiClient';
import type { User } from '@/services/auth/authTypes';
import { colors } from '../../destinations/theme';
import { initials } from '../lib/accountLogic';

type Props = { user: Pick<User, 'image' | 'name' | 'email'>; size?: number; ring?: boolean };

/**
 * `user.image` is either an absolute URL (e.g. a Google avatar) or the
 * session-protected `/api/users/me/photo/?v=<uuid>`, which is loaded from the
 * API origin with the session cookie (native) or through the web proxy.
 */
function photoSource(image: string) {
  if (/^https?:\/\//.test(image)) return { uri: image };
  if (Platform.OS === 'web') return { uri: image };
  return { uri: `${SITE_URL}${image}`, headers: sessionHeaders() };
}

/** Round profile photo, or initials when there's no photo or it fails to load. */
export default function Avatar({ user, size = 56, ring = false }: Props) {
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const showPhoto = Boolean(user.image) && failedFor !== user.image;
  const frame = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: ring ? 3 : 0,
    borderColor: colors.white,
  };

  return (
    <View style={[styles.frame, frame]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Text style={[styles.initials, { fontSize: size * 0.36 }]} allowFontScaling={false}>
        {initials(user.name, user.email)}
      </Text>
      {showPhoto && (
        <Image
          source={photoSource(user.image!)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          // The URL changes (?v=…) with every new photo, so caching is safe.
          cachePolicy="memory-disk"
          recyclingKey={user.image}
          transition={150}
          onError={() => setFailedFor(user.image)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#dfe6f3' },
  initials: { color: colors.blue, fontWeight: '700' },
});
