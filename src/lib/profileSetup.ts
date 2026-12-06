import AsyncStorage from '@react-native-async-storage/async-storage';

function profileSetupKey(userId: string): string {
  return `goso:profile-setup:${userId}`;
}

function avatarKey(userId: string): string {
  return `goso:profile-avatar:${userId}`;
}

export async function hasCompletedProfileSetup(userId: string): Promise<boolean> {
  return (await AsyncStorage.getItem(profileSetupKey(userId))) === '1';
}

export async function markProfileSetupComplete(userId: string): Promise<void> {
  await AsyncStorage.setItem(profileSetupKey(userId), '1');
}

export async function getProfileAvatarUri(userId: string): Promise<string | null> {
  return AsyncStorage.getItem(avatarKey(userId));
}

export async function saveProfileAvatarUri(userId: string, uri: string): Promise<void> {
  await AsyncStorage.setItem(avatarKey(userId), uri);
}
