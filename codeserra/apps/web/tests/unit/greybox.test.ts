import { OrthographicCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { inspectionProjection } from '../../src/world/camera/inspectionViews'
import { campus, pathPoints } from '../../src/world/config/campus'
import { riverCenterAt } from '../../src/world/config/river'
import type { Point3 } from '../../src/world/config/types'
import { bridgeDeckHeight, bridgeProfile, ribbonVertices } from '../../src/world/terrain/routeProfile'
import { terrainHeightAt } from '../../src/world/terrain/terrainProfile'

describe('greybox route geometry', () => {
  it('keeps primary and secondary path ribbons clear of the channel and terrain rises', () => {
    for (const connection of campus.connections.filter(({ bridge }) => !bridge)) {
      const points = pathPoints(connection)
      const vertices = ribbonVertices(points, connection.width, 0.055)
      for (let start = 0; start + 11 < vertices.length; start += 6) {
        for (const edge of [0, 3]) {
          const x = vertices[start + edge]!
          const z = vertices[start + edge + 2]!
          const dx = vertices[start + edge + 6]! - x
          const dz = vertices[start + edge + 8]! - z
          for (let step = 0; step <= 20; step++) {
            const height = terrainHeightAt(x + dx * step / 20, z + dz * step / 20)
            const route = `${connection.from} → ${connection.to}`
            expect(height, route).toBeGreaterThan(-0.065)
            expect(height, route).toBeLessThan(0.055)
          }
        }
      }
    }
    expect(campus.plaza.radius - campus.plaza.coreRadius).toBeGreaterThan(5)
  })

  it('aligns ramps to the route graph and keeps both bridge decks above the river', () => {
    for (const bridge of Object.values(campus.bridges)) {
      const path = campus.connections.find(({ bridge: id }) => id === bridge.id)
      expect(path).toBeDefined()
      const [south, north] = pathPoints(path!)
      const [x, y, z] = bridge.center
      const profile = bridgeProfile(bridge)
      expect(south).toEqual([x, y, z + bridge.length / 2])
      expect(north).toEqual([x, y, z - bridge.length / 2])
      expect(z).toBeCloseTo(riverCenterAt(x))
      expect(bridgeDeckHeight(bridge, bridge.length / 2)).toBeCloseTo(0)
      expect(profile[1]?.[1]).toBeCloseTo(bridge.rise)
      expect(bridge.rise / ((bridge.length - bridge.deckLength) / 2)).toBeLessThan(0.08)
      expect(bridge.rise - campus.river.waterY).toBeGreaterThan(1)
      expect(bridge.width - 2 * 0.34).toBeGreaterThan(3.5)
      const southApproach = campus.connections.find(({ to }) => to === path!.from)!
      const northApproach = campus.connections.find(({ from }) => from === path!.to)!
      expect(pathPoints(southApproach).at(-2)?.[0]).toBe(x)
      expect(pathPoints(northApproach)[1]?.[0]).toBe(x)
      for (const [endX, , endZ] of [south!, north!]) {
        expect(terrainHeightAt(endX, endZ)).toBeCloseTo(0, 2)
      }
    }
  })

  it('keeps arrival ramps under 8% and inside their facing approach', () => {
    for (const district of campus.districts) {
      const [x, y, z] = district.entrance
      const [a, ground, b] = district.interaction.center
      const run = Math.hypot(a - x, b - z)
      expect((y - ground) / run).toBeLessThan(0.08)
      expect((a - x) / run).toBeCloseTo(Math.sin(district.rotationY))
      expect((b - z) / run).toBeCloseTo(Math.cos(district.rotationY))
      expect(terrainHeightAt(a, b)).toBeCloseTo(ground, 2)
    }
  })

  it('frames the Torii, Core and temple from the initial desktop and portrait cameras', () => {
    const temple = campus.districts.find(({ id }) => id === 'learn')!
    const highlights: Point3[] = [
      campus.spawn.position,
      [campus.gate.position[0], campus.gate.height, campus.gate.position[2]],
      [campus.plaza.position[0], 5, campus.plaza.position[2]],
      [temple.position[0], 13, temple.position[2]],
    ]
    for (const aspect of [1374 / 650, 365 / 580]) {
      const view = inspectionProjection('spawn', aspect)
      const halfHeight = view.verticalSpan / 2
      const halfWidth = halfHeight * aspect
      const camera = new OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 0.1, 500)
      camera.position.set(...view.position)
      camera.lookAt(...view.focus)
      camera.updateMatrixWorld()
      for (const point of highlights) {
        const clip = new Vector3(...point).project(camera)
        expect(Math.abs(clip.x)).toBeLessThan(0.95)
        expect(Math.abs(clip.y)).toBeLessThan(0.95)
      }
    }
  })
})
