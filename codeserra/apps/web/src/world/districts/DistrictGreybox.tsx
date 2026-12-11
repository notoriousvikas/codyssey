import { AssetModel } from '../assets/AssetModel'
import type { TextureQuality } from '../config/graphics'
import type { District, DistrictId } from '../config/types'
import { Block, Disc, blockout } from '../greybox/forms'
import { PersonMarker, Signpost, WayfindingLabel } from '../greybox/Markers'
import { Roof } from '../greybox/Roof'
import { RouteSurface } from '../terrain/CampusRoutes'

const labels: Record<DistrictId, string> = {
  learn: 'Temple', practice: 'Workshop', teach: 'Dojo', compete: 'Arena',
}

function Facade({ width, floor, depth, height, accent }: {
  width: number; floor: number; depth: number; height: number; accent: string
}) {
  const front = depth / 2
  return (
    <>
      <Block size={[width, height, depth]} at={[0, floor + height / 2, 0]} color={blockout.wall} />
      <Block size={[2.4, 2.76, 0.2]} at={[0, floor + 1.38, front + 0.1]} color={blockout.darkTimber} />
      <Block size={[2.85, 0.35, 0.23]} at={[0, floor + 2.93, front + 0.12]} color={accent} />
      {[-0.48, -0.27, 0.27, 0.48].map((part) => (
        <Block key={part} size={[0.22, height, 0.23]} at={[part * width, floor + height / 2, front + 0.08]}
          color={blockout.timber} />
      ))}
    </>
  )
}

function Temple({ district }: { district: District }) {
  const [width, , depth] = district.dimensions
  const platform = district.entrance[1] - district.position[1]
  return (
    <>
      <Block size={[width, platform, depth]} at={[0, platform / 2, 0]} color={blockout.stoneEdge} />
      <Facade width={width * 0.78} depth={depth - 1} height={4.1} floor={platform} accent={district.accent} />
      <Block at={[0, platform * 0.75, depth / 2 - 0.25]} size={[4, platform / 2, 0.5]} color={blockout.stone} />
      {[{ y: 4.4, scale: 1 }, { y: 7.65, scale: 0.75 }, { y: 10.35, scale: 0.53 }].map(({ y, scale }, index) => (
        <group key={y}>
          <Roof y={y} width={width * scale} depth={depth * scale} height={index === 2 ? 2.35 : 2.05} />
          {index < 2 && <Block size={[width * scale * 0.48, 2.1, depth * scale * 0.48]}
            at={[0, y + 2.05, 0]} color={blockout.vermilion} />}
        </group>
      ))}
      <Block size={[0.22, 1.3, 0.22]} at={[0, 13.05, 0]} color={district.accent} />
      <mesh position={[0, 4.0, 6.7]} rotation-z={Math.PI / 4} castShadow>
        <boxGeometry args={[0.69, 0.69, 0.21]} />
        <meshStandardMaterial color={district.accent} />
      </mesh>
    </>
  )
}

function Workshop({ district }: { district: District }) {
  const [width, , depth] = district.dimensions
  return (
    <>
      <Block size={[width, 0.20, depth]} at={[0, 0.1, 0]} color={blockout.stoneEdge} />
      <Facade width={width * 0.87} depth={depth - 1} height={4.5} floor={0.2} accent={district.accent} />
      <Roof y={4.72} width={width} depth={depth} height={2.6} />
      <Roof y={3.25} z={depth / 2 + 0.45} width={5.4} depth={3.1} height={0.65} color="#3e6568" />
      <Block size={[3.05, 0.18, 0.78]} at={[0, 0.11, depth / 2 - 0.39]} color={blockout.stone} />
      <Block size={[0.7, 1.35, 0.53]} at={[3.65, 0.87, depth / 2 + 0.8]} color="#396260" />
      <Block size={[0.95, 0.21, 0.6]} at={[3.65, 1.56, depth / 2 + 0.8]} color={district.accent} />
    </>
  )
}

function Dojo({ district }: { district: District }) {
  const [width, , depth] = district.dimensions
  return (
    <>
      <Block size={[width, 0.24, depth]} at={[0, 0.12, 0]} color={blockout.timber} />
      <Facade width={width * 0.80} depth={depth - 2.2} height={3.45} floor={0.24} accent={district.accent} />
      <Roof y={3.94} width={width} depth={depth} height={2.45} color="#3e4852" />
      {[-6, -3.2, 3.2, 6].map((x) => (
        <Block key={x} size={[0.3, 3.25, 0.3]} at={[x, 1.86, depth / 2 - 0.58]} color={blockout.darkTimber} />
      ))}
      <PersonMarker at={[-4.1, 0, depth / 2 + 1.7]} accent={district.accent} />
    </>
  )
}

function Arena({ district }: { district: District }) {
  const radius = district.dimensions[0] / 2
  return (
    <>
      <Disc at={[0, 0.06, 0]} radius={radius} thickness={0.12} sides={8} color={blockout.stone} />
      <Disc at={[0, 0.125, 0]} radius={radius * 0.65} thickness={0.05} sides={8} color="#b88d62" />
      <Disc at={[0, 0.155, 0]} radius={2.1} thickness={0.04} sides={8} color={district.accent} />
      {Array.from({ length: 7 }, (_, index) => {
        const angle = (index + 1) * Math.PI / 4
        return (
          <group key={angle} rotation-y={angle}>
            <Block size={[6.25, 0.43, 1.2]} at={[0, 0.33, radius - 2.45]} color="#927759" />
            <Block size={[6.9, 0.85, 0.95]} at={[0, 0.54, radius - 1.22]} color={blockout.timber} />
          </group>
        )
      })}
      {[-2.65, 2.65].map((x) => (
        <group key={x}>
          <Block size={[0.22, 3.8, 0.22]} at={[x, 1.94, radius - 1.25]} color={blockout.darkTimber} />
          <Block size={[1, 1.65, 0.15]} at={[x, 2.83, radius - 1.12]} color={district.accent} />
        </group>
      ))}
      <Block size={[4.2, 1.33, 0.26]} at={[0, 2.3, -radius + 1.1]} color={blockout.roofEdge} />
    </>
  )
}

const silhouettes = { learn: Temple, practice: Workshop, teach: Dojo, compete: Arena } as const

export function DistrictGreybox({ district, textureQuality }: { district: District; textureQuality: TextureQuality }) {
  const Silhouette = silhouettes[district.id]
  const threshold = district.entrance[1] - district.position[1]
  const depth = district.dimensions[2]
  const approach = Math.hypot(
    district.interaction.center[0] - district.entrance[0], district.interaction.center[2] - district.entrance[2],
  )
  const court = district.courtyard
  return (
    <>
      <Block size={[court.width, 0.09, court.depth]} at={[court.position[0], 0, court.position[2]]}
        rotation={[0, district.rotationY, 0]} color={blockout.stone} castShadow={false} />
      <group position={[...district.position]} rotation-y={district.rotationY} name={district.name}>
        <AssetModel assetId={district.assetId} textureQuality={textureQuality}
          loading={<Silhouette district={district} />} missing={<Silhouette district={district} />} />
        <RouteSurface points={[[0, threshold, depth / 2 - 0.06], [0, 0, depth / 2 + approach + 0.1]]}
          width={3.25} lift={0.083} color={blockout.stone} />
        <mesh position={[0, 0.116, depth / 2 + approach + 0.5]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.92, 1.02, 24]} />
          <meshBasicMaterial color={district.accent} />
        </mesh>
        <Signpost at={[2.9, 0, depth / 2 + approach - 0.4]} accent={district.accent} />
      </group>
      <WayfindingLabel at={[district.position[0], district.dimensions[1] + (district.id === 'compete' ? 0 : 0.8), district.position[2]]}
        name={labels[district.id]} accent={district.accent} />
    </>
  )
}
