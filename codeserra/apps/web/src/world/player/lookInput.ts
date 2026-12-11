import { playerConfig } from './gameplayPhysics'

export interface LookSettings { mouse: number; touch: number; fov: number; invert: boolean; third: boolean; bob: boolean }
export const defaultLook: LookSettings = { mouse: 1, touch: 1, fov: 70, invert: false, third: false, bob: false }
const key = 'codyssey.look.v1'

export function readLook(): LookSettings {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<LookSettings>
    const slider = (value: unknown, fallback: number, min: number, max: number) =>
      typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
    return { mouse: slider(data.mouse, 1, 0.25, 3), touch: slider(data.touch, 1, 0.25, 3),
      fov: slider(data.fov, 70, 55, 90), invert: data.invert === true, third: data.third === true, bob: data.bob === true }
  } catch { return { ...defaultLook } }
}

export function saveLook(settings: LookSettings) {
  try { localStorage.setItem(key, JSON.stringify(settings)) } catch { /* Browser storage is optional. */ }
}

export function turn(yaw: number, pitch: number, dx: number, dy: number, sensitivity: number, invert: boolean) {
  const angle = yaw - dx * sensitivity
  const vertical = pitch + dy * sensitivity * (invert ? 1 : -1)
  return { yaw: Math.atan2(Math.sin(angle), Math.cos(angle)),
    pitch: Math.max(-playerConfig.pitchLimit, Math.min(playerConfig.pitchLimit, vertical)) }
}

export function unlockView() {
  if (document.pointerLockElement) document.exitPointerLock?.()
}

export function requestViewLock(canvas: HTMLCanvasElement) {
  try { void Promise.resolve(canvas.requestPointerLock?.()).catch(() => undefined) }
  catch { /* Drag look remains available. */ }
}
