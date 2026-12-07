import { Platform } from 'react-native';

import { NotFoundPage } from '@/components/website/WebsitePages';
import { WebsiteFrame } from '@/components/website/WebsiteSite';

export default function NotFoundRoute() {
  return Platform.OS === 'web' ? (
    <WebsiteFrame>
      <NotFoundPage />
    </WebsiteFrame>
  ) : (
    <NotFoundPage />
  );
}
