import { Image, type ImageStyle } from 'expo-image';
import { useEffect, useState } from 'react';
import type { StyleProp } from 'react-native';

type CoverArtProps = {
  uri?: string | null;
  style: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
};

const defaultCover = require('@/assets/images/default-cover.png');

export function CoverArt({ uri, style, accessibilityLabel = 'Goso Play cover art' }: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  return (
    <Image
      source={uri && !failed ? { uri } : defaultCover}
      style={style}
      contentFit="cover"
      accessibilityLabel={accessibilityLabel}
      onError={() => setFailed(true)}
    />
  );
}
