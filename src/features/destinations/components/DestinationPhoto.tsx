import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, type ImageStyle, type StyleProp } from 'react-native';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { destinationPhotoUri } from '../lib/catalogueLogic';

const FALLBACK = require('../../home/assets/backg.png');

type Props = {
  entry: CatalogueEntry;
  width?: 640 | 828 | 1080;
  style?: StyleProp<ImageStyle>;
};

/** The destination's photo from the site, or the app's alpine background when it has none or fails. */
export default function DestinationPhoto({ entry, width = 640, style }: Props) {
  const uri = destinationPhotoUri(entry, width);
  const [failed, setFailed] = useState(false);

  return (
    <Image
      source={uri && !failed ? { uri } : FALLBACK}
      placeholder={FALLBACK}
      style={[StyleSheet.absoluteFill, style]}
      contentFit="cover"
      cachePolicy="memory-disk"
      transition={200}
      accessible={false}
      onError={() => setFailed(true)}
    />
  );
}
