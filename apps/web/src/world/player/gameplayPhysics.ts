import type { Point3 } from '../config/types'

export const playerConfig = {
  radius: 0.34, standingHeight: 1.8, eye: 1.65, crouchEye: 1.05, crouchHeight: 1.2,
  walk: 2.35, sprint: 5.35, crouch: 1.12, acceleration: 16, braking: 21,
  gravity: 9.81, jumpHeight: 0.49, stepHeight: 0.29, snap: 0.18,
  step: 1 / 120, maxFrame: 0.067, pitchLimit: Math.PI * 0.483,
} as const

export type FloorQuery = (x: number, z: number) => number | undefined
export type CeilingQuery = (x: number, z: number) => number

export interface Motion {
  x: number; y: number; z: number; vx: number; vy: number; vz: number
  grounded: boolean; crouching: boolean; state: 'idle' | 'walk' | 'sprint' | 'crouch' | 'jump' | 'fall' | 'land'
  safe: Point3
}

export function initialMotion(start: Point3): Motion {
  return { x: start[0], y: start[1], z: start[2], vx: 0, vy: 0, vz: 0,
    grounded: true, crouching: false, state: 'idle', safe: start }
}

export function relativeDirection(x: number, z: number, yaw: number): readonly [number, number] {
  const length = Math.max(1, Math.hypot(x, z))
  const c = Math.cos(yaw), s = Math.sin(yaw)
  return [(x * c + z * s) / length, (z * c - x * s) / length]
}

interface Input { x: number; z: number; sprint: boolean; crouch: boolean; jump: boolean }

export function stepMotion(body: Motion, input: Input, floor: FloorQuery, ceiling: CeilingQuery, dt: number) {
  const cfg = playerConfig
  const previousGrounded = body.grounded
  body.crouching = input.crouch || (body.crouching && ceiling(body.x, body.z) < body.y + cfg.standingHeight)
  const height = body.crouching ? cfg.crouchHeight : cfg.standingHeight
  const speed = body.crouching ? cfg.crouch : input.sprint ? cfg.sprint : cfg.walk
  const desiredX = input.x * speed, desiredZ = input.z * speed
  const diffX = desiredX - body.vx, diffZ = desiredZ - body.vz
  const rate = body.grounded ? input.x || input.z ? cfg.acceleration : cfg.braking : 5
  const blend = Math.min(1, rate * dt / Math.max(0.001, Math.hypot(diffX, diffZ)))
  body.vx += diffX * blend
  body.vz += diffZ * blend

  if (input.jump && body.grounded && !body.crouching) {
    body.vy = Math.sqrt(2 * cfg.gravity * cfg.jumpHeight)
    body.grounded = false
  }

  // Footprint clearance is built into the scene query. Axes resolve independently for wall sliding.
  const baseline = floor(body.x, body.z) ?? body.y
  function canMove(x: number, z: number, distance: number) {
    const target = floor(x, z)
    if (target === undefined || Math.max(body.y, target) + height > ceiling(x, z)) return false
    if (!body.grounded) return target <= body.y + 0.025
    const rise = target - baseline
    if (rise <= distance * 0.96 + 0.006) return true
    // A real step has a nearly level tread just beyond the riser. Reject continuous steep slopes.
    if (rise > cfg.stepHeight || rise < 0.035 || distance < 0.0001) return false
    const tread = floor(x + (x - body.x) * 0.19 / distance, z + (z - body.z) * 0.19 / distance)
    return tread !== undefined && Math.abs(tread - target) < 0.036
  }
  const dx = body.vx * dt, dz = body.vz * dt
  if (canMove(body.x + dx, body.z, Math.abs(dx))) body.x += dx
  else body.vx = 0
  if (canMove(body.x, body.z + dz, Math.abs(dz))) body.z += dz
  else body.vz = 0

  const ground = floor(body.x, body.z)
  const maxFeet = ceiling(body.x, body.z) - height
  if (ground !== undefined && body.grounded && body.y - ground <= cfg.snap) {
    body.y = ground
    body.vy = 0
  } else {
    body.grounded = false
    body.vy -= cfg.gravity * dt
    body.y += body.vy * dt
    if (body.y > maxFeet) {
      body.y = maxFeet
      body.vy = Math.min(0, body.vy)
    }
    if (ground !== undefined && body.vy <= 0 && body.y <= ground) {
      body.y = ground
      body.grounded = true
      body.vy = 0
    }
  }
  if (body.y < -6) Object.assign(body, initialMotion(body.safe))
  if (body.grounded) body.safe = [body.x, body.y, body.z]
  body.state = !body.grounded ? (body.vy > 0 ? 'jump' : 'fall')
    : !previousGrounded ? 'land' : body.crouching ? 'crouch'
      : Math.hypot(body.vx, body.vz) < 0.1 ? 'idle' : input.sprint ? 'sprint' : 'walk'
}
