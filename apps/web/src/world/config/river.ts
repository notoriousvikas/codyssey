// Both the terrain cut and the bridge anchors use these plan dimensions.
export const river = {
  centerZ: -18,
  waterY: -0.72,
  floorY: -2.05,
  halfWidth: 3.4,
  bankRun: 2.1,
}

export function riverCenterAt(x: number) {
  return river.centerZ + 1.15 * Math.sin(x / 12) + 0.48 * Math.sin(x / 5)
}

export function riverHalfWidthAt(x: number) {
  return river.halfWidth + 0.3 * Math.cos(x / 9)
}
