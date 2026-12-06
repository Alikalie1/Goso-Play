import * as MediaLibrary from 'expo-media-library/legacy';
import { AppState, Platform } from 'react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type MediaPermission = MediaLibrary.PermissionResponse | null;

type LibraryPermissionContextValue = {
  permission: MediaPermission;
  hasAccess: boolean;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  requestAccess: () => Promise<MediaPermission>;
};

const LibraryPermissionContext = createContext<LibraryPermissionContextValue | null>(null);
const GRANULAR_PERMISSIONS: MediaLibrary.GranularPermission[] = ['audio', 'video'];

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to check media library permission.';
}

export function LibraryPermissionProvider({ children }: { children: ReactNode }) {
  const [permission, setPermission] = useState<MediaPermission>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestInProgress = useRef(false);
  const operationId = useRef(0);

  const refresh = useCallback(async () => {
    if (requestInProgress.current) return;
    const currentOperation = ++operationId.current;
    setIsLoading(true);
    try {
      if (Platform.OS === 'web') {
        if (currentOperation === operationId.current) {
          setPermission(null);
          setError('The media library is unavailable in web browsers. Open Goso Play on Android or iOS to use local media.');
        }
        return;
      }
      if (!(await MediaLibrary.isAvailableAsync())) {
        throw new Error('The media library is unavailable on this device.');
      }
      const current = await MediaLibrary.getPermissionsAsync(false, GRANULAR_PERMISSIONS);
      if (currentOperation === operationId.current) {
        setPermission(current);
        setError(null);
      }
    } catch (permissionError: unknown) {
      if (currentOperation === operationId.current) setError(messageFrom(permissionError));
    } finally {
      if (currentOperation === operationId.current) setIsLoading(false);
    }
  }, []);

  const requestAccess = useCallback(async () => {
    const currentOperation = ++operationId.current;
    requestInProgress.current = true;
    setIsLoading(true);
    try {
      if (Platform.OS === 'web') {
        if (currentOperation === operationId.current) {
          setPermission(null);
          setError('The media library is unavailable in web browsers. Open Goso Play on Android or iOS to use local media.');
        }
        return null;
      }
      if (!(await MediaLibrary.isAvailableAsync())) {
        throw new Error('The media library is unavailable on this device.');
      }
      const requested = await MediaLibrary.requestPermissionsAsync(false, GRANULAR_PERMISSIONS);
      if (currentOperation === operationId.current) {
        setPermission(requested);
        setError(null);
      }
      return requested;
    } catch (permissionError: unknown) {
      if (currentOperation === operationId.current) setError(messageFrom(permissionError));
      return null;
    } finally {
      requestInProgress.current = false;
      if (currentOperation === operationId.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });

    return () => subscription.remove();
  }, [refresh]);

  const value = useMemo(
    () => ({
      permission,
      hasAccess: permission?.granted === true,
      isLoading,
      error,
      refresh,
      requestAccess,
    }),
    [permission, isLoading, error, refresh, requestAccess],
  );

  return (
    <LibraryPermissionContext.Provider value={value}>{children}</LibraryPermissionContext.Provider>
  );
}

export function useLibraryPermission(): LibraryPermissionContextValue {
  const context = useContext(LibraryPermissionContext);
  if (!context) throw new Error('useLibraryPermission must be used within LibraryPermissionProvider.');
  return context;
}
