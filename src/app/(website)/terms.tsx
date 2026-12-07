import { Platform } from 'react-native';

import { LegalDocument, type LegalSection } from '@/components/LegalDocument';

const sections: LegalSection[] = [
  {
    heading: 'Using Goso Play',
    paragraphs: [
      'Goso Play provides tools for browsing and playing media available on your device, with optional account features such as playlists, favorites, and playback synchronization. You are responsible for using the app in accordance with the laws that apply to you.',
      'If you create an account, provide accurate information and keep your sign-in credentials secure. You are responsible for activity carried out through your account. Contact us promptly if you believe it has been used without permission.',
    ],
  },
  {
    heading: 'Your media and content',
    paragraphs: [
      'You retain your rights to media you own or are authorized to use. You are responsible for obtaining the rights and permissions needed to play, organize, or otherwise use your media. Do not use Goso Play to infringe another person’s rights or distribute content without authorization.',
      'Goso Play accesses device media only after you grant permission. The app does not upload the media files themselves, though signed-in cloud features may store track metadata and playback activity as described in the Privacy Policy.',
    ],
  },
  {
    heading: 'Acceptable use',
    paragraphs: [
      'Do not misuse the app or its cloud services, attempt to gain unauthorized access, interfere with service operation, or use the service to violate applicable law or another person’s rights.',
      'We may restrict or suspend access when reasonably necessary to protect users, the service, or comply with legal obligations.',
    ],
  },
  {
    heading: 'Availability and third-party services',
    paragraphs: [
      'Some features depend on your device, operating system, permissions, network connection, and third-party services such as Supabase. Features may be unavailable or change over time. We do not control third-party services and their own terms may apply.',
      'We may update, modify, or discontinue parts of Goso Play. We will not exclude responsibilities that cannot legally be excluded.',
    ],
  },
  {
    heading: 'Disclaimer and liability',
    paragraphs: [
      'Goso Play is provided on an “as available” basis. To the extent allowed by applicable law, we do not make guarantees that the app will always be uninterrupted, error-free, or compatible with every device or media file.',
      'To the extent permitted by law, Goso Play is not liable for indirect or consequential losses arising from use of the app. Nothing in these terms limits liability where applicable law does not allow that limitation.',
    ],
  },
  {
    heading: 'Changes to these terms',
    paragraphs: [
      'We may update these terms as Goso Play changes. The “Last updated” date above identifies the current version. If you do not agree to updated terms, stop using the app and its services.',
    ],
  },
];

export default function TermsScreen() {
  return (
    <LegalDocument
      title="Terms and Conditions"
      updated="December 4, 2026"
      introduction="These terms apply to your use of Goso Play. By using the app, you agree to follow these terms and the laws applicable to you."
      sections={sections}
      showNavigation={Platform.OS !== 'web'}
    />
  );
}
