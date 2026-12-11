import { expect, it } from 'vitest'
import { campus, pathPoints } from '../../src/world/config/campus'
import { walkableHeight, walkStep } from '../../src/world/player/traversal'

it('has clear route centerlines, crossing decks and all four arrival points', () => {
  for (const route of campus.connections) {
    const points = pathPoints(route)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!
      const b = points[i]!
      for (let n = 0; n <= 40; n++) {
        const x = a[0] + (b[0] - a[0]) * n / 40
        const z = a[2] + (b[2] - a[2]) * n / 40
        if (Math.hypot(x, z) <= campus.plaza.coreRadius + 0.4) continue
        expect(walkableHeight(x, z), `${route.from} → ${route.to} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeDefined()
      }
    }
  }
})

it('blocks the Core, river, landmark walls and perimeter while allowing a deck crossing', () => {
  expect(walkableHeight(0, 0)).toBeUndefined()
  expect(walkableHeight(0, -18)).toBeUndefined()
  expect(walkableHeight(59.9, 0)).toBeUndefined()
  for (const district of campus.districts) expect(walkableHeight(district.position[0], district.position[2])).toBeUndefined()
  for (const { center: [x, , z] } of Object.values(campus.bridges)) expect(walkableHeight(x, z)).toBeGreaterThan(0.36)
  expect(walkStep([0, 0, 52], 0, -0.1)[2]).toBeCloseTo(51.9)
})
