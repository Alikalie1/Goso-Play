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
} as const;

export type EqTheme = keyof typeof eqThemes;
