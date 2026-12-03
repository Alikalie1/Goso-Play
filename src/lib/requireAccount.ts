import { Alert } from 'react-native';
import { router } from 'expo-router';

export function requireAccount(isGuest: boolean, feature: string): boolean {
  if (!isGuest) return true;

  Alert.alert('Create an account', `Sign up to use ${feature}.`, [
    { text: 'Not now', style: 'cancel' },
    { text: 'Sign up', onPress: () => router.push('/(auth)/signup') },
  ]);
  return false;
}
