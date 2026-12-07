import { Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  useWebsiteMeta,
  WebsiteButtonLink,
  WebsitePageHeader,
  WebsitePageScroll,
  WebsiteSection,
  websiteStyles,
} from '@/components/website/WebsiteSite';

const screenshots = [
  require('../../../website/public/assets/screenshot-1-library.jpg'),
  require('../../../website/public/assets/screenshot-2-now-playing.jpg'),
  require('../../../website/public/assets/screenshot-3-equalizer.jpg'),
];

const features = [
  ['Your whole library', 'Find songs on your phone, with search, favorites, and a mini-player that stays with you.'],
  ['Videos your way', 'Rotate, change speed, fit or fill the screen, and lock the controls while you watch.'],
  ['Five-band equalizer', 'Shape the sound with presets, a custom EQ curve, and a bass control.'],
  ['Playlists', 'Create playlists, reorder songs, and explore picks curated by Goso Play.'],
  ['Sync with an account', 'Sign up to sync playlists and favorites, or use guest mode on your device.'],
  ['Goso Night', 'One deep-violet theme, designed for comfortable listening day or night.'],
];

const guideSections = [
  {
    title: 'Getting started',
    items: [
      ['Install Goso Play', 'Download a verified APK on your Android phone, open it, and follow Android’s installation prompts.'],
      ['Create an account or skip', 'Sign up to sync playlists and favorites, or choose guest mode to play media stored on your phone.'],
      ['Allow access to music and videos', 'Allow media access when Android asks. If access is denied, open Settings, then Apps, then Goso Play, then Permissions.'],
    ],
  },
  {
    title: 'Music',
    items: [
      ['Play a song', 'Open Songs and tap a song. Use the mini-player or open the full player for the seek bar, shuffle, repeat, previous, and next.'],
      ['Search and favorites', 'Search from the Songs tab. Tap the heart on a song to add it to Favorites; favorites require an account.'],
      ['Shuffle and repeat', 'Tap shuffle for random playback. Repeat cycles through all songs, the current song, and off.'],
    ],
  },
  {
    title: 'Videos',
    items: [
      ['Watch a video', 'Open the Videos tab and tap a video. Tap the screen to show or hide playback controls.'],
      ['Rotate, speed, fit, and lock', 'Rotate to change orientation. Adjust playback speed, choose Fit or Fill, and lock controls while watching.'],
    ],
  },
  {
    title: 'Equalizer',
    items: [
      ['Change the sound', 'Open Equalizer, turn it on, and adjust the five bands from bass to treble. Choose a preset or make your own.'],
      ['Bass boost', 'Increase bass gradually. If you hear distortion, lower the bass boost.'],
    ],
  },
  {
    title: 'Playlists and favorites',
    items: [
      ['Create a playlist', 'Open Playlists, tap +, enter a name, and add songs from the song menu or the Add songs row.'],
      ['Reorder or remove songs', 'Edit a playlist to move or remove songs. Removing a song from a playlist does not delete it from your phone.'],
      ['Playlists from Goso Play', 'Curated playlists contain tracks that play when the same media is available on your phone.'],
    ],
  },
  {
    title: 'Updates and downloads',
    items: [
      ['Update Goso Play', 'Download the latest verified APK and install it over the existing version. Your account and playlists stay.'],
      ['Music and video downloads', 'The Music & videos page lists files shared by Goso Play when downloads are available.'],
    ],
  },
  {
    title: 'Troubleshooting',
    items: [
      ['“App not installed” or “invalid package”', 'Check that the file ends in .apk, download it again on a stable connection, and confirm your Android version meets the download requirements.'],
      ['My songs do not show up', 'Check media permissions, then close and reopen the app. Files in hidden folders or unsupported formats may not appear.'],
      ['No sound or the equalizer does nothing', 'Check phone volume and equalizer settings. Restart the app and note your phone model if the problem continues.'],
      ['I forgot my password', 'On the login screen, tap Forgot password and follow the link sent to your email.'],
      ['Delete my account', 'See the Delete your account page for information about requesting account deletion.'],
    ],
  },
] satisfies { title: string; items: [string, string][] }[];

export function WebsiteHomePage() {
  const { width } = useWindowDimensions();
  const wide = width >= 820;
  const phoneWidth = width >= 1000 ? 150 : width >= 600 ? 128 : Math.max(82, (width - 72) / 3);
  const phoneHeight = phoneWidth * 1.94;
  useWebsiteMeta(
    'Goso Play – your music player for Android',
    'Play music and videos, shape the sound with a five-band equalizer, and organize playlists.',
  );

  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <LinearGradient
          colors={['#7C3AED', '#3B1D7A', '#14082E']}
          locations={[0, 0.58, 1]}
          start={{ x: 0.85, y: 0 }}
          end={{ x: 0.15, y: 1 }}
          style={pageStyles.hero}>
          <View
            style={[
              websiteStyles.contentWidth,
              pageStyles.heroInner,
              wide ? pageStyles.heroRow : pageStyles.heroColumn,
            ]}>
            <View style={pageStyles.heroCopy}>
              <Text style={pageStyles.pill}>Your music player for Android</Text>
              <Text
                accessibilityRole="header"
                style={[
                  pageStyles.heroTitle,
                  { fontSize: width < 500 ? 38 : wide ? 58 : 48, lineHeight: width < 500 ? 43 : wide ? 63 : 53 },
                ]}>
                {'Your music.\nYour moments.'}
              </Text>
              <Text style={pageStyles.heroLead}>
                A music and video player with a five-band equalizer, playlists, and one deep-violet
                Goso Night look.
              </Text>
              <View style={pageStyles.buttonRow}>
                <WebsiteButtonLink href="/download">Download for Android</WebsiteButtonLink>
                <WebsiteButtonLink href="/learn" variant="outline">Learn how it works</WebsiteButtonLink>
              </View>
            </View>
            <View
              accessibilityLabel="Goso Play app screenshots"
              style={[pageStyles.phones, { height: phoneHeight + 20 }]}>
              {screenshots.map((source, index) => (
                <Image
                  key={index}
                  accessibilityLabel={[
                    'Goso Play music library',
                    'Goso Play now playing screen',
                    'Goso Play equalizer',
                  ][index]}
                  source={source}
                  resizeMode="cover"
                  style={[
                    pageStyles.phoneImage,
                    {
                      width: phoneWidth,
                      height: phoneHeight,
                      left: `${index * 31}%`,
                      top: index === 1 ? 0 : 20,
                      transform: [{ rotate: index === 0 ? '-5deg' : index === 2 ? '5deg' : '0deg' }],
                      zIndex: index === 1 ? 2 : 1,
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        </LinearGradient>

        <WebsiteSection>
          <Text accessibilityRole="header" style={websiteStyles.heading}>
            Everything you need to listen
          </Text>
          <Text style={websiteStyles.subheading}>Simple to use, and made to sound great.</Text>
          <View style={pageStyles.featureGrid}>
            {features.map(([title, copy]) => (
              <View key={title} style={[websiteStyles.card, pageStyles.featureCard]}>
                <Text accessibilityRole="header" style={websiteStyles.cardTitle}>{title}</Text>
                <Text style={websiteStyles.body}>{copy}</Text>
              </View>
            ))}
          </View>
        </WebsiteSection>

        <WebsiteSection alternate>
          <Text accessibilityRole="header" style={websiteStyles.heading}>Latest release</Text>
          <Text style={websiteStyles.note}>
            Release information will appear here when the website is connected to its Supabase
            project.
          </Text>
          <WebsiteButtonLink href="/whats-new" variant="secondary" style={pageStyles.afterNote}>
            All release notes
          </WebsiteButtonLink>
        </WebsiteSection>

        <WebsiteSection>
          <Text accessibilityRole="header" style={websiteStyles.heading}>Get started in three steps</Text>
          <View style={pageStyles.steps}>
            {[
              ['Download', 'Get the latest APK from the Download page.'],
              ['Install', 'Open the file and allow the install when Android asks.'],
              ['Listen', 'Allow access to your music and videos, then tap a song.'],
            ].map(([title, copy], index) => (
              <View key={title} style={pageStyles.step}>
                <Text style={pageStyles.stepNumber}>{index + 1}</Text>
                <View style={pageStyles.stepCopy}>
                  <Text style={websiteStyles.cardTitle}>{title}</Text>
                  <Text style={websiteStyles.body}>{copy}</Text>
                </View>
              </View>
            ))}
          </View>
          <View style={[pageStyles.buttonRow, pageStyles.afterNote]}>
            <WebsiteButtonLink href="/download">Download Goso Play</WebsiteButtonLink>
            <WebsiteButtonLink href="/library" variant="secondary">Free music & videos</WebsiteButtonLink>
          </View>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function DownloadPage() {
  useWebsiteMeta(
    'Download Goso Play for Android',
    'Download the latest verified Goso Play Android release and view installation instructions.',
  );
  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader
          title="Download Goso Play"
          subtitle="Always get the newest verified version here."
        />
        <WebsiteSection>
          <Text style={websiteStyles.note}>No verified release is published yet. Please check back soon.</Text>
          <Text accessibilityRole="header" style={[websiteStyles.heading, pageStyles.sectionTitle]}>
            How to install
          </Text>
          <View style={pageStyles.steps}>
            {[
              ['Download the APK', 'Tap the download button on your Android phone. The file name ends in .apk.'],
              ['Allow the install', 'Open the file. If Android asks, allow installs from your browser or Files app for this one time.'],
              ['Tap Install', 'Only install APKs you have verified and trust.'],
            ].map(([title, copy], index) => (
              <View key={title} style={pageStyles.step}>
                <Text style={pageStyles.stepNumber}>{index + 1}</Text>
                <View style={pageStyles.stepCopy}>
                  <Text style={websiteStyles.cardTitle}>{title}</Text>
                  <Text style={websiteStyles.body}>{copy}</Text>
                </View>
              </View>
            ))}
          </View>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function ReleasesPage() {
  useWebsiteMeta("What's new | Goso Play", 'Verified Goso Play Android release notes and version history.');
  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader title="What's new" subtitle="Release notes for Goso Play on Android." />
        <WebsiteSection>
          <Text style={websiteStyles.empty}>No published releases are available yet.</Text>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function LearnPage() {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const filteredSections = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return guideSections
      .map((section) => ({
        ...section,
        items: section.items.filter(([question, answer]) =>
          `${question} ${answer}`.toLowerCase().includes(normalizedQuery),
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [query]);
  useWebsiteMeta('Learn Goso Play', 'Guides for installing Goso Play and using music, video, equalizer, and playlists.');

  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader title="Learn Goso Play" subtitle="Quick answers to help you get listening." />
        <WebsiteSection>
          <TextInput
            accessibilityLabel="Search help guides"
            autoCapitalize="none"
            onChangeText={setQuery}
            placeholder="Search guides"
            placeholderTextColor="#A99BD1"
            style={pageStyles.search}
            value={query}
          />
          {filteredSections.length === 0 ? (
            <Text style={websiteStyles.empty}>No guides match your search.</Text>
          ) : filteredSections.map((section) => (
            <View key={section.title} style={pageStyles.guideSection}>
              <Text accessibilityRole="header" style={pageStyles.guideTitle}>{section.title}</Text>
              {section.items.map(([question, answer]) => {
                const isExpanded = expanded === question;
                return (
                  <View key={question} style={pageStyles.accordion}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isExpanded }}
                      onPress={() => setExpanded(isExpanded ? null : question)}
                      style={({ pressed }) => [pageStyles.accordionButton, pressed && websiteStyles.pressed]}>
                      <Text style={pageStyles.accordionQuestion}>{question}</Text>
                      <Text style={pageStyles.accordionToggle}>{isExpanded ? '−' : '+'}</Text>
                    </Pressable>
                    {isExpanded && (
                      <Text style={[websiteStyles.body, pageStyles.accordionAnswer]}>{answer}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
          <Text style={[websiteStyles.body, pageStyles.guideLinks]}>
            More guides:{' '}
            {[
              ['Installation', 'install'],
              ['Permissions', 'permissions'],
              ['Music', 'music'],
              ['Video', 'video'],
              ['Equalizer', 'equalizer'],
              ['Playlists', 'playlists'],
              ['Accounts', 'accounts'],
              ['Updates', 'updates'],
              ['Troubleshooting', 'troubleshooting'],
            ].map(([label, slug], index, all) => (
              <Text key={slug}>
                <Link
                  href={{ pathname: '/learn/[slug]', params: { slug } }}
                  style={websiteStyles.inlineLink}>
                  {label}
                </Link>
                {index < all.length - 1 ? ', ' : '.'}
              </Text>
            ))}
          </Text>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function LearnArticlePage({ slug }: { slug: string }) {
  const title = slug.replace(/-/g, ' ').replace(/^./, (character) => character.toUpperCase());
  useWebsiteMeta(`${title} guide | Goso Play`, `Learn about ${title.toLowerCase()} in Goso Play.`);
  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader title={title} subtitle="Goso Play guide." />
        <WebsiteSection>
          <Text style={[websiteStyles.body, pageStyles.articleCopy]}>This guide is being prepared.</Text>
          <Link href="/learn" style={websiteStyles.inlineLink}>Back to all guides</Link>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function LibraryPage() {
  useWebsiteMeta('Free music and videos | Goso Play', 'Explore media shared by Goso Play.');
  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader
          title="Music & videos"
          subtitle="Listen, explore, and download media shared by Goso Play."
        />
        <WebsiteSection>
          <Text style={websiteStyles.empty}>No downloads are available yet. Check back soon.</Text>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function SupportPage() {
  useWebsiteMeta('Support | Goso Play', 'Get help with Goso Play.');
  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader title="Support" subtitle="Get help with Goso Play." />
        <WebsiteSection>
          <Text style={[websiteStyles.body, pageStyles.articleCopy]}>
            Contact support will be available when the production support address is configured.
          </Text>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function DeleteAccountPage() {
  useWebsiteMeta(
    'Delete your account | Goso Play',
    'How to request deletion of your Goso Play account and associated cloud data.',
  );
  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader
          title="Delete your account"
          subtitle="Information about requesting deletion of your account and associated cloud data."
        />
        <WebsiteSection>
          <View style={pageStyles.prose}>
            <Text style={websiteStyles.body}>
              Account deletion is not yet available from this website or the app. Contact support
              to request deletion; the support contact will be configured before this page is
              published.
            </Text>
            <Text style={websiteStyles.body}>
              Local music and video files are stored on your device and are not deleted by an
              account request.
            </Text>
          </View>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

export function NotFoundPage() {
  useWebsiteMeta('Page not found | Goso Play', 'This Goso Play page could not be found.', true);
  return (
    <WebsitePageScroll>
      <View nativeID="main-content">
        <WebsitePageHeader title="Page not found" subtitle="That page may have moved or no longer exists." />
        <WebsiteSection>
          <WebsiteButtonLink href="/">Return home</WebsiteButtonLink>
        </WebsiteSection>
      </View>
    </WebsitePageScroll>
  );
}

const pageStyles = StyleSheet.create({
  hero: {
    overflow: 'hidden',
  },
  heroInner: {
    paddingTop: 58,
    paddingBottom: 42,
    gap: 24,
    minHeight: 520,
    alignItems: 'center',
  },
  heroRow: {
    flexDirection: 'row',
  },
  heroColumn: {
    flexDirection: 'column',
  },
  heroCopy: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingBottom: 22,
  },
  pill: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.14)',
    color: '#FFFFFF',
    borderRadius: 30,
    paddingHorizontal: 14,
    paddingVertical: 7,
    fontSize: 14,
    marginBottom: 14,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 58,
    lineHeight: 63,
    letterSpacing: -1.2,
    fontWeight: '800',
  },
  heroLead: {
    maxWidth: 460,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 19,
    lineHeight: 29,
    marginTop: 18,
    marginBottom: 22,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  phones: {
    flex: 1,
    width: '100%',
    maxWidth: 500,
    position: 'relative',
    alignSelf: 'center',
  },
  phoneImage: {
    position: 'absolute',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.24)',
    backgroundColor: '#120822',
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 28,
  },
  featureCard: {
    flexGrow: 1,
    flexBasis: 280,
    minWidth: 240,
  },
  afterNote: {
    marginTop: 18,
  },
  steps: {
    gap: 14,
    marginTop: 24,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    padding: 18,
    backgroundColor: '#1E1040',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
  },
  stepNumber: {
    width: 34,
    height: 34,
    lineHeight: 34,
    borderRadius: 17,
    overflow: 'hidden',
    backgroundColor: '#FBBF24',
    color: '#14082E',
    textAlign: 'center',
    fontWeight: '800',
  },
  stepCopy: {
    flex: 1,
    gap: 4,
  },
  sectionTitle: {
    marginTop: 42,
    marginBottom: 12,
    fontSize: 28,
  },
  search: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    backgroundColor: '#1E1040',
    color: '#F3EEFF',
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 16,
  },
  guideSection: {
    marginTop: 20,
  },
  guideTitle: {
    color: '#F3EEFF',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 12,
  },
  accordion: {
    marginBottom: 10,
    backgroundColor: '#1E1040',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    overflow: 'hidden',
  },
  accordionButton: {
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  accordionQuestion: {
    flex: 1,
    color: '#F3EEFF',
    fontSize: 15,
    fontWeight: '700',
  },
  accordionToggle: {
    color: '#FBBF24',
    fontSize: 22,
    fontWeight: '700',
  },
  accordionAnswer: {
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  guideLinks: {
    marginTop: 24,
  },
  articleCopy: {
    maxWidth: 760,
    marginBottom: 20,
  },
  prose: {
    maxWidth: 760,
    gap: 16,
  },
});
