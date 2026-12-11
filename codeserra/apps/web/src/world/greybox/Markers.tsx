import { Billboard } from '@react-three/drei'
import { useMemo } from 'react'
import { SRGBColorSpace } from 'three'
import type { Point3 } from '../config/types'
import { Block, Disc, blockout } from './forms'

export function WayfindingLabel({ at, name, accent, width = 10.4 }: {
  at: Point3; name: string; accent: string; width?: number
}) {
  const canvas = useMemo(() => {
    const image = document.createElement('canvas')
    image.width = 320
    image.height = 72
    const context = image.getContext('2d')
    if (!context) return image
    context.fillStyle = '#172724'
    context.fillRect(0, 0, 320, 72)
    context.strokeStyle = accent
    context.lineWidth = 3
    context.strokeRect(1.5, 1.5, 317, 69)
    context.fillStyle = '#fff3d7'
    context.font = '600 32px Segoe UI, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(name, 160, 36, 298)
    return image
  }, [name, accent])

  return (
    <Billboard position={[...at]}>
      <mesh renderOrder={1}>
        <planeGeometry args={[width, width * 72 / 320]} />
        <meshBasicMaterial toneMapped={false}>
          <canvasTexture attach="map" args={[canvas]} colorSpace={SRGBColorSpace} />
        </meshBasicMaterial>
      </mesh>
    </Billboard>
  )
}

export function Lantern({ at }: { at: Point3 }) {
  return (
    <group position={[...at]}>
      <Block size={[0.32, 1.42, 0.32]} at={[0, 0.71, 0]} color={blockout.darkTimber} />
      <Block size={[0.58, 0.49, 0.58]} at={[0, 1.63, 0]} color="#efbc71" />
      <Block size={[0.76, 0.21, 0.76]} at={[0, 1.98, 0]} color={blockout.roofEdge} />
    </group>
  )
}

export function Signpost({ at, accent, rotationY = 0 }: { at: Point3; accent: string; rotationY?: number }) {
  return (
    <group position={[...at]} rotation-y={rotationY}>
      <Block size={[0.19, 2.25, 0.19]} at={[0, 1.125, 0]} color={blockout.darkTimber} />
      <Block size={[1.46, 0.42, 0.23]} at={[0.4, 1.96, 0]} color={accent} />
      <Block size={[0.94, 0.28, 0.21]} at={[-0.28, 1.48, 0]} color={blockout.stone} />
    </group>
  )
}

export function PersonMarker({ at, accent }: { at: Point3; accent: string }) {
  return (
    <group position={[...at]}>
      <Disc at={[0, 0.06, 0]} radius={0.7} thickness={0.12} color={blockout.stoneEdge} sides={16} />
      <mesh position-y={0.95} castShadow>
        <capsuleGeometry args={[0.31, 0.81, 3, 8]} />
        <meshStandardMaterial color={accent} roughness={0.8} />
      </mesh>
    </group>
  )
}
