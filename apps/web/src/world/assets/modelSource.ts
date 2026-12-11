import type { TextureQuality } from '../config/graphics'
import type { ModelSources } from './types'

export function getModelPath(sources: ModelSources, quality: TextureQuality) {
  return sources[quality] ?? sources.standard
}
