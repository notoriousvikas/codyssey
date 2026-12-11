import { useEffect, useMemo } from 'react'
import { createRoomBoardTexture, createWoodTexture, type RoomBoardVariant } from './classroomTextures'
import { palette } from './ClassroomArchitecture'
import { SpeechCloud } from './SpeechCloud'
import { useCampusStore } from '../../../state/useCampusStore'

export const DESK_ROWS = [-3, 0, 3, 6] as const
export const DESK_SIDES = [-5.2, 5.2] as const
export const CHAIR_OFFSETS = [-1.05, 0, 1.05] as const

export function Laptop({ position, screenColor = '#213a47' }: { position: [number, number, number]; screenColor?: string }) {
  return (
    <group position={position}>
      {/* Brushed aluminum / charcoal base */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[0.36, 0.016, 0.24]} />
        <meshStandardMaterial color="#b4bcc4" roughness={0.32} metalness={0.72} />
      </mesh>
      {/* Keyboard dark recess */}
      <mesh position={[0, 0.019, 0.01]}>
        <boxGeometry args={[0.31, 0.004, 0.14]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.6} />
      </mesh>
      {/* Angled lid & glowing display */}
      <group position={[0, 0.018, -0.11]} rotation={[-0.28, 0, 0]}>
        <mesh position={[0, 0.115, 0]} castShadow>
          <boxGeometry args={[0.36, 0.23, 0.012]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.115, 0.007]}>
          <planeGeometry args={[0.32, 0.19]} />
          <meshStandardMaterial color={screenColor} emissive={screenColor} emissiveIntensity={0.65} roughness={0.2} />
        </mesh>
      </group>
    </group>
  )
}

export function SeatedStudent({ position, shirtColor, hairColor = '#292c32' }: {
  position: [number, number, number]; shirtColor: string; hairColor?: string
}) {
  return (
    <group position={position}>
      {/* Torso */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.42, 0.52, 0.26]} />
        <meshStandardMaterial color={shirtColor} roughness={0.78} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[0.3, 0.32, 0.28]} />
        <meshStandardMaterial color="#ddb494" roughness={0.75} />
      </mesh>
      {/* Hair */}
      <mesh position={[0, 1.36, 0.03]} castShadow>
        <boxGeometry args={[0.33, 0.13, 0.32]} />
        <meshStandardMaterial color={hairColor} roughness={0.8} />
      </mesh>
      {/* Arms resting forward toward laptop */}
      {[-0.25, 0.25].map((ax) => (
        <mesh key={`arm-${ax}`} position={[ax, 0.75, -0.14]} rotation={[0.85, 0, 0]} castShadow>
          <boxGeometry args={[0.12, 0.4, 0.13]} />
          <meshStandardMaterial color={shirtColor} roughness={0.78} />
        </mesh>
      ))}
      {/* Thighs (seated forward) */}
      {[-0.11, 0.11].map((lx) => (
        <group key={`leg-${lx}`} position={[lx, 0, 0]}>
          <mesh position={[0, 0.49, -0.14]} castShadow>
            <boxGeometry args={[0.17, 0.15, 0.36]} />
            <meshStandardMaterial color="#2e343e" roughness={0.8} />
          </mesh>
          {/* Calves down to floor */}
          <mesh position={[0, 0.24, -0.28]} castShadow>
            <boxGeometry args={[0.15, 0.42, 0.15]} />
            <meshStandardMaterial color="#2e343e" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function ErgonomicChair({ position, seatColor = palette.mutedTeal }: {
  position: [number, number, number]; seatColor?: string
}) {
  return (
    <group position={position}>
      {/* 5-star base / sled ring */}
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.27, 0.04, 12]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.55} />
      </mesh>
      {/* Pneumatic column */}
      <mesh position={[0, 0.23, 0]}>
        <cylinderGeometry args={[0.032, 0.038, 0.36, 10]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.65} />
      </mesh>
      {/* Contoured seat cushion */}
      <mesh position={[0, 0.43, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.065, 0.44]} />
        <meshStandardMaterial color={seatColor} roughness={0.86} />
      </mesh>
      {/* Seat under-shell */}
      <mesh position={[0, 0.39, -0.02]}>
        <boxGeometry args={[0.42, 0.03, 0.4]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.5} />
      </mesh>
      {/* Curved backrest spine */}
      <mesh position={[0, 0.62, 0.2]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.07, 0.38, 0.04]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.4} />
      </mesh>
      {/* Ergonomic backrest */}
      <mesh position={[0, 0.74, 0.17]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.44, 0.36, 0.055]} />
        <meshStandardMaterial color={seatColor} roughness={0.86} />
      </mesh>
      {/* Armrests */}
      {[-0.24, 0.24].map((ax) => (
        <group key={`arm-${ax}`} position={[ax, 0.54, 0]}>
          <mesh position={[0, -0.07, 0.04]}>
            <boxGeometry args={[0.03, 0.14, 0.04]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.01, -0.01]}>
            <boxGeometry args={[0.055, 0.03, 0.24]} />
            <meshStandardMaterial color={palette.slate} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function BookshelfUnit({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const bookColors = [palette.mutedTeal, palette.brass, palette.slate, '#7b4f3d', '#c9c1b2', palette.deepTeal]
  return (
    <group position={position} rotation-y={rotationY}>
      {/* Main walnut cabinet carcass */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 2.4, 0.48]} />
        <meshStandardMaterial color={palette.walnut} roughness={0.58} />
      </mesh>
      {/* Lower closed storage doors */}
      {[-0.5, 0.5].map((dx) => (
        <mesh key={`door-${dx}`} position={[dx, 0.42, 0.245]} receiveShadow>
          <boxGeometry args={[0.96, 0.72, 0.03]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.62} />
        </mesh>
      ))}
      {/* Open upper shelves with books */}
      {[0.96, 1.44, 1.92].map((sy, shelfIdx) => (
        <group key={`shelf-${sy}`}>
          <mesh position={[0, sy - 0.04, 0.03]}>
            <boxGeometry args={[1.94, 0.04, 0.44]} />
            <meshStandardMaterial color={palette.warmWood} roughness={0.52} />
          </mesh>
          {/* Book clusters */}
          {Array.from({ length: 8 }, (_, bIdx) => {
            const bx = -0.78 + bIdx * 0.21
            const bh = 0.26 + ((bIdx + shelfIdx) % 3) * 0.05
            return (
              <mesh key={`book-${bIdx}`} position={[bx, sy + bh / 2 - 0.02, 0.14]} castShadow>
                <boxGeometry args={[0.075, bh, 0.24]} />
                <meshStandardMaterial color={bookColors[(bIdx + shelfIdx) % bookColors.length]!} roughness={0.75} />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

export function ClassroomFurniture({ boardVariant = 'learn', seatColor = palette.mutedTeal, showStudents = true, showInstructorDesk = true }: {
  boardVariant?: RoomBoardVariant
  seatColor?: string
  showStudents?: boolean
  showInstructorDesk?: boolean
} = {}) {
  const soraSpeech = useCampusStore((s) => s.soraSpeech)
  const boardText = useCampusStore((s) => s.boardText[boardVariant])
  const setBoardEditorOpen = useCampusStore((s) => s.setBoardEditorOpen)
  const deskWood = useMemo(() => createWoodTexture('#b08256', '#8b5e38', '#754c2c', 1, 1, 1), [])
  const smartboardTex = useMemo(() => createRoomBoardTexture(boardVariant, boardText), [boardVariant, boardText])

  useEffect(() => () => {
    deskWood.dispose()
    smartboardTex.dispose()
  }, [deskWood, smartboardTex])

  return (
    <group name="classroom-furniture">
      {/* INTERACTIVE SMARTBOARD (Front Teaching Wall) */}
      <group position={[0, 2.55, -10.98]}>
        {/* Outer brushed charcoal aluminum bezel */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[6.7, 2.9, 0.12]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.55} />
        </mesh>
        {/* Display screen (click to edit board) */}
        <mesh
          position={[0, 0, 0.065]}
          onClick={(e) => {
            e.stopPropagation()
            setBoardEditorOpen(true)
          }}
        >
          <planeGeometry args={[6.44, 2.66]} />
          <meshStandardMaterial
            map={smartboardTex}
            emissive="#1a2e38"
            emissiveMap={smartboardTex}
            emissiveIntensity={0.62}
            roughness={0.22}
            metalness={0.08}
          />
        </mesh>
        {/* Stylus & marker tray */}
        <mesh position={[0, -1.49, 0.14]} castShadow>
          <boxGeometry args={[4.2, 0.05, 0.16]} />
          <meshStandardMaterial color={palette.slate} roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Overhead architectural linear light bar */}
        <mesh position={[0, 1.62, 0.28]}>
          <boxGeometry args={[6.2, 0.05, 0.1]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.59, 0.28]}>
          <boxGeometry args={[6.0, 0.02, 0.06]} />
          <meshStandardMaterial color={palette.warmGlow} emissive={palette.warmGlow} emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* STUDENT DESK ROWS (4 rows x 2 sides = 8 desk units, 24 ergonomic chairs) */}
      {DESK_SIDES.flatMap((x) =>
        DESK_ROWS.map((z, rowIdx) => (
          <group key={`desk-row-${x}-${z}`} position={[x, 0.08, z]}>
            {/* Matte oak tabletop */}
            <mesh position={[0, 0.74, -0.18]} castShadow receiveShadow>
              <boxGeometry args={[3.35, 0.055, 0.68]} />
              <meshStandardMaterial map={deskWood} roughness={0.52} metalness={0.04} />
            </mesh>
            {/* Modesty panel */}
            <mesh position={[0, 0.51, -0.49]} castShadow receiveShadow>
              <boxGeometry args={[3.15, 0.4, 0.035]} />
              <meshStandardMaterial color={palette.slate} roughness={0.7} />
            </mesh>
            {/* Charcoal steel legs & crossbar */}
            {[-1.56, 0, 1.56].map((lx) => (
              <group key={`leg-${lx}`} position={[lx, 0.36, -0.18]}>
                <mesh castShadow>
                  <boxGeometry args={[0.055, 0.72, 0.055]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.55} />
                </mesh>
                <mesh position={[0, -0.34, 0]}>
                  <boxGeometry args={[0.06, 0.04, 0.56]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.55} />
                </mesh>
              </group>
            ))}
            {/* Subtle power/data grommets & laptops on every desk */}
            {[-1.05, 0, 1.05].map((gx) => (
              <group key={`seat-kit-${gx}`}>
                <mesh position={[gx, 0.77, -0.36]}>
                  <boxGeometry args={[0.12, 0.01, 0.07]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.5} />
                </mesh>
                <Laptop position={[gx, 0.77, -0.14]} />
              </group>
            ))}
            {(rowIdx + (x > 0 ? 1 : 0)) % 2 === 0 && (
              <mesh position={[-0.55, 0.778, -0.05]} rotation={[0, 0.12, 0]} castShadow>
                <boxGeometry args={[0.2, 0.015, 0.26]} />
                <meshStandardMaterial color={seatColor} roughness={0.75} />
              </mesh>
            )}
            {/* 3 Ergonomic Student Chairs per desk */}
            {CHAIR_OFFSETS.map((cx) => (
              <ErgonomicChair key={`chair-${cx}`} position={[cx, 0, 0.42]} seatColor={seatColor} />
            ))}
          </group>
        )),
      )}

      {/* INSTRUCTOR DESK (Stage Left: x = -2.9, y = 0.28, z = -8.9) */}
      {showInstructorDesk && <group position={[-2.9, 0.28, -8.9]}>
        {/* Walnut desktop */}
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 0.06, 0.85]} />
          <meshStandardMaterial map={deskWood} roughness={0.46} metalness={0.05} />
        </mesh>
        {/* Front modesty panel */}
        <mesh position={[0, 0.38, 0.38]} castShadow receiveShadow>
          <boxGeometry args={[1.82, 0.68, 0.04]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.62} />
        </mesh>
        {/* Side pedestals */}
        {[-0.82, 0.82].map((px) => (
          <mesh key={`inst-ped-${px}`} position={[px, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.72, 0.76]} />
            <meshStandardMaterial color={palette.walnut} roughness={0.55} />
          </mesh>
        ))}
        {/* Sleek laptop on stand */}
        <group position={[-0.25, 0.77, 0.05]} rotation={[0, 0.15, 0]}>
          <mesh position={[0, 0.015, 0]} castShadow>
            <boxGeometry args={[0.38, 0.02, 0.26]} />
            <meshStandardMaterial color="#b9c0c7" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.14, -0.11]} rotation={[-0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.38, 0.24, 0.016]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.6} />
          </mesh>
        </group>
        {/* Brass & charcoal architectural desk lamp */}
        <group position={[0.62, 0.77, -0.18]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.09, 0.1, 0.03, 14]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.36, 8]} />
            <meshStandardMaterial color={palette.brass} roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.38, 0.05]} rotation={[0.3, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.11, 0.1, 14]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.45} />
          </mesh>
        </group>
        {/* Instructor ergonomic chair */}
        <group rotation-y={Math.PI}>
          <ErgonomicChair position={[0, 0, 0.65]} />
        </group>
      </group>}

      {/* TEACHING PODIUM / LECTERN (Stage Right: x = 2.9, y = 0.28, z = -8.35) */}
      <group position={[2.9, 0.28, -8.35]}>
        {/* Weighted charcoal base */}
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.76, 0.06, 0.58]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.5} />
        </mesh>
        {/* Main walnut column */}
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 1.02, 0.44]} />
          <meshStandardMaterial color={palette.walnut} roughness={0.52} />
        </mesh>
        {/* Muted teal accent inlay on front */}
        <mesh position={[0, 0.56, 0.225]}>
          <boxGeometry args={[0.14, 0.86, 0.02]} />
          <meshStandardMaterial color={palette.mutedTeal} roughness={0.7} />
        </mesh>
        {/* Angled reading top */}
        <mesh position={[0, 1.09, 0.02]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.74, 0.05, 0.54]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.3} />
        </mesh>
        {/* Control tablet on podium */}
        <mesh position={[0, 1.13, 0.02]} rotation={[-0.18, 0, 0]}>
          <boxGeometry args={[0.28, 0.015, 0.2]} />
          <meshStandardMaterial color="#2a4852" emissive="#2a4852" emissiveIntensity={0.45} roughness={0.2} />
        </mesh>
      </group>

      {/* 3 Seated Students attending class (Classroom) or Sora seated in Reverse Classroom */}
      {showStudents && <>
        <SeatedStudent position={[-5.2 - 1.05, 0.08, -3 + 0.4]} shirtColor="#4a8286" hairColor="#23262c" />
        <SeatedStudent position={[5.2, 0.08, 0.4]} shirtColor="#7e6aa8" hairColor="#3b2b23" />
        <SeatedStudent position={[-5.2 + 1.05, 0.08, 3 + 0.4]} shirtColor="#c27a52" hairColor="#1e2024" />
      </>}
      {boardVariant === 'teach' && <>
        {/* 3 dummy 3D classmates */}
        <SeatedStudent position={[-5.2 - 1.05, 0.08, -3 + 0.4]} shirtColor="#4a8286" hairColor="#23262c" />
        <SeatedStudent position={[-5.2 + 1.05, 0.08, 0.4]} shirtColor="#6f8769" hairColor="#3b2b23" />
        <SeatedStudent position={[5.2 + 1.05, 0.08, 3 + 0.4]} shirtColor="#8c6d56" hairColor="#1e2024" />
        {/* 1 AI Student (Sora) with comic-style speech cloud */}
        <group position={[5.2 - 1.05, 0.08, -3 + 0.4]}>
          <SeatedStudent position={[0, 0, 0]} shirtColor="#b398d8" hairColor="#2b2433" />
          <SpeechCloud position={[0, 2.08, 0]} text={soraSpeech.text} speaking={soraSpeech.speaking} />
        </group>
      </>}

      {/* BOOKSHELVES & STORAGE CABINETS */}
      <BookshelfUnit position={[-6.7, 0.08, -10.45]} />
      <BookshelfUnit position={[6.7, 0.08, -10.45]} />
      <BookshelfUnit position={[-6.4, 0.08, 10.65]} rotationY={Math.PI} />
      <BookshelfUnit position={[6.4, 0.08, 10.65]} rotationY={Math.PI} />
    </group>
  )
}
