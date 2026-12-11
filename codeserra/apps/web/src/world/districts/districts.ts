import type { District, DistrictId, Point3 } from '../config/types'

type DistrictPlacement = Omit<District, 'entrance' | 'interaction' | 'courtyard'>
  & { threshold: number; approach: number }

function defineDistrict({ threshold, approach, ...district }: DistrictPlacement): District {
  const [x, y, z] = district.position
  const depth = district.dimensions[2]
  const facingX = Math.sin(district.rotationY)
  const facingZ = Math.cos(district.rotationY)
  const forward = (distance: number, height: number): Point3 => [
    x + facingX * distance, y + height, z + facingZ * distance,
  ]
  return {
    ...district,
    entrance: forward(depth / 2, threshold),
    interaction: { center: forward(depth / 2 + approach, 0), radius: 2 },
    courtyard: { position: forward(depth / 2 + approach - 1, 0), width: 12, depth: 9 },
  }
}

export const districts: readonly District[] = [
  defineDistrict({
    id: 'learn', name: 'Knowledge Temple', position: [-33, 0, -38],
    rotationY: 0.10, dimensions: [16, 15, 14], threshold: 0.44, approach: 5.6,
    assetId: 'knowledge_temple', route: '/learn', accent: '#d9ac59',
  }),
  defineDistrict({
    id: 'practice', name: 'Innovation Workshop', position: [34, 0, -36],
    rotationY: -0.19, dimensions: [18, 9, 13], threshold: 0.20, approach: 3.6,
    assetId: 'innovation_workshop', route: '/practice', accent: '#67d9d4',
  }),
  defineDistrict({
    id: 'teach', name: 'Mentor Dojo', position: [-33, 0, 23],
    rotationY: 1.14, dimensions: [17, 8, 13], threshold: 0.24, approach: 3.8,
    assetId: 'mentor_dojo', route: '/teach', accent: '#bba1de',
  }),
  defineDistrict({
    id: 'compete', name: 'Battle Arena', position: [34, 0, 29],
    rotationY: -1.88, dimensions: [20, 7, 20], threshold: 0.12, approach: 3.2,
    assetId: 'battle_arena', route: '/compete', accent: '#f2ae62',
  }),
]

export function getDistrict(id: DistrictId): District {
  const district = districts.find((entry) => entry.id === id)
  if (!district) throw new Error(`District configuration missing for ${id}`)
  return district
}
