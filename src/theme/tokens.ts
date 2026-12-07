export const colors = {
  bg: '#14082E',
  surface: '#1E1040',
  surfaceHigh: '#2A1A55',
  text: '#F3EEFF',
  textMuted: '#A99BD1',
  primary: '#7C3AED',
  primarySoft: '#A78BFA',
  accent: '#FBBF24',
  onAccent: '#14082E',
  border: 'rgba(255,255,255,0.18)',
  borderFocus: '#A78BFA',
  danger: '#F87171',
  success: '#4ADE80',
} as const;

export const radius = {
  field: 12,
  card: 20,
  sheet: 26,
  pill: 999,
} as const;

export const spacing = {
  1: 8,
  2: 16,
  3: 24,
  4: 32,
  5: 40,
  6: 48,
} as const;

export const typography = {
  title: { fontSize: 24, fontWeight: '700' as const },
  section: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
} as const;

