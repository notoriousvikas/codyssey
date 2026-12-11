import { AssetModel } from '../assets/AssetModel'
import { campus } from '../config/campus'
import type { TextureQuality } from '../config/graphics'
import { plazaBenches, plazaSignposts } from '../config/landscape'
import { Block, Disc, blockout } from './forms'
import { Signpost, WayfindingLabel } from './Markers'

function CrystalGreybox() {
  return (
    <mesh position-y={2} scale={[1.3, 2, 1.3]} rotation-y={0.35} castShadow>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#70d8c6" emissive="#17645d" emissiveIntensity={0.38} flatShading roughness={0.45} />
    </mesh>
  )
}

export function KnowledgePlaza({ textureQuality }: { textureQuality: TextureQuality }) {
  const { position, radius, coreRadius, rise } = campus.plaza
  return (
    <group name="Knowledge Plaza" position={[...position]}>
      <Disc at={[0, rise / 2 - 0.035, 0]} radius={radius + 0.55} thickness={rise} color={blockout.stoneEdge} />
      <Disc at={[0, rise / 2, 0]} radius={radius} thickness={rise} color={blockout.stone} />
      <mesh position-y={rise + 0.008} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[radius - 1.15, radius - 0.92, 56]} />
        <meshBasicMaterial color="#9e8c6b" />
      </mesh>
      <group name="Knowledge Core">
        <Disc at={[0, 0.29, 0]} radius={coreRadius} thickness={0.33} sides={12} color="#a38f70" />
        <Disc at={[0, 0.86, 0]} radius={1.94} thickness={0.94} sides={8} color={blockout.darkTimber} />
        <Disc at={[0, 1.34, 0]} radius={2.15} thickness={0.2} sides={8} color="#bfa783" />
        <group position-y={1.75} name="Crystal mount">
          <AssetModel assetId={campus.plaza.coreAssetId} textureQuality={textureQuality}
            loading={<CrystalGreybox />} missing={<CrystalGreybox />} />
        </group>
      </group>
      <WayfindingLabel at={[0, 7, 0]} name="Knowledge Core" accent="#82d5c3" />
      {plazaSignposts.map(({ at, accent, rotationY }) => (
        <Signpost key={accent} at={[at[0], rise, at[2]]} accent={accent} rotationY={rotationY} />
      ))}
      {plazaBenches.map(({ at, rotationY }) => (
        <group key={rotationY} position={[...at]} rotation-y={rotationY}>
          <Block size={[2.9, 0.21, 0.7]} at={[0, 0.55, 0]} color={blockout.timber} />
          <Block size={[0.22, 0.5, 0.6]} at={[-1.08, 0.25, 0]} color={blockout.stoneEdge} />
          <Block size={[0.22, 0.5, 0.6]} at={[1.08, 0.25, 0]} color={blockout.stoneEdge} />
        </group>
      ))}
      <WayfindingLabel at={[campus.spawn.mentor[0], 2.0, campus.spawn.mentor[2]]} name="Astra · AI Mentor" accent="#38bdf8" width={6} />
    </group>
  )
}
