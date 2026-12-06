export const eqThemes = {
  dark: {
    bg: '#14082E',
    card: '#1E1040',
    tx: '#F3EEFF',
    mu: '#A99BD1',
    ln: '#A78BFA',
    hd: '#FBBF24',
    gr: 'rgba(255,255,255,0.10)',
    chip: '#2A1A55',
    on: '#14082E',
  },
  light: {
    bg: '#F6F2FF',
    card: '#FFFFFF',
    tx: '#1B1033',
    mu: '#6E6390',
    ln: '#7C3AED',
    hd: '#D97706',
    gr: 'rgba(27,16,51,0.10)',
    chip: '#EDE6FF',
    on: '#FFFFFF',
  },
} as const;

export type EqTheme = keyof typeof eqThemes;
