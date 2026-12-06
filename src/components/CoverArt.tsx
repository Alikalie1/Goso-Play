import { Image, type ImageStyle } from 'expo-image';
import { useState } from 'react';
import type { StyleProp } from 'react-native';

type CoverArtProps = {
  uri?: string | null;
  style: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
};

const defaultCover = require('@/assets/images/goso-cover-photo.png');

export function CoverArt({ uri, style, accessibilityLabel = 'Goso Play cover art' }: CoverArtProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  return (
    <Image
      source={uri && failedUri !== uri ? { uri } : defaultCover}
      style={style}
      contentFit="cover"
      accessibilityLabel={accessibilityLabel}
      onError={() => {
        if (uri) setFailedUri(uri);
      }}
    />
  );
}
