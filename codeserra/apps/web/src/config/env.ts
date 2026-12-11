import { getGraphicsPreset } from '../world/config/graphics'

export const env = {
  defaultGraphics: getGraphicsPreset(import.meta.env.VITE_DEFAULT_GRAPHICS),
}
