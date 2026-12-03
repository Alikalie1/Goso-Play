import { Redirect } from 'expo-router';

import { useAuth } from '@/providers/AuthProvider';
import { useLibraryPermission } from '@/providers/LibraryPermissionProvider';

export default function IndexScreen() {
  const { isGuest, session, isLoading } = useAuth();
  const { hasAccess, isLoading: isPermissionLoading } = useLibraryPermission();

  if (isLoading || ((session || isGuest) && isPermissionLoading)) return null;
  if (!session && !isGuest) return <Redirect href="/(auth)/signup" />;
  if (!hasAccess) return <Redirect href="/permissions" />;
  return <Redirect href="/(tabs)/songs" />;
}
