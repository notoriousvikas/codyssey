import { expect, it } from 'vitest'
import { campus } from '../../src/world/config/campus'
import { initialMotion, playerConfig, relativeDirection, stepMotion } from '../../src/world/player/gameplayPhysics'
import { turn } from '../../src/world/player/lookInput'
import { walkableHeight } from '../../src/world/player/traversal'
import { roomHeight, nearbyAction } from '../../src/world/interactions/districtScenes'

const openSky = () => Infinity
const zero = { x: 0, z: 0, sprint: false, crouch: false, jump: false }
const dt = playerConfig.step
type Motion = ReturnType<typeof initialMotion>

function run(body: Motion, input = zero, floor: typeof walkableHeight = () => 0, ceiling = openSky, frames = 120) {
  for (let i = 0; i < frames; i++) stepMotion(body, input, floor, ceiling, dt)
}

it('rotates walking with yaw, normalizes diagonals and clamps pitch without roll', () => {
  const [x, z] = relativeDirection(0, -1, Math.PI / 2)
  expect(x).toBeCloseTo(-1)
  expect(z).toBeCloseTo(0)
  expect(Math.hypot(...relativeDirection(1, -1, 1))).toBeCloseTo(1)
  let view = { yaw: 0, pitch: 0 }
  for (let i = 0; i < 240; i++) view = turn(view.yaw, view.pitch, 40, -100, 0.006, false)
  expect(Math.abs(view.yaw)).toBeLessThanOrEqual(Math.PI)
  expect(view.pitch).toBeCloseTo(playerConfig.pitchLimit)
  expect(turn(0, 0, 0, -1000, 0.005, true).pitch).toBeCloseTo(-playerConfig.pitchLimit)
})

it('jumps once, lands under gravity, and caps travel at the ceiling', () => {
  const body = initialMotion([0, 0, 0])
  stepMotion(body, { ...zero, jump: true }, () => 0, openSky, dt)
  expect(body.grounded).toBe(false)
  let height = 0
  for (let i = 0; i < 140; i++) {
    stepMotion(body, zero, () => 0, () => 2.15, dt)
    height = Math.max(height, body.y)
  }
  expect(height).toBeCloseTo(0.35)
  expect(body.grounded).toBe(true)
  expect(body.y).toBe(0)
})

it('crouches under clearance, slides across walls, and recovers invalid falls', () => {
  const body = initialMotion([0, 0, 0])
  const floor = (x: number) => x > 0.5 ? undefined : 0
  run(body, { ...zero, x: 0.7, z: -0.7 }, floor)
  expect(body.x).toBeLessThanOrEqual(0.5)
  expect(body.z).toBeLessThan(-1)
  run(body, { ...zero, crouch: true }, floor)
  run(body, zero, floor, () => 1.35)
  expect(body.crouching).toBe(true)
  body.y = -7
  body.grounded = false
  run(body, zero, floor, () => 1.35, 1)
  expect(body.y).toBe(0)
})

it('climbs ordinary interior steps without jumping and follows both bridge decks', () => {
  const walker = initialMotion([0, 0.08, -6.2])
  run(walker, { ...zero, z: -1 }, roomHeight, openSky, 120)
  expect(walker.y).toBeCloseTo(0.28)
  expect(walker.z).toBeLessThan(-7.7)
  for (const bridge of Object.values(campus.bridges)) {
    const z = bridge.center[2] + bridge.length / 2 + 1
    const body = initialMotion([bridge.center[0], walkableHeight(bridge.center[0], z)!, z])
    run(body, { ...zero, z: -1, sprint: true }, walkableHeight, openSky, 500)
    expect(body.z).toBeLessThan(bridge.center[2] - bridge.length / 2 + 0.1)
    expect(body.grounded).toBe(true)
  }
  expect(walkableHeight(0, campus.river.centerZ)).toBeUndefined()
})

it('offers Sit at desk near an unoccupied desk seat in rooms', () => {
  expect(nearbyAction('learn', [-3.0, 0.08, 0.42])).toEqual({
    id: 'sit',
    seat: [-4.15, 0.08, 0.42],
    label: 'Sit at desk',
  })
  // Central spawn aisle is not near a desk
  expect(nearbyAction('learn', [0, 0.08, 8.2])).toBeUndefined()
  // Occupied student seat [-6.25, 0.08, -2.58] is skipped in favor of adjacent open seat
  expect(nearbyAction('learn', [-6.25, 0.08, -1.7])).toEqual({
    id: 'sit',
    seat: [-5.2, 0.08, -2.58],
    label: 'Sit at desk',
  })
})
