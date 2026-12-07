import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { colors, radius, spacing } from '@/theme/tokens';

type Props = TextInputProps & {
  label: string;
  error?: string;
  password?: boolean;
};

export function TextField({ label, error, password, style, editable = true, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(password));

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[
        styles.field,
        focused && styles.focused,
        Boolean(error) && styles.error,
        !editable && styles.disabled,
      ]}>
        <TextInput
          {...props}
          editable={editable}
          secureTextEntry={password ? hidden : props.secureTextEntry}
          keyboardAppearance="dark"
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primarySoft}
          cursorColor={colors.accent}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, style]}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((value) => !value)}
            style={styles.passwordControl}>
            <Text style={styles.passwordText}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { color: colors.textMuted, fontSize: 12 },
  field: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    backgroundColor: colors.surface,
  },
  focused: { borderWidth: 2, borderColor: colors.borderFocus },
  error: { borderWidth: 2, borderColor: colors.danger },
  disabled: { opacity: 0.5 },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: spacing[2],
    color: colors.text,
    fontSize: 15,
  },
  passwordControl: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  passwordText: { color: colors.primarySoft, fontSize: 12, fontWeight: '700' },
  errorText: { color: colors.danger, fontSize: 12 },
});
