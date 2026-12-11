import type { Bridge, Point3 } from '../config/types'

export function bridgeDeckHeight(bridge: Bridge, localZ: number) {
  const rampLength = (bridge.length - bridge.deckLength) / 2
  const distancePastDeck = Math.max(0, Math.abs(localZ) - bridge.deckLength / 2)
  return bridge.rise * Math.max(0, 1 - distancePastDeck / rampLength)
}

export function bridgeProfile(bridge: Bridge): readonly Point3[] {
  return [-bridge.length / 2, -bridge.deckLength / 2, bridge.deckLength / 2, bridge.length / 2]
    .map((z) => [0, bridgeDeckHeight(bridge, z), z])
}

function unitNormal(a: Point3, b: Point3): readonly [number, number] {
  const x = b[0] - a[0]
  const z = b[2] - a[2]
  const length = Math.hypot(x, z)
  return [-z / length, x / length]
}

export function ribbonVertices(points: readonly Point3[], width: number, lift: number): number[] {
  const vertices: number[] = []
  for (let index = 0; index < points.length; index++) {
    const point = points[index]!
    const previous = index > 0 ? unitNormal(points[index - 1]!, point) : unitNormal(point, points[index + 1]!)
    const next = index < points.length - 1 ? unitNormal(point, points[index + 1]!) : previous
    const dot = previous[0] * next[0] + previous[1] * next[1]
    const offset = (width / 2) / Math.max(0.7, 1 + dot)
    const x = (previous[0] + next[0]) * offset
    const z = (previous[1] + next[1]) * offset
    vertices.push(point[0] - x, point[1] + lift, point[2] - z, point[0] + x, point[1] + lift, point[2] + z)
  }
  return vertices
}

export function ribbonIndices(count: number) {
  const indices: number[] = []
  for (let index = 0; index < count - 1; index++) {
    const start = index * 2
    indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
  return indices
}
