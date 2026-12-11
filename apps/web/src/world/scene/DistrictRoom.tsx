import type { DistrictId } from '../config/types'
import { graphicsPresets, type GraphicsSettings } from '../config/graphics'
import { ClassroomRoom } from './classroom/ClassroomRoom'

export default function DistrictRoom({ id, settings = graphicsPresets.balanced }: {
  id: DistrictId; settings?: GraphicsSettings
}) {
  return <ClassroomRoom id={id} settings={settings} />
}
