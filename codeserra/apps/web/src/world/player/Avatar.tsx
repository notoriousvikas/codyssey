import { forwardRef, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { Point3 } from '../config/types'

function Part({ at, size, color }: { at: Point3; size: Point3; color: string }) {
  return <mesh position={[...at]} castShadow><boxGeometry args={[...size]} /><meshStandardMaterial color={color} /></mesh>
}

export const Avatar = forwardRef<Group, { at: Point3; yaw?: number; color: string; moving?: { current: boolean }; reduced?: boolean }>(
  function Avatar({ at, yaw = 0, color, moving, reduced }, ref) {
    const left = useRef<Group>(null)
    const right = useRef<Group>(null)
    const phase = useRef(0)
    useFrame(({ clock }) => {
      const swing = moving?.current && !reduced ? 0.58 * Math.sin(clock.elapsedTime * 13) : 0
      if (swing === phase.current) return
      phase.current = swing
      if (left.current) left.current.rotation.x = swing
      if (right.current) right.current.rotation.x = -swing
    })
    return <group ref={ref} position={[...at]} rotation-y={yaw}>
      <Part at={[0, 1.05, 0]} size={[0.52, 0.64, 0.35]} color={color} />
      <Part at={[0, 0.86, 0]} size={[0.55, 0.13, 0.38]} color="#e1bc78" />
      <Part at={[0, 1.56, 0]} size={[0.36, 0.38, 0.34]} color="#ddb494" />
      <Part at={[0, 1.76, -0.04]} size={[0.4, 0.16, 0.39]} color="#292c32" />
      <Part at={[-0.32, 1.07, 0]} size={[0.16, 0.47, 0.26]} color={color} />
      <Part at={[0.32, 1.07, 0]} size={[0.16, 0.47, 0.26]} color={color} />
      <group ref={left} position={[-0.14, 0.74, 0]}><Part at={[0, -0.31, 0]} size={[0.24, 0.59, 0.25]} color="#30353f" /></group>
      <group ref={right} position={[0.14, 0.74, 0]}><Part at={[0, -0.31, 0]} size={[0.24, 0.59, 0.25]} color="#30353f" /></group>
    </group>
  },
)
