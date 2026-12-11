import { useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import type { Point3 } from '../config/types'
import { useCampusStore } from '../../state/useCampusStore'

interface MentorNpcProps {
  at: Point3
  defaultYaw?: number
  playerPosRef?: MutableRefObject<Point3>
  reduced?: boolean
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current + Math.PI) % (Math.PI * 2)
  if (diff < 0) diff += Math.PI * 2
  return diff - Math.PI
}

export function MentorNpc({ at, defaultYaw = 0.45, playerPosRef, reduced = false }: MentorNpcProps) {
  const rootRef = useRef<Group>(null)
  const torsoRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const leftArmRef = useRef<Group>(null)
  const rightArmRef = useRef<Group>(null)
  const leftEyeRef = useRef<Mesh>(null)
  const rightEyeRef = useRef<Mesh>(null)
  const mouthRef = useRef<Mesh>(null)
  const coreRef = useRef<Mesh>(null)
  const haloRef = useRef<Mesh>(null)
  const currentYaw = useRef(defaultYaw)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime

    // Smoothly face player when within 7.5 units, otherwise return to defaultYaw
    if (rootRef.current) {
      let targetYaw = defaultYaw
      if (playerPosRef) {
        const [px, , pz] = playerPosRef.current
        const dx = px - at[0]
        const dz = pz - at[2]
        const dist = Math.hypot(dx, dz)
        if (dist > 0.25 && dist < 7.5) {
          targetYaw = Math.atan2(dx, dz)
        }
      }
      const step = Math.min(1, delta * 5.5)
      currentYaw.current += shortestAngleDiff(currentYaw.current, targetYaw) * step
      rootRef.current.rotation.y = currentYaw.current
    }

    if (reduced) return

    const speaking = useCampusStore.getState().mentorSpeaking

    // Subtle breathing
    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(t * 2.1) * 0.014
    }

    // Gentle looking around & head tilt (more attentive nod when speaking)
    if (headRef.current) {
      headRef.current.rotation.y = speaking ? Math.sin(t * 2.4) * 0.06 : Math.sin(t * 0.85) * 0.14
      headRef.current.rotation.x = speaking ? Math.sin(t * 5.0) * 0.04 : 0
      headRef.current.rotation.z = Math.sin(t * 1.1) * 0.035
    }

    // Subtle hand/arm idle gesture (more expressive when speaking)
    const armSpeed = speaking ? 4.2 : 1.7
    const armAmp = speaking ? 0.22 : 0.07
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = Math.sin(t * armSpeed) * armAmp - (speaking ? 0.18 : 0)
      leftArmRef.current.rotation.z = 0.08 + Math.sin(t * 1.3) * 0.03
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -Math.sin(t * armSpeed + 0.6) * armAmp - (speaking ? 0.18 : 0)
      rightArmRef.current.rotation.z = -0.08 - Math.cos(t * 1.3) * 0.03
    }

    // Speaking mouth & chest core pulse
    if (mouthRef.current) {
      mouthRef.current.scale.y = speaking ? 1.0 + Math.abs(Math.sin(t * 16.0)) * 2.2 : 1.0
    }
    if (coreRef.current) {
      const pulse = speaking ? 1.0 + Math.sin(t * 10.0) * 0.16 : 1.0
      coreRef.current.scale.setScalar(pulse)
    }

    // Natural eye blinking every ~3.6 seconds
    const blinkCycle = t % 3.6
    const blinkScale = blinkCycle > 3.45 ? 0.12 : 1.0
    if (leftEyeRef.current) leftEyeRef.current.scale.y = blinkScale
    if (rightEyeRef.current) rightEyeRef.current.scale.y = blinkScale

    // Subtle glowing mentor ring rotation
    if (haloRef.current) {
      haloRef.current.rotation.z = t * 0.65
    }
  })

  return (
    <group ref={rootRef} name="AI Mentor Astra" position={[...at]} rotation-y={defaultYaw}>
      {/* Subtle ground presence ring */}
      <mesh position={[0, 0.015, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.42, 0.56, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
      </mesh>

      {/* Legs & boots (grounded at y = 0) */}
      <mesh position={[-0.1, 0.24, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      <mesh position={[0.1, 0.24, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.28, 6, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      {/* Glowing boot soles */}
      <mesh position={[-0.1, 0.04, 0.03]}>
        <boxGeometry args={[0.14, 0.07, 0.2]} />
        <meshStandardMaterial color="#0f172a" emissive="#0ea5e9" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.1, 0.04, 0.03]}>
        <boxGeometry args={[0.14, 0.07, 0.2]} />
        <meshStandardMaterial color="#0f172a" emissive="#0ea5e9" emissiveIntensity={0.35} />
      </mesh>

      {/* Upper body (breathing group) */}
      <group ref={torsoRef}>
        {/* Futuristic tailored tunic */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.23, 0.48, 14]} />
          <meshStandardMaterial color="#162036" roughness={0.42} metalness={0.25} />
        </mesh>
        {/* Glowing cyan collar & chest core */}
        <mesh position={[0, 0.94, 0]}>
          <torusGeometry args={[0.14, 0.022, 8, 24]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.85} />
        </mesh>
        <mesh ref={coreRef} position={[0, 0.78, 0.2]}>
          <octahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial color="#5eead4" emissive="#2dd4bf" emissiveIntensity={1.1} />
        </mesh>

        {/* Left & right arms */}
        <group ref={leftArmRef} position={[-0.25, 0.88, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.058, 0.24, 6, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.31, 0]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#e6bea0" roughness={0.6} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.25, 0.88, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.058, 0.24, 6, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.31, 0]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#e6bea0" roughness={0.6} />
          </mesh>
        </group>

        {/* Subtle holographic ring behind shoulders */}
        <mesh ref={haloRef} position={[0, 0.88, -0.22]}>
          <torusGeometry args={[0.24, 0.012, 8, 28]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.9} transparent opacity={0.75} />
        </mesh>

        {/* Expressive stylized head */}
        <group ref={headRef} position={[0, 1.15, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.2, 18, 16]} />
            <meshStandardMaterial color="#e8c3a5" roughness={0.62} />
          </mesh>
          {/* Stylized hair cap + futuristic visor crest */}
          <mesh position={[0, 0.07, -0.02]} castShadow>
            <sphereGeometry args={[0.21, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#1e2638" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0.16]}>
            <boxGeometry args={[0.22, 0.04, 0.06]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.8} />
          </mesh>
          {/* Expressive blinking eyes */}
          <mesh ref={leftEyeRef} position={[-0.07, 0.01, 0.185]}>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#38bdf8" emissiveIntensity={0.9} />
          </mesh>
          <mesh ref={rightEyeRef} position={[0.07, 0.01, 0.185]}>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#38bdf8" emissiveIntensity={0.9} />
          </mesh>
          {/* Friendly subtle smile / speaking mouth */}
          <mesh ref={mouthRef} position={[0, -0.065, 0.182]} rotation-z={Math.PI}>
            <torusGeometry args={[0.036, 0.008, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#8c4f45" roughness={0.6} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
