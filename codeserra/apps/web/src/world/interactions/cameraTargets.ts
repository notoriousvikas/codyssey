import { campus } from '../config/campus'
import type { BridgeId, DistrictId, Point3 } from '../config/types'
import { getDistrict } from '../districts/districts'
import { getSpawnTransform } from '../player/spawn'

export type CameraTarget = 'overview' | 'spawn' | 'plaza' | BridgeId | DistrictId

export const cameraOptions: readonly { id: CameraTarget; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'spawn', label: 'South spawn' },
  { id: 'plaza', label: 'Knowledge Plaza' },
  ...Object.values(campus.bridges).map(({ id, name }) => ({ id, label: name })),
  ...campus.districts.map(({ id, name }) => ({ id, label: name })),
]

export function getCameraTarget(target: CameraTarget): Point3 {
  switch (target) {
    case 'overview':
    case 'plaza': return campus.plaza.position
    case 'spawn': return getSpawnTransform().position
    case 'west-bridge':
    case 'east-bridge': return campus.bridges[target].center
    default: return getDistrict(target).position
  }
}
