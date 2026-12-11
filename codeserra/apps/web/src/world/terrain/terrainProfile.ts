import { campus } from '../config/campus'
import { riverCenterAt, riverHalfWidthAt } from '../config/river'

function smoothstep(a: number, b: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Analytic profile independent of render tessellation. Crossing surfaces are defined separately.
export function terrainHeightAt(x: number, z: number) {
  const { river } = campus
  const bank = Math.abs(z - riverCenterAt(x)) - riverHalfWidthAt(x)
  const channel = (1 - smoothstep(-0.7, river.bankRun, bank)) * river.floorY
  const north = smoothstep(42, 59, -z) * (4.2 + 1.25 * Math.sin(x / 9))
  const edges = smoothstep(52, 60, Math.abs(x)) * (1.6 + 0.8 * Math.cos(z / 12))
  return channel + (north + edges) * smoothstep(2.2, 4.4, bank)
}
