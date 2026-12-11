import { campus } from '../config/campus'
import type { Point3 } from '../config/types'
import { getDistrict } from '../districts/districts'
import type { CameraTarget } from '../interactions/cameraTargets'
import { getCameraTarget } from '../interactions/cameraTargets'

export interface InspectionView {
  focus: Point3
  yaw: number
  pitch: number
  width: number
  height: number
}

export function inspectionView(target: CameraTarget): InspectionView {
  const focus = getCameraTarget(target)
  switch (target) {
    case 'overview': {
      const yaw = 0.25
      const pitch = 0.83
      const { width, depth } = campus.dimensions
      return {
        focus: [focus[0], 3.5, focus[2]], yaw, pitch,
        width: (width * Math.cos(yaw) + depth * Math.sin(yaw)) * 1.06,
        height: (width * Math.sin(yaw) + depth * Math.cos(yaw)) * Math.sin(pitch) + 13,
      }
    }
    case 'spawn':
      return { focus: [focus[0], 3.1, 8], yaw: 0.18, pitch: 0.61, width: 77, height: 84 }
    case 'plaza':
      return { focus: [focus[0], 2.6, focus[2]], yaw: 0.28, pitch: 0.72, width: 40, height: 36 }
    case 'west-bridge':
    case 'east-bridge':
      return { focus: [focus[0], 1.4, focus[2] - 2], yaw: target === 'west-bridge' ? 0.43 : -0.39,
        pitch: 0.69, width: 31, height: 28 }
    default: {
      const district = getDistrict(target)
      const [x, y, z] = district.entrance
      return {
        focus: [(x + focus[0]) / 2, y + district.dimensions[1] * 0.35, (z + focus[2]) / 2],
        yaw: district.rotationY + 0.21, pitch: 0.57,
        width: district.dimensions[0] + 10, height: district.dimensions[1] + 15,
      }
    }
  }
}

export function inspectionProjection(target: CameraTarget, aspect: number) {
  const view = inspectionView(target)
  const [x, y, z] = view.focus
  const distance = 180
  const horizontalDistance = distance * Math.cos(view.pitch)
  const position: Point3 = [
    x + horizontalDistance * Math.sin(view.yaw),
    y + distance * Math.sin(view.pitch),
    z + horizontalDistance * Math.cos(view.yaw),
  ]
  return { focus: view.focus, position, verticalSpan: Math.max(view.height, view.width / Math.max(0.01, aspect)) }
}
