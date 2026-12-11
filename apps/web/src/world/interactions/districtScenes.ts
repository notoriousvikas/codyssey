import { campus } from '../config/campus'
import type { DistrictId, Point3 } from '../config/types'

export type SceneId = 'campus' | DistrictId
export type StationId = 'guide' | 'mentor' | 'teacher' | 'lab' | 'student' | 'host'

const rooms = {
  learn: { name: 'Classroom', npc: 'Sensei', station: 'teacher', role: 'Teacher', accent: '#dfb761' },
  practice: { name: 'Labs', npc: 'Kaito', station: 'lab', role: 'Lab assistant', accent: '#59c7ca' },
  teach: { name: 'Reverse Classroom', npc: 'Sora', station: 'student', role: 'Student', accent: '#b398d8' },
  compete: { name: 'Coding & Debugging Arena', npc: 'Ren', station: 'host', role: 'Arena host', accent: '#eba65c' },
} as const

export const roomSpawn: Point3 = [0, 0.08, 8.2]
export const roomExit: Point3 = [0, 0.08, 10.6]
export const roomStation: Point3 = [0, 0.08, -4.7]
export const roomNpc: Point3 = [1.6, 0.08, -6]
export { rooms }

export type Action =
  | { id: 'entry'; district: DistrictId; label: string }
  | { id: 'exit'; label: string }
  | { id: 'talk'; station: StationId; label: string }
  | { id: 'sit'; seat: Point3; label: string }

const DESK_ROWS = [-3, 0, 3, 6] as const
const DESK_SIDES = [-5.2, 5.2] as const
const CHAIR_OFFSETS = [-1.05, 0, 1.05] as const
const OCCUPIED_LEARN_SEATS = new Set(['-6.25,-2.58', '5.2,0.42', '-4.15,3.42'])
const OCCUPIED_TEACH_SEATS = new Set(['4.15,-2.58', '-6.25,-2.58', '-4.15,0.42', '6.25,3.42'])

const roomSeats: readonly Point3[] = DESK_SIDES.flatMap((side) =>
  DESK_ROWS.flatMap((row) =>
    CHAIR_OFFSETS.map((offset): Point3 => [Number((side + offset).toFixed(2)), 0.08, Number((row + 0.42).toFixed(2))]),
  ),
)

export function actionPoint(action: Action): Point3 {
  if (action.id === 'entry') {
    const district = campus.districts.find(({ id }) => id === action.district)!
    const [x, y, z] = district.entrance
    return [x + Math.sin(district.rotationY) * 0.55, y + 1.35, z + Math.cos(district.rotationY) * 0.55]
  }
  if (action.id === 'sit') {
    return [action.seat[0], action.seat[1] + 0.72, action.seat[2]]
  }
  const [x, y, z] = action.id === 'exit' ? roomExit : action.station === 'guide' ? campus.spawn.guide : action.station === 'mentor' ? campus.spawn.mentor : roomNpc
  return [x, y + 1.42, z]
}

export function nearbyAction(scene: SceneId, [x, , z]: Point3): Action | undefined {
  const distance = ([px, , pz]: Point3) => Math.hypot(x - px, z - pz)
  if (scene === 'campus') {
    const entries = campus.districts
      .filter(({ interaction }) => distance(interaction.center) <= interaction.radius)
      .sort((a, b) => distance(a.interaction.center) - distance(b.interaction.center))
    const district = entries[0]
    if (district) return { id: 'entry', district: district.id, label: `Enter ${district.name}` }
    if (distance(campus.spawn.mentor) <= 2.9) return { id: 'talk', station: 'mentor', label: 'Talk to Mentor' }
    if (distance(campus.spawn.guide) <= 2.7) return { id: 'talk', station: 'guide', label: 'Talk to Hikari' }
  } else {
    if (distance(roomExit) <= 2) return { id: 'exit', label: 'Return to campus' }
    if (Math.min(distance(roomStation), distance(roomNpc)) <= 2.7) {
      return { id: 'talk', station: rooms[scene].station, label: `Talk to ${rooms[scene].npc}` }
    }
    let bestSeat: Point3 | undefined
    let bestDist = 2.2
    for (const seat of roomSeats) {
      if (scene === 'learn' && OCCUPIED_LEARN_SEATS.has(`${seat[0]},${seat[2]}`)) continue
      if (scene === 'teach' && OCCUPIED_TEACH_SEATS.has(`${seat[0]},${seat[2]}`)) continue
      const d = distance(seat)
      if (d <= bestDist) {
        bestDist = d
        bestSeat = seat
      }
    }
    if (bestSeat) return { id: 'sit', seat: bestSeat, label: 'Sit at desk' }
  }
}

export function roomHeight(x: number, z: number): number | undefined {
  if (Math.abs(x) > 8.4 || Math.abs(z) > 10.95) return
  if (Math.abs(x) > 3.15 && Math.abs(x) < 7.6 && [-3, 0, 3, 6].some((row) => Math.abs(z - row) < 0.87)) return
  if (z < -10.15 || Math.hypot(x - roomNpc[0], z - roomNpc[2]) < 0.68) return
  // Corner planters and rear bookshelves
  if (Math.abs(x) > 7.65 && Math.abs(z) > 9.45) return
  if (Math.abs(x) > 5.2 && z > 10.2) return
  // Stage instructor desk & podium
  if (x > -4.05 && x < -1.75 && z > -9.75 && z < -8.1) return
  if (x > 2.3 && x < 3.5 && z > -8.9 && z < -7.85) return
  if (Math.abs(x) < 5.4 && z < -7.35) {
    if (z <= -7.7) return 0.28
    if (Math.abs(x) < 1.8) return 0.18
  }
  return 0.08
}

export function roomCeiling(x: number, z: number) {
  return Math.abs(x) < 8.5 && z < -9.9 ? 2.25 : 3.85
}

export const objectives = [
  { id: 'guide', label: 'Meet Hikari', target: 'campus' },
  { id: 'plaza', label: 'Visit Knowledge Plaza', target: 'campus' },
  { id: 'learn', label: 'Enter Classroom', target: 'learn' },
  { id: 'teacher', label: 'Talk to Sensei', target: 'learn' },
  { id: 'practice', label: 'Visit Labs', target: 'practice' },
  { id: 'student', label: 'Enter Reverse Classroom', target: 'teach' },
  { id: 'compete', label: 'Visit Coding & Debugging Arena', target: 'compete' },
] as const
export type ObjectiveId = typeof objectives[number]['id']
