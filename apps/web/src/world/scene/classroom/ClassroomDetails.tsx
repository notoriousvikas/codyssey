import { useEffect, useMemo } from 'react'
import {
  createClockTexture,
  createContactShadowTexture,
  createPosterTexture,
  createSignageTexture,
  type RoomBoardVariant,
} from './classroomTextures'
import { palette } from './ClassroomArchitecture'

const SIGN_BY_VARIANT: Record<RoomBoardVariant, { code: string; front: string; door: string }> = {
  learn: { code: 'HALL 101', front: 'CODYSSEY UNIVERSITY · COMPUTING', door: 'ALGORITHMS & DATA STRUCTURES' },
  practice: { code: 'LAB 201', front: 'SYSTEMS & DEBUGGING WORKBENCH', door: 'RUNTIME TRACE & TEST LAB' },
  teach: { code: 'STUDIO 301', front: 'REVERSE CLASSROOM & SEMINAR', door: 'PEER TEACHING & RUBRIC STUDIO' },
  compete: { code: 'ARENA 401', front: 'CODING & DEBUGGING ARENA', door: 'TIMED CHALLENGE PAVILION' },
}

function IndoorPlant({ position }: { position: [number, number, number] }) {
  const leafAngles = [0, 1.1, 2.2, 3.3, 4.4, 5.5]
  return (
    <group position={position}>
      {/* Matte charcoal/teal architectural planter */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.48, 16]} />
        <meshStandardMaterial color={palette.deepTeal} roughness={0.78} />
      </mesh>
      {/* Brass rim accent */}
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.285, 0.285, 0.03, 16]} />
        <meshStandardMaterial color={palette.brass} roughness={0.35} metalness={0.6} />
      </mesh>
      {/* Soil disc */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.02, 14]} />
        <meshStandardMaterial color="#3c2f26" roughness={0.95} />
      </mesh>
      {/* Central stem */}
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.55, 8]} />
        <meshStandardMaterial color="#4a5d3e" roughness={0.85} />
      </mesh>
      {/* Layered architectural foliage leaves */}
      {leafAngles.map((angle, i) => {
        const y = 0.65 + (i % 3) * 0.16
        const tilt = 0.42 + (i % 2) * 0.2
        return (
          <group key={`leaf-${i}`} position={[0, y, 0]} rotation={[0, angle, 0]}>
            <mesh position={[0.18, 0.08, 0]} rotation={[0, 0, -tilt]} castShadow>
              <boxGeometry args={[0.32, 0.025, 0.14]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#4e7750' : '#5e885d'} roughness={0.72} />
            </mesh>
          </group>
        )
      })}
      {/* Crown leaf */}
      <mesh position={[0, 1.08, 0]} castShadow>
        <dodecahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#578257" roughness={0.72} />
      </mesh>
    </group>
  )
}

function FramedPoster({
  position,
  rotationY = 0,
  texture,
  width = 1.05,
  height = 1.4,
}: {
  position: [number, number, number]
  rotationY?: number
  texture: ReturnType<typeof createPosterTexture>
  width?: number
  height?: number
}) {
  return (
    <group position={position} rotation-y={rotationY}>
      {/* Charcoal frame */}
      <mesh castShadow>
        <boxGeometry args={[width + 0.08, height + 0.08, 0.04]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Poster print */}
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.35} />
      </mesh>
    </group>
  )
}

export function ClassroomDetails({ variant = 'learn' }: { variant?: RoomBoardVariant }) {
  const sign = SIGN_BY_VARIANT[variant]
  const clockTex = useMemo(() => createClockTexture(), [])
  const complexityPoster = useMemo(
    () => createPosterTexture('TIME COMPLEXITY', 'Asymptotic Growth Curves', '#3b6e72', 'complexity'),
    [],
  )
  const archPoster = useMemo(
    () => createPosterTexture('LEARNING PIPELINE', 'AST & Guided Mastery', '#cfa154', 'architecture'),
    [],
  )
  const campusPoster = useMemo(
    () => createPosterTexture('KNOWLEDGE CORE', 'Codyssey Campus Monograph', '#4a8286', 'campus'),
    [],
  )
  const frontSignTex = useMemo(
    () => createSignageTexture(sign.code, sign.front),
    [sign.code, sign.front],
  )
  const doorSignTex = useMemo(
    () => createSignageTexture(sign.code, sign.door),
    [sign.code, sign.door],
  )
  const contactShadowTex = useMemo(() => createContactShadowTexture(), [])

  useEffect(() => () => {
    clockTex.dispose()
    complexityPoster.dispose()
    archPoster.dispose()
    campusPoster.dispose()
    frontSignTex.dispose()
    doorSignTex.dispose()
    contactShadowTex.dispose()
  }, [clockTex, complexityPoster, archPoster, campusPoster, frontSignTex, doorSignTex, contactShadowTex])

  return (
    <group name="classroom-details">
      {/* Wall-mounted minimalist university clock (front-right) */}
      <group position={[4.55, 3.65, -11.16]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.06, 28]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <circleGeometry args={[0.31, 28]} />
          <meshStandardMaterial map={clockTex} roughness={0.35} />
        </mesh>
      </group>

      {/* University branding & classroom identification signage */}
      <group position={[0, 4.58, -11.04]}>
        <mesh castShadow>
          <boxGeometry args={[2.5, 0.52, 0.05]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[2.4, 0.46]} />
          <meshStandardMaterial map={frontSignTex} roughness={0.4} />
        </mesh>
      </group>

      {/* Exit door identification plaque (visible when approaching doors) */}
      <group position={[-2.35, 1.95, 11.16]} rotation-y={Math.PI}>
        <mesh>
          <boxGeometry args={[1.35, 0.42, 0.04]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <planeGeometry args={[1.28, 0.38]} />
          <meshStandardMaterial map={doorSignTex} roughness={0.4} />
        </mesh>
      </group>

      {/* Minimal academic posters on East wall & Front-left */}
      <FramedPoster position={[8.73, 2.75, -2.5]} rotationY={-Math.PI / 2} texture={complexityPoster} />
      <FramedPoster position={[8.73, 2.75, 2.5]} rotationY={-Math.PI / 2} texture={archPoster} />
      <FramedPoster position={[-4.55, 2.65, -11.15]} texture={campusPoster} width={0.96} height={1.28} />

      {/* Indoor plants in selected corners */}
      <IndoorPlant position={[-8.1, 0.08, -10.1]} />
      <IndoorPlant position={[8.1, 0.08, -10.1]} />
      <IndoorPlant position={[-8.1, 0.08, 9.9]} />
      <IndoorPlant position={[8.1, 0.08, 9.9]} />

      {/* Subtle ambient-occlusion contact shadows under desk clusters */}
      {[-5.2, 5.2].flatMap((x) =>
        [-3, 0, 3, 6].map((z) => (
          <mesh key={`ao-desk-${x}-${z}`} position={[x, 0.084, z + 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.9, 1.85]} />
            <meshBasicMaterial map={contactShadowTex} transparent opacity={0.42} depthWrite={false} />
          </mesh>
        )),
      )}
      {/* Contact shadow under instructor desk & podium */}
      <mesh position={[-2.9, 0.284, -8.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 1.5]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh position={[2.9, 0.284, -8.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.25, 1.1]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.38} depthWrite={false} />
      </mesh>
    </group>
  )
}
