import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { Euler, Ray, Vector3 } from 'three'
import type { Group } from 'three'
import { campus } from '../config/campus'
import type { Point3 } from '../config/types'
import { actionPoint, nearbyAction, roomCeiling, type SceneId } from '../interactions/districtScenes'
import { Avatar } from './Avatar'
import { initialMotion, playerConfig, relativeDirection, stepMotion, type FloorQuery } from './gameplayPhysics'
import { turn, type LookSettings } from './lookInput'
import { walkableHeight } from './traversal'
import { useFreeLook } from './useFreeLook'
import { bindWalkInput, readMovement, walkDirection } from './walkInput'

export interface GameplayView {
  settings: LookSettings
  onLock: (locked: boolean) => void
  onActivate: () => void
}

function outdoorCeiling() { return Infinity }

export function validWalkStart(point: Point3): Point3 {
  const [x, , z] = point
  const y = walkableHeight(x, z)
  return y === undefined ? campus.spawn.position : [x, y, z]
}

export function WalkingPlayer({ start, reducedMotion, onPosition, paused, heightAt, arrival, scene, view, seated = null }: {
  start: Point3; reducedMotion: boolean; onPosition: (position: Point3, targeted?: boolean) => void
  paused: boolean; heightAt: FloorQuery | undefined; arrival: boolean; scene: SceneId; view: GameplayView
  seated?: Point3 | null
}) {
  const canvas = useThree((state) => state.gl.domElement)
  const player = useRef<Group>(null)
  const body = useRef(initialMotion(start))
  const initialTarget = nearbyAction(scene, start)
  const target = initialTarget ? actionPoint(initialTarget) : null
  const angles = useRef({ yaw: target && Math.hypot(target[0] - start[0], target[2] - start[2]) > 0.2
    ? Math.atan2(start[0] - target[0], start[2] - target[2])
    : initialTarget?.id === 'exit' ? Math.PI : 0, pitch: 0 })
  const entering = useRef(arrival && !reducedMotion)
  const accumulator = useRef(0)
  const pendingJump = useRef(false)
  const elapsed = useRef(1)
  const eyeHeight = useRef<number>(playerConfig.eye)
  const shoulder = useRef(0)
  const moving = useRef(false)
  const aimed = useRef(false)
  const captured = useRef(false)
  const wasSeated = useRef(false)
  const vectors = useMemo(() => ({
    orientation: new Euler(0, 0, 0, 'YXZ'), eye: new Vector3(), offset: new Vector3(),
    focus: new Vector3(), sight: new Vector3(), ray: new Ray(),
  }), [])

  useEffect(() => paused ? undefined : bindWalkInput(), [paused])
  useFreeLook(canvas, paused, (dx, dy, touch) => {
    aimed.current = true
    entering.current = false
    const sensitivity = touch ? view.settings.touch * 0.0048 : view.settings.mouse * 0.0022
    angles.current = turn(angles.current.yaw, angles.current.pitch, dx, dy, sensitivity, view.settings.invert)
  }, (locked) => {
    captured.current = locked
    if (locked) { aimed.current = true; entering.current = false }
    view.onLock(locked)
  }, view.onActivate)

  useFrame(({ camera }, delta) => {
    const state = body.current
    const sample = heightAt ?? walkableHeight
    const ceiling = heightAt && scene !== 'compete' ? roomCeiling : outdoorCeiling
    if (seated && !wasSeated.current) {
      wasSeated.current = true
      angles.current.yaw = 0
      angles.current.pitch = -0.05
    } else if (!seated && wasSeated.current) {
      wasSeated.current = false
    }
    const { yaw, pitch } = angles.current
    const beforeX = state.x, beforeZ = state.z
    if (seated) {
      state.x = seated[0]
      state.y = seated[1]
      state.z = seated[2]
      state.vx = 0
      state.vz = 0
      state.grounded = true
      state.crouching = false
      state.state = 'idle'
    } else if (!paused) {
      const [localX, localZ] = walkDirection()
      const input = readMovement()
      pendingJump.current ||= input.jump
      if (localX || localZ || input.jump || state.z <= campus.gate.position[2] - 2) entering.current = false
      const [x, z] = relativeDirection(localX, entering.current ? -0.94 : localZ, entering.current ? 0 : yaw)
      accumulator.current += Math.min(delta, playerConfig.maxFrame)
      while (accumulator.current >= playerConfig.step) {
        stepMotion(state, { ...input, x, z, jump: pendingJump.current }, sample, ceiling, playerConfig.step)
        pendingJump.current = false
        accumulator.current -= playerConfig.step
      }
    } else {
      entering.current = false
      pendingJump.current = false
      accumulator.current = 0
      state.vx = 0
      state.vz = 0
    }
    const distance = Math.hypot(state.x - beforeX, state.z - beforeZ)
    moving.current = state.grounded && distance > 0.001
    if (player.current) {
      player.current.position.set(state.x, state.y, state.z)
      player.current.rotation.y = yaw + Math.PI
      player.current.scale.y = state.crouching ? 0.72 : 1
      player.current.visible = view.settings.third
    }

    const setEye = seated ? 1.18 : state.crouching ? playerConfig.crouchEye : playerConfig.eye
    eyeHeight.current += (setEye - eyeHeight.current) * (reducedMotion ? 1 : Math.min(1, delta * 14))
    const bob = !reducedMotion && view.settings.bob && moving.current
      ? Math.sin(performance.now() * (state.state === 'sprint' ? 0.015 : 0.011)) * 0.025 : 0
    const { orientation, eye, offset, focus, sight, ray } = vectors
    orientation.set(pitch, yaw, 0, 'YXZ')
    eye.set(state.x, state.y + eyeHeight.current + bob, state.z)
    sight.set(0, 0, -1).applyEuler(orientation)
    camera.position.copy(eye)
    if (view.settings.third) {
      offset.set(0.48, 0.35, 3.7).applyAxisAngle(camera.up, yaw)
      let safeFraction = 0
      for (let i = 1; i <= 18; i++) {
        const fraction = i / 18
        const floor = sample(eye.x + offset.x * fraction, eye.z + offset.z * fraction)
        if (floor === undefined || floor > eye.y + offset.y * fraction - 0.15) break
        safeFraction = fraction
      }
      shoulder.current = safeFraction < shoulder.current || reducedMotion ? safeFraction
        : shoulder.current + (safeFraction - shoulder.current) * Math.min(1, delta * 8)
      camera.position.addScaledVector(offset, shoulder.current)
    }
    focus.copy(eye).addScaledVector(sight, 9)
    camera.lookAt(focus)
    camera.updateMatrixWorld()

    elapsed.current += delta
    if (elapsed.current > 0.08) {
      elapsed.current = 0
      canvas.setAttribute('data-player', [state.x, state.y, state.z].map((value) => value.toFixed(3)).join(','))
      canvas.setAttribute('data-look', [yaw, pitch].map((value) => value.toFixed(3)).join(','))
      canvas.setAttribute('data-motion', state.state)
      const point: Point3 = [state.x, state.y, state.z]
      const candidate = nearbyAction(scene, point)
      let aligned = true
      if (candidate) {
        focus.set(...actionPoint(candidate))
        ray.set(eye, sight)
        aligned = candidate.id === 'exit' || candidate.id === 'sit' || (!aimed.current && !captured.current) ||
          (ray.distanceSqToPoint(focus) <= 0.98 && vectors.offset.copy(focus).sub(eye).dot(sight) >= 0)
        if (aligned && candidate.id !== 'sit') {
          for (let i = 1; i < 8; i++) {
            const fraction = i / 8
            if (sample(eye.x + (focus.x - eye.x) * fraction, eye.z + (focus.z - eye.z) * fraction) === undefined) {
              aligned = i >= 6 && candidate.id !== 'exit'
              break
            }
          }
        }
      }
      onPosition(point, aligned)
    }
  })

  return <>
    <PerspectiveCamera makeDefault fov={view.settings.fov} near={0.065} far={260} />
    <Avatar ref={player} at={start} yaw={campus.spawn.rotationY} color="#358a89" moving={moving} reduced={reducedMotion} />
  </>
}
