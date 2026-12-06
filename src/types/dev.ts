export type VisualEffectIntensity = 'off' | 'low' | 'medium' | 'high';

export type ReducedMotionPreference = 'system' | 'on' | 'off';

export interface VisualSettings {
  animationsEnabled: boolean;
  particlesEnabled: boolean;
  effectIntensity: VisualEffectIntensity;
  reducedMotion: ReducedMotionPreference;
}

export const DEFAULT_VISUAL_SETTINGS: VisualSettings = {
  animationsEnabled: true,
  particlesEnabled: true,
  effectIntensity: 'medium',
  reducedMotion: 'system',
};

export interface DevRuntimeOverrides {
  unlimitedMoney: boolean;
  bypassEraUnlocks: boolean;
  waiveRent: boolean;
  waiveSalaries: boolean;
  waiveUpkeep: boolean;
}

export const DEFAULT_DEV_OVERRIDES: DevRuntimeOverrides = {
  unlimitedMoney: false,
  bypassEraUnlocks: false,
  waiveRent: false,
  waiveSalaries: false,
  waiveUpkeep: false,
};

export const DEV_SANDBOX_SLOT_ID = '__dev_test_sandbox__';
