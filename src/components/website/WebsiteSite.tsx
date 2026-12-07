import { Link, Stack, type Href } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const colors = {
  background: '#0B0418',
  backgroundRaised: '#14082E',
  surface: '#1E1040',
  surfaceRaised: '#2A1A55',
  text: '#F3EEFF',
  muted: '#A99BD1',
  violet: '#A78BFA',
  gold: '#FBBF24',
  border: 'rgba(255,255,255,0.12)',
};

const navigationLinks = [
  { href: '/', label: 'Home' },
  { href: '/download', label: 'Download' },
  { href: '/whats-new', label: "What's new" },
  { href: '/learn', label: 'Learn' },
  { href: '/library', label: 'Music & videos' },
] satisfies { href: Href; label: string }[];

export function useWebsiteMeta(title: string, description: string, noindex = false) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    document.title = title;
    const setMeta = (attribute: 'name' | 'property', key: string, content: string) => {
      let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attribute, key);
        document.head.append(tag);
      }
      tag.content = content;
    };

    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex,nofollow' : 'index,follow');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
  }, [description, noindex, title]);
}

function NavigationLink({ href, children }: { href: Href; children: string }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={styles.navigationLink}>
        <Text style={styles.navigationText}>{children}</Text>
      </Pressable>
    </Link>
  );
}

export function WebsiteButtonLink({
  href,
  children,
  variant = 'primary',
  style,
}: {
  href: Href;
  children: string;
  variant?: 'primary' | 'secondary' | 'outline';
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        style={({ pressed }) => [
          styles.button,
          variant === 'secondary' && styles.buttonSecondary,
          variant === 'outline' && styles.buttonOutline,
          pressed && websiteStyles.pressed,
          style,
        ]}>
        <Text
          style={[
            styles.buttonText,
            variant !== 'primary' && styles.buttonTextLight,
          ]}>
          {children}
        </Text>
      </Pressable>
    </Link>
  );
}

export function WebsiteHeader() {
  return (
    <>
      {Platform.OS === 'web' && (
        <Link href="/#main-content" asChild>
          <Pressable accessibilityRole="link" style={styles.skipLink}>
            <Text style={styles.skipLinkText}>Skip to content</Text>
          </Pressable>
        </Link>
      )}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <Link href="/" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="Goso Play home">
              <Text style={styles.brand}>Goso Play</Text>
            </Pressable>
          </Link>
          <View style={styles.navigation} accessibilityRole="navigation">
            {navigationLinks.map((item) => (
              <NavigationLink key={item.label} href={item.href}>
                {item.label}
              </NavigationLink>
            ))}
          </View>
          <WebsiteButtonLink href="/songs" variant="secondary" style={styles.openAppButton}>
            Open app
          </WebsiteButtonLink>
        </View>
      </View>
    </>
  );
}

export function WebsiteFooter() {
  return (
    <View style={styles.footer}>
      <View style={styles.footerInner}>
        <Text style={styles.footerText}>© {new Date().getFullYear()} Goso Play</Text>
        <NavigationLink href="/privacy">Privacy policy</NavigationLink>
        <NavigationLink href="/terms">Terms</NavigationLink>
        <NavigationLink href="/delete-account">Delete your account</NavigationLink>
        <NavigationLink href="/support">Support</NavigationLink>
      </View>
    </View>
  );
}

export function WebsiteFrame({ children }: { children: ReactNode }) {
  return (
    <View style={styles.frame}>
      <WebsiteHeader />
      <View style={styles.frameContent}>{children}</View>
      <WebsiteFooter />
    </View>
  );
}

export function WebsiteLayout() {
  const stack = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );

  return Platform.OS === 'web' ? (
    <WebsiteFrame>{stack}</WebsiteFrame>
  ) : (
    stack
  );
}

export function WebsitePageScroll({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={styles.pageScroll}
      contentContainerStyle={styles.pageContent}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function WebsitePageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.pageHeader}>
      <View style={websiteStyles.contentWidth}>
        <Text accessibilityRole="header" style={styles.pageTitle}>{title}</Text>
        <Text style={styles.pageSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

export function WebsiteSection({
  children,
  alternate = false,
}: {
  children: ReactNode;
  alternate?: boolean;
}) {
  return (
    <View style={[styles.section, alternate && styles.sectionAlternate]}>
      <View style={websiteStyles.contentWidth}>{children}</View>
    </View>
  );
}

export const websiteStyles = StyleSheet.create({
  contentWidth: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    paddingHorizontal: 22,
  },
  heading: {
    color: colors.text,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  subheading: {
    color: colors.muted,
    fontSize: 18,
    lineHeight: 27,
  },
  body: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 22,
    gap: 8,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
  },
  note: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 14,
    color: colors.text,
    fontSize: 15,
    lineHeight: 23,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  empty: {
    color: colors.muted,
    fontSize: 16,
    paddingVertical: 38,
    textAlign: 'center',
  },
  inlineLink: {
    color: colors.violet,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.76,
  },
});

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    backgroundColor: colors.background,
  },
  frameContent: {
    flex: 1,
    minHeight: 0,
  },
  pageScroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  pageContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  header: {
    zIndex: 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  headerInner: {
    width: '100%',
    maxWidth: 1124,
    alignSelf: 'center',
    minHeight: 68,
    paddingHorizontal: 22,
    paddingVertical: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brand: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    paddingVertical: 8,
  },
  navigation: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
    gap: 2,
  },
  navigationLink: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  navigationText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  openAppButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  button: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: colors.gold,
  },
  buttonSecondary: {
    backgroundColor: colors.surfaceRaised,
  },
  buttonOutline: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    backgroundColor: 'transparent',
  },
  buttonText: {
    color: colors.backgroundRaised,
    fontSize: 15,
    fontWeight: '800',
  },
  buttonTextLight: {
    color: colors.text,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 18,
  },
  footerInner: {
    width: '100%',
    maxWidth: 1124,
    alignSelf: 'center',
    paddingHorizontal: 22,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    color: colors.muted,
    fontSize: 13,
    marginRight: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  skipLink: {
    position: 'absolute',
    left: 12,
    top: -80,
    zIndex: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.gold,
    borderRadius: 10,
  },
  skipLinkText: {
    color: colors.backgroundRaised,
    fontWeight: '700',
  },
  pageHeader: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.backgroundRaised,
    paddingTop: 44,
    paddingBottom: 34,
  },
  pageTitle: {
    color: colors.text,
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  pageSubtitle: {
    color: colors.muted,
    fontSize: 18,
    lineHeight: 27,
    marginTop: 6,
  },
  section: {
    paddingVertical: 56,
  },
  sectionAlternate: {
    backgroundColor: colors.backgroundRaised,
  },
});
