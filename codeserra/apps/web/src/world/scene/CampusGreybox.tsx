import { campus } from '../config/campus'
import type { TextureQuality } from '../config/graphics'
import { DistrictGreybox } from '../districts/DistrictGreybox'
import { ArrivalCourt } from '../greybox/ArrivalCourt'
import { KnowledgePlaza } from '../greybox/KnowledgePlaza'
import { CampusLandscape } from '../terrain/CampusLandscape'
import { CampusRoutes } from '../terrain/CampusRoutes'
import { CampusTerrain } from '../terrain/CampusTerrain'

export function CampusGreybox({ textureQuality }: { textureQuality: TextureQuality }) {
  return (
    <group name="Knowledge Campus greybox">
      <CampusTerrain />
      <CampusLandscape />
      <CampusRoutes />
      <ArrivalCourt />
      <KnowledgePlaza textureQuality={textureQuality} />
      {campus.districts.map((district) => (
        <DistrictGreybox key={district.id} district={district} textureQuality={textureQuality} />
      ))}
    </group>
  )
}
