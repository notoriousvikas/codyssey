import { describe, expect, it } from 'vitest'
import { assetManifest } from '../../src/world/assets/manifest'
import { getModelPath } from '../../src/world/assets/modelSource'
import type { ModelSources } from '../../src/world/assets/types'
import { campus } from '../../src/world/config/campus'
import type { CampusNodeId } from '../../src/world/config/types'
import { getGraphicsPreset, graphicsPresets, isMotionReduced } from '../../src/world/config/graphics'
import { getCameraTarget } from '../../src/world/interactions/cameraTargets'

describe('campus configuration', () => {
  it('connects the spawn and all four district approaches', () => {
    const reached = new Set<CampusNodeId>(['spawn'])
    const frontier: CampusNodeId[] = ['spawn']

    for (const node of frontier) {
      for (const { from, to } of campus.connections) {
        const neighbor = from === node ? to : to === node ? from : undefined
        if (neighbor && !reached.has(neighbor)) {
          reached.add(neighbor)
          frontier.push(neighbor)
        }
      }
    }

    expect(campus.districts).toHaveLength(4)
    for (const district of campus.districts) {
      expect(reached.has(district.id)).toBe(true)
      expect(campus.pathNodes[district.id]).toEqual(district.interaction.center)
    }
  })

  it('keeps path nodes in bounds and resolves configured camera targets', () => {
    for (const [x, y, z] of Object.values(campus.pathNodes)) {
      expect(Math.abs(x)).toBeLessThanOrEqual(campus.dimensions.width / 2)
      expect(y).toBe(campus.groundY)
      expect(Math.abs(z)).toBeLessThanOrEqual(campus.dimensions.depth / 2)
    }
    expect(getCameraTarget('overview')).toEqual(campus.pathNodes.plaza)
    expect(getCameraTarget('spawn')).toEqual(campus.spawn.position)
    for (const district of campus.districts) {
      expect(getCameraTarget(district.id)).toEqual(district.position)
      expect(assetManifest[district.assetId].category).toBe('buildings')
    }
  })
})

describe('asset and graphics configuration', () => {
  it('uses approved model variants when supplied and defaults to the standard path', () => {
    const sources: ModelSources = {
      standard: 'assets/buildings/fixture.glb',
      low: 'assets/buildings/fixture-low.glb',
    }
    expect(getModelPath(sources, 'low')).toBe(sources.low)
    expect(getModelPath(sources, 'standard')).toBe(sources.standard)
    expect(getModelPath(sources, 'high')).toBe(sources.standard)
  })

  it('validates the configured graphics preset and respects system motion preferences', () => {
    expect(getGraphicsPreset(undefined)).toBe('balanced')
    expect(getGraphicsPreset('ultra')).toBe('balanced')
    expect(getGraphicsPreset('high')).toBe('high')
    expect(isMotionReduced(graphicsPresets.high, true)).toBe(true)
    expect(isMotionReduced(graphicsPresets.balanced, false)).toBe(false)
    expect(isMotionReduced(graphicsPresets.low, false)).toBe(true)
  })
})
