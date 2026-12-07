import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenNavigation } from '@/components/ScreenNavigation';
import { Brand } from '@/constants/theme';

export type LegalSection = {
  heading: string;
  paragraphs: string[];
};

type LegalDocumentProps = {
  title: string;
  updated: string;
  introduction: string;
  sections: LegalSection[];
  showNavigation?: boolean;
};

const CONTACT_EMAIL = 'alikaliefofanahh@gmail.com';

export function LegalDocument({
  title,
  updated,
  introduction,
  sections,
  showNavigation = true,
}: LegalDocumentProps) {
  const [contactError, setContactError] = useState<string | null>(null);

  const contactUs = async () => {
    setContactError(null);
    try {
      await Linking.openURL(`mailto:${CONTACT_EMAIL}`);
    } catch (error: unknown) {
      setContactError(
        error instanceof Error ? error.message : 'Unable to open your email application.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {showNavigation && <ScreenNavigation title={title} showHome={false} />}
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.updated}>Last updated: {updated}</Text>
        <Text style={styles.paragraph}>{introduction}</Text>
        {sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text style={styles.heading}>{section.heading}</Text>
            {section.paragraphs.map((paragraph, index) => (
              <Text key={`${section.heading}-${index}`} style={styles.paragraph}>
                {paragraph}
              </Text>
            ))}
          </View>
        ))}
        <View style={styles.section}>
          <Text style={styles.heading}>Contact</Text>
          <Text style={styles.paragraph}>
            For questions about this document or Goso Play, contact us at:
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => void contactUs()}
            style={({ pressed }) => [styles.contactButton, pressed && styles.pressed]}>
            <Text style={styles.contactText}>{CONTACT_EMAIL}</Text>
          </Pressable>
          {contactError && (
            <Text accessibilityRole="alert" style={styles.error}>
              {contactError}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 760,
    gap: 16,
    padding: 24,
    paddingBottom: 48,
  },
  title: {
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
  },
  updated: {
    color: Brand.textMuted,
    fontSize: 13,
  },
  section: {
    gap: 8,
    padding: 16,
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  heading: {
    color: Brand.text,
    fontSize: 17,
    fontWeight: '700',
  },
  paragraph: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  contactButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  contactText: {
    color: Brand.gold,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
  },
});
