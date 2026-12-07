import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/tokens';

type Props = ViewProps & {
  children: ReactNode;
  scroll?: boolean;
};

export function Screen({ children, scroll = false, style, ...props }: Props) {
  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.scrollContent}
      {...(props as ViewProps)}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, style]} {...props}>{children}</View>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, style]}>
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 24 },
});

