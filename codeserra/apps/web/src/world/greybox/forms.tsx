import type { Point3 } from '../config/types'

export const blockout = {
  stone: '#cbb99a',
  stoneEdge: '#877864',
  timber: '#6c4d3e',
  darkTimber: '#453736',
  wall: '#d8c5a4',
  roof: '#30484c',
  roofEdge: '#21373c',
  vermilion: '#b74438',
} as const

interface BlockProps {
  size: Point3
  at: Point3
  color: string
  rotation?: Point3
  castShadow?: boolean
}

export function Block({ size, at, color, rotation = [0, 0, 0], castShadow = true }: BlockProps) {
  return (
    <mesh position={[...at]} rotation={[...rotation]} castShadow={castShadow} receiveShadow>
      <boxGeometry args={[...size]} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  )
}

export function Disc({ at, radius, thickness, color, sides = 48 }: {
  at: Point3; radius: number; thickness: number; color: string; sides?: number
}) {
  return (
    <mesh position={[...at]} castShadow={thickness > 0.2} receiveShadow>
      <cylinderGeometry args={[radius, radius, thickness, sides]} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  )
}

export function Beam({ start, end, width, depth, color }: {
  start: Point3; end: Point3; width: number; depth: number; color: string
}) {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const dz = end[2] - start[2]
  const length = Math.hypot(dx, dy, dz)
  const midpoint: Point3 = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2]
  return (
    <group position={[...midpoint]} rotation-y={Math.atan2(dx, dz)}>
      <Block at={[0, 0, 0]} size={[width, depth, length]}
        rotation={[-Math.atan2(dy, Math.hypot(dx, dz)), 0, 0]} color={color} />
    </group>
  )
}
