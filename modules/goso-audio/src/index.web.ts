import type { GosoEqSettings } from './index';

export const GosoAudio = {
  setEq: async (_settings: GosoEqSettings): Promise<void> => {
    throw new Error('GosoAudio equalizer effects are only available on Android.');
  },
};
