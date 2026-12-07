import { useLocalSearchParams } from 'expo-router';

import { LearnArticlePage } from '@/components/website/WebsitePages';

export default function LearnArticleRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <LearnArticlePage slug={slug} />;
}
