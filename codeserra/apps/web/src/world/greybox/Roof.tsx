import { useEffect, useMemo } from 'react'
import { makeSurface } from '../terrain/surfaceGeometry'
import { blockout } from './forms'

const perimeter = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const

function roofMesh(width: number, depth: number, height: number) {
  const vertices: number[] = []
  const indices: number[] = []
  const profiles = [
    { width: 1, depth: 1, y: -0.16, curl: 0.12 },
    { width: 1, depth: 1, y: 0, curl: 0.14 },
    { width: 0.76, depth: 0.67, y: 0.29, curl: 0.04 },
    { width: 0.50, depth: 0.11, y: 1, curl: 0 },
  ]
  for (const profile of profiles) {
    for (const [x, z] of perimeter) {
      const curl = x !== 0 && z !== 0 ? profile.curl : 0
      vertices.push(x * width * profile.width / 2, (profile.y + curl) * height, z * depth * profile.depth / 2)
    }
  }
  const count = perimeter.length
  for (let level = 0; level < profiles.length - 1; level++) {
    for (let i = 0; i < count; i++) {
      const a = level * count + i
      const b = level * count + (i + 1) % count
      indices.push(a, a + count, b, b, a + count, b + count)
    }
  }
  const top = count * (profiles.length - 1)
  for (let i = 1; i < count - 1; i++) indices.push(top, top + i + 1, top + i)
  return makeSurface(vertices, indices)
}

export function Roof({ y, z = 0, width, depth, height, color = blockout.roof }: {
  y: number; z?: number; width: number; depth: number; height: number; color?: string
}) {
  const geometry = useMemo(() => roofMesh(width, depth, height), [width, depth, height])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh position={[0, y, z]} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={color} flatShading roughness={0.92} />
    </mesh>
  )
}
