import { useCallback, useEffect, useRef, useState } from 'react';

import type { MediaPage } from '@/lib/library';

type PageLoader<T> = (cursor?: string) => Promise<MediaPage<T>>;
type KeyGetter<T> = (item: T) => string;

function mergeUnique<T>(current: T[], incoming: T[], getKey: KeyGetter<T>): T[] {
  const items = new Map(current.map((item) => [getKey(item), item]));
  for (const item of incoming) {
    if (!items.has(getKey(item))) items.set(getKey(item), item);
  }
  return Array.from(items.values());
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load your media library.';
}

export function usePagedMedia<T>(loadPage: PageLoader<T>, getKey: KeyGetter<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const cursor = useRef<string | null>(null);
  const requestId = useRef(0);
  const loadingMore = useRef(false);

  const refresh = useCallback(async () => {
    const currentRequest = ++requestId.current;
    cursor.current = null;
    loadingMore.current = false;
    setItems([]);
    setIsLoading(true);
    setIsLoadingMore(false);
    setHasNextPage(false);
    setError(null);
    try {
      const page = await loadPage();
      if (currentRequest !== requestId.current) return;
      setItems(mergeUnique([], page.items, getKey));
      cursor.current = page.cursor;
      setHasNextPage(page.hasNextPage);
    } catch (loadError: unknown) {
      if (currentRequest === requestId.current) setError(messageFrom(loadError));
    } finally {
      if (currentRequest === requestId.current) setIsLoading(false);
    }
  }, [getKey, loadPage]);

  const loadMore = useCallback(async () => {
    if (!hasNextPage || loadingMore.current || !cursor.current) return;
    const currentRequest = requestId.current;
    loadingMore.current = true;
    setIsLoadingMore(true);
    setError(null);
    try {
      const page = await loadPage(cursor.current);
      if (currentRequest !== requestId.current) return;
      setItems((current) => mergeUnique(current, page.items, getKey));
      cursor.current = page.cursor;
      setHasNextPage(page.hasNextPage);
    } catch (loadError: unknown) {
      if (currentRequest === requestId.current) setError(messageFrom(loadError));
    } finally {
      if (currentRequest === requestId.current) {
        loadingMore.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [getKey, hasNextPage, loadPage]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { items, isLoading, isLoadingMore, hasNextPage, error, refresh, loadMore };
}
