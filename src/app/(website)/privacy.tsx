import { Platform } from 'react-native';

import { LegalDocument, type LegalSection } from '@/components/LegalDocument';

const sections: LegalSection[] = [
  {
    heading: 'Information you provide',
    paragraphs: [
      'When you create an account, Goso Play receives your email address, name, and the gender information you choose to provide. Your password is sent to Supabase Auth for authentication; Goso Play does not store it in app data or your profile.',
      'When you use signed-in features, we store information needed to provide them, such as playlists, favorites, playback history, playback preferences, and equalizer presets.',
    ],
  },
  {
    heading: 'Device media and permissions',
    paragraphs: [
      'If you grant media-library permission, Goso Play reads audio and video from your device so it can display and play your library. You can revoke this permission in your device settings.',
      'Your media files, device asset IDs, and local file paths are not uploaded. If you use cloud playback features while signed in, Goso Play may sync track metadata (such as title, artist, media type, and a key derived from the filename and duration) and playback history. This does not include the media file itself.',
    ],
  },
  {
    heading: 'Guest use and device storage',
    paragraphs: [
      'Guest mode keeps its guest-session flag and app preferences, including your appearance choice, in local app storage. Guest playback does not upload your local media library. Uninstalling the app or clearing its storage can remove locally stored preferences.',
    ],
  },
  {
    heading: 'How information is used and shared',
    paragraphs: [
      'We use account and usage information to provide sign-in, synchronize the cloud features you request, and keep the app functioning. Supabase provides authentication and database hosting for those cloud features and processes data on our behalf.',
      'Goso Play does not sell personal information. The app code does not include an advertising or analytics SDK. Information may still be processed by the infrastructure providers needed to operate the services.',
    ],
  },
  {
    heading: 'Retention and your choices',
    paragraphs: [
      'Cloud profile and activity data remain in the configured Supabase project while the account and related records are active. To ask to access, correct, or delete account information, contact us using the address below. We will review the request and applicable retention requirements.',
      'You can manage media permissions in your device settings. You can also use Goso Play as a guest without creating an account; cloud features require sign-in.',
    ],
  },
  {
    heading: 'Security and changes',
    paragraphs: [
      'We use the access controls provided by Supabase and the app to protect account data, but no internet service or storage method can be guaranteed completely secure.',
      'We may update this policy when the app or its data practices change. The “Last updated” date above indicates the current version. Continued use after an update means the revised policy applies to future use.',
    ],
  },
];

export default function PrivacyScreen() {
  return (
    <LegalDocument
      title="Privacy Policy"
      updated="December 4, 2026"
      introduction="This policy explains how Goso Play handles information when you use the app. It covers both local music and video playback and optional account-based cloud features."
      sections={sections}
      showNavigation={Platform.OS !== 'web'}
    />
  );
}
