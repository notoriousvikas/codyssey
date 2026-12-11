export type GraphicsPreset = 'low' | 'balanced' | 'high'
export type TextureQuality = 'low' | 'standard' | 'high'

export interface GraphicsSettings {
  shadowResolution: 0 | 512 | 1024 | 2048
  dpr: readonly [min: number, max: number]
  environmentalEffects: boolean
  textureQuality: TextureQuality
  antialias: boolean
  motion: 'system' | 'reduced'
}

export const graphicsPresets = {
  low: {
    shadowResolution: 0, dpr: [1, 1], environmentalEffects: false,
    textureQuality: 'low', antialias: false, motion: 'reduced',
  },
  balanced: {
    shadowResolution: 1024, dpr: [1, 1.5], environmentalEffects: false,
    textureQuality: 'standard', antialias: true, motion: 'system',
  },
  high: {
    shadowResolution: 2048, dpr: [1, 2], environmentalEffects: true,
    textureQuality: 'high', antialias: true, motion: 'system',
  },
} as const satisfies Record<GraphicsPreset, GraphicsSettings>

export function getGraphicsPreset(value: string | undefined): GraphicsPreset {
  if (value === 'low' || value === 'high') return value
  return 'balanced'
}

export function isMotionReduced(settings: GraphicsSettings, prefersReducedMotion: boolean) {
  return settings.motion === 'reduced' || prefersReducedMotion
}
