import { useEffect } from 'react';

export function usePageMeta(title: string, description: string, noindex = false) {
  useEffect(() => {
    document.title = title;
    const descriptionTag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const robotsTag = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    const ogDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
    if (descriptionTag) descriptionTag.content = description;
    if (robotsTag) robotsTag.content = noindex ? 'noindex,nofollow' : 'index,follow';
    if (ogTitle) ogTitle.content = title;
    if (ogDescription) ogDescription.content = description;
  }, [description, noindex, title]);
}
