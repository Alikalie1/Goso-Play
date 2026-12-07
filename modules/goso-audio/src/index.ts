import { NativeModule, requireNativeModule } from 'expo-modules-core';

export type GosoEqSettings = {
  enabled: boolean;
  bandLevels: number[];
  bassStrength: number;
};

export type GosoEqInfo = {
  bandCount: number;
  centerFreqsHz: number[];
  minLevelMillibel: number;
  maxLevelMillibel: number;
  audioSessionId: number;
};

type GosoAudioNativeModule = NativeModule & {
  setQueue(tracks: Array<{ uri: string; title: string }>, index: number): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  seekTo(seconds: number): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  setEq(settings: GosoEqSettings): Promise<void>;
  getEqInfo(): Promise<GosoEqInfo>;
};

export const GosoAudio = requireNativeModule<GosoAudioNativeModule>('GosoAudio');
