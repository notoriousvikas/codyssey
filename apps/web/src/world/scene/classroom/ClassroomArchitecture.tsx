import { useEffect, useMemo } from 'react'
import { createWoodTexture, type RoomBoardVariant } from './classroomTextures'

export const palette = {
  warmWood: '#a8764c',
  walnut: '#785032',
  darkWood: '#523622',
  offWhite: '#f0ece3',
  softPlaster: '#e2dcd0',
  charcoal: '#262b30',
  slate: '#353c44',
  mutedTeal: '#3b6e72',
  deepTeal: '#284d50',
  brass: '#cfa154',
  warmGlow: '#ffdfa8',
} as const

const ROOM_THEMES: Record<RoomBoardVariant, { floor: string; panel: string; threshold: string }> = {
  learn: { floor: '#9c6e47', panel: palette.mutedTeal, threshold: palette.deepTeal },
  practice: { floor: '#856549', panel: '#2b5b63', threshold: '#244b52' },
  teach: { floor: '#ab7d52', panel: '#574a6e', threshold: '#443957' },
  compete: { floor: '#8c6645', panel: '#5e4934', threshold: '#4a3826' },
}

export function ClassroomArchitecture({ variant = 'learn' }: { variant?: RoomBoardVariant }) {
  const theme = ROOM_THEMES[variant]
  const open = variant === 'compete'
  const floorWood = useMemo(() => createWoodTexture(theme.floor, '#754c2c', '#5b3920', 6, 8, 8), [theme.floor])
  const wallWood = useMemo(() => createWoodTexture('#a6754b', '#805533', '#664124', 2, 1, 6), [])

  useEffect(() => () => {
    floorWood.dispose()
    wallWood.dispose()
  }, [floorWood, wallWood])

  return (
    <group name="classroom-architecture">
      {/* Main engineered oak floor (top surface at y = 0.08) */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[18.2, 0.2, 23]} />
        <meshStandardMaterial map={floorWood} roughness={0.46} metalness={0.04} />
      </mesh>

      {/* Subtle charcoal baseboard trim along East, Front, Rear */}
      <mesh position={[8.77, 0.15, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.14, 22.4]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.15, -11.17]} receiveShadow>
        <boxGeometry args={[17.6, 0.14, 0.06]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.6} />
      </mesh>

      {/* Front raised teaching stage / dais (top at y = 0.28, matches roomHeight) */}
      <mesh position={[0, 0.18, -9.4]} castShadow receiveShadow>
        <boxGeometry args={[10.8, 0.2, 3.4]} />
        <meshStandardMaterial map={wallWood} roughness={0.5} metalness={0.05} />
      </mesh>
      {/* Stage charcoal edge fascia & subtle warm LED step strip */}
      <mesh position={[0, 0.17, -7.69]}>
        <boxGeometry args={[10.82, 0.04, 0.03]} />
        <meshStandardMaterial color={palette.warmGlow} emissive={palette.warmGlow} emissiveIntensity={0.65} />
      </mesh>
      {/* Central stage step (top at y = 0.18, matches roomHeight) */}
      <mesh position={[0, 0.13, -7.52]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.1, 0.36]} />
        <meshStandardMaterial color={palette.walnut} roughness={0.52} />
      </mesh>

      {/* High Architectural Ceiling (enclosed rooms) or Open Pergola Canopy (Arena) */}
      {!open ? <>
        <mesh position={[0, 5.05, 0]}>
          <boxGeometry args={[18.4, 0.2, 23.2]} />
          <meshStandardMaterial color={palette.offWhite} roughness={0.85} />
        </mesh>

        {/* Coffered acoustic ceiling panels */}
        {[-7.2, -2.4, 2.4, 7.2].map((z) => (
          <group key={`ceiling-bay-${z}`} position={[0, 4.88, z]}>
            <mesh position={[0, 0.04, 2.25]}>
              <boxGeometry args={[17.6, 0.22, 0.28]} />
              <meshStandardMaterial color={palette.offWhite} roughness={0.8} />
            </mesh>
            {[-4.8, 4.8].map((x) => (
              <mesh key={`panel-${x}`} position={[x, 0.05, 0]}>
                <boxGeometry args={[5.4, 0.08, 3.4]} />
                <meshStandardMaterial color={theme.panel} roughness={0.92} />
              </mesh>
            ))}
            {[-1.2, -0.6, 0, 0.6, 1.2].map((sx) => (
              <mesh key={`slat-${sx}`} position={[sx, 0.03, 0]}>
                <boxGeometry args={[0.14, 0.12, 3.6]} />
                <meshStandardMaterial color={palette.warmWood} roughness={0.55} />
              </mesh>
            ))}
            {[-5.5, -1.8, 1.8, 5.5].map((lx) => (
              <group key={`downlight-${lx}`} position={[lx, -0.02, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.5} />
                </mesh>
                <mesh position={[0, -0.015, 0]}>
                  <cylinderGeometry args={[0.11, 0.11, 0.02, 16]} />
                  <meshStandardMaterial color={palette.warmGlow} emissive={palette.warmGlow} emissiveIntensity={1.4} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Linear warm cove light strips along West & East ceiling edges */}
        {[-8.4, 8.4].map((x) => (
          <mesh key={`cove-${x}`} position={[x, 4.84, 0]}>
            <boxGeometry args={[0.08, 0.04, 20.5]} />
            <meshStandardMaterial color={palette.warmGlow} emissive={palette.warmGlow} emissiveIntensity={0.85} />
          </mesh>
        ))}
      </> : <>
        {/* Arena octagonal inlaid ring & open-air architectural pergola beams */}
        <mesh position={[0, 0.085, 0.5]} receiveShadow>
          <cylinderGeometry args={[7.4, 7.4, 0.014, 8]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.092, 0.5]} receiveShadow>
          <cylinderGeometry args={[2.3, 2.3, 0.014, 8]} />
          <meshStandardMaterial color={palette.brass} roughness={0.45} metalness={0.35} />
        </mesh>
        {[-8, -4, 0, 4, 8].map((z) => (
          <mesh key={`pergola-${z}`} position={[0, 4.85, z]} castShadow>
            <boxGeometry args={[17.8, 0.22, 0.28]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.5} metalness={0.35} />
          </mesh>
        ))}
      </>}

      {/* FRONT TEACHING WALL (z = -11.3) */}
      <mesh position={[0, 2.5, -11.35]} receiveShadow>
        <boxGeometry args={[18.2, 5.0, 0.3]} />
        <meshStandardMaterial color={palette.offWhite} roughness={0.82} />
      </mesh>
      {/* Front central charcoal media backing */}
      <mesh position={[0, 2.45, -11.14]} receiveShadow>
        <boxGeometry args={[7.8, 4.2, 0.14]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.65} />
      </mesh>
      {/* Vertical warm wood slats flanking the front media wall */}
      {[-7.8, -7.2, -6.6, -6.0, -5.4, 5.4, 6.0, 6.6, 7.2, 7.8].map((x) => (
        <mesh key={`front-slat-${x}`} position={[x, 2.5, -11.13]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 4.6, 0.12]} />
          <meshStandardMaterial color={palette.warmWood} roughness={0.55} />
        </mesh>
      ))}

      {/* EAST ARCHITECTURAL FEATURE WALL (x = +8.9) */}
      <mesh position={[8.95, 2.5, 0]} receiveShadow>
        <boxGeometry args={[0.3, 5.0, 22.8]} />
        <meshStandardMaterial color={palette.softPlaster} roughness={0.85} />
      </mesh>
      {/* Structural pilasters along East wall */}
      {[-10, -5, 0, 5, 10].map((z) => (
        <mesh key={`east-pilaster-${z}`} position={[8.75, 2.5, z]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 5.0, 0.34]} />
          <meshStandardMaterial color={palette.walnut} roughness={0.55} />
        </mesh>
      ))}
      {/* Warm wood lower wainscot & muted teal acoustic panels on East wall */}
      {[-7.5, -2.5, 2.5, 7.5].map((z, idx) => (
        <group key={`east-bay-${z}`} position={[8.78, 0, z]}>
          <mesh position={[0, 0.65, 0]} receiveShadow>
            <boxGeometry args={[0.06, 1.15, 4.4]} />
            <meshStandardMaterial map={wallWood} roughness={0.55} />
          </mesh>
          {idx % 2 === 1 && (
            <mesh position={[0, 2.75, 0]} receiveShadow>
              <boxGeometry args={[0.06, 2.4, 3.8]} />
              <meshStandardMaterial color={theme.panel} roughness={0.92} />
            </mesh>
          )}
        </group>
      ))}

      {/* WEST GLASS CURTAIN WALL (x = -8.9) allowing natural daylight */}
      {/* Low knee wall sill */}
      <mesh position={[-8.9, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.56, 22.6]} />
        <meshStandardMaterial color={palette.softPlaster} roughness={0.8} />
      </mesh>
      {/* Window sill cap */}
      <mesh position={[-8.85, 0.66, 0]} receiveShadow>
        <boxGeometry args={[0.42, 0.06, 22.6]} />
        <meshStandardMaterial color={palette.walnut} roughness={0.48} />
      </mesh>
      {/* Header beam above glass */}
      <mesh position={[-8.9, 4.65, 0]} castShadow>
        <boxGeometry args={[0.36, 0.7, 22.6]} />
        <meshStandardMaterial color={palette.offWhite} roughness={0.82} />
      </mesh>
      {/* Structural charcoal & wood window mullions */}
      {[-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5].map((z) => (
        <mesh key={`west-mullion-${z}`} position={[-8.88, 2.65, z]} castShadow>
          <boxGeometry args={[0.24, 4.0, 0.16]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.35} />
        </mesh>
      ))}
      {/* Horizontal transom bar */}
      <mesh position={[-8.88, 3.35, 0]}>
        <boxGeometry args={[0.14, 0.08, 21.2]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.35} />
      </mesh>
      {/* Large architectural glass panes with subtle reflections */}
      <mesh position={[-8.88, 2.5, 0]}>
        <boxGeometry args={[0.04, 3.65, 21.0]} />
        <meshStandardMaterial
          color="#d8eef2"
          transparent
          opacity={0.22}
          roughness={0.08}
          metalness={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* EXTERIOR CAMPUS COURTYARD BACKDROP (visible through West glass windows) */}
      <group position={[-13.5, 0, 0]}>
        {/* Sunlit outdoor sky backdrop */}
        <mesh position={[-5.5, 4.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[36, 16]} />
          <meshBasicMaterial color="#c9e2ec" />
        </mesh>
        {/* Exterior sunlit lawn & stone terrace */}
        <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12, 32]} />
          <meshStandardMaterial color="#8fa87e" roughness={0.95} />
        </mesh>
        <mesh position={[2.8, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.5, 26]} />
          <meshStandardMaterial color="#d4cab8" roughness={0.85} />
        </mesh>
        {/* Stylized campus trees outside window */}
        {[-7, -1.5, 4, 8.5].map((tz, i) => (
          <group key={`ext-tree-${tz}`} position={[-1.2 - (i % 2) * 1.4, 0, tz]}>
            <mesh position={[0, 1.4, 0]}>
              <cylinderGeometry args={[0.16, 0.22, 2.8, 8]} />
              <meshStandardMaterial color="#5d4634" roughness={0.9} />
            </mesh>
            <mesh position={[0, 3.2, 0]}>
              <dodecahedronGeometry args={[1.35, 1]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#5c8258' : '#6c9164'} roughness={0.88} />
            </mesh>
          </group>
        ))}
      </group>

      {/* REAR WALL WITH GLASS PARTITION & DOUBLE DOORS (z = +11.3) */}
      {/* Solid side walls flanking glass partition */}
      {[-6.6, 6.6].map((x) => (
        <mesh key={`rear-wall-${x}`} position={[x, 2.5, 11.35]} receiveShadow>
          <boxGeometry args={[5.0, 5.0, 0.3]} />
          <meshStandardMaterial color={palette.softPlaster} roughness={0.84} />
        </mesh>
      ))}
      {/* Header above rear glass partition */}
      <mesh position={[0, 4.35, 11.35]}>
        <boxGeometry args={[8.4, 1.3, 0.3]} />
        <meshStandardMaterial color={palette.offWhite} roughness={0.82} />
      </mesh>
      {/* Glass partition sidelights */}
      {[-2.8, 2.8].map((x) => (
        <group key={`rear-glass-${x}`} position={[x, 1.9, 11.25]}>
          <mesh>
            <boxGeometry args={[2.5, 3.5, 0.04]} />
            <meshStandardMaterial color="#d8eef2" transparent opacity={0.22} roughness={0.08} metalness={0.18} depthWrite={false} />
          </mesh>
          <mesh position={[0, 1.75, 0]}>
            <boxGeometry args={[2.6, 0.1, 0.14]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Double University Classroom Doors (centered at x = 0, z = 11.2, right behind roomExit) */}
      <group position={[0, 0.08, 11.22]}>
        {/* Door frame */}
        <mesh position={[-1.45, 1.65, 0]}>
          <boxGeometry args={[0.14, 3.3, 0.22]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[1.45, 1.65, 0]}>
          <boxGeometry args={[0.14, 3.3, 0.22]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 3.32, 0]}>
          <boxGeometry args={[3.04, 0.14, 0.22]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.35} />
        </mesh>
        {/* Left & Right Wood Doors with vision glass & brushed steel handles */}
        {[-0.68, 0.68].map((dx) => (
          <group key={`door-${dx}`} position={[dx, 1.62, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.32, 3.18, 0.08]} />
              <meshStandardMaterial map={wallWood} roughness={0.48} />
            </mesh>
            {/* Vision glass panel */}
            <mesh position={[dx > 0 ? -0.32 : 0.32, 0.25, 0]}>
              <boxGeometry args={[0.26, 1.6, 0.09]} />
              <meshStandardMaterial color="#cfe4ea" transparent opacity={0.32} roughness={0.1} metalness={0.2} />
            </mesh>
            {/* Brushed steel vertical pull handle */}
            <mesh position={[dx > 0 ? -0.48 : 0.48, -0.05, -0.08]}>
              <cylinderGeometry args={[0.022, 0.022, 0.72, 12]} />
              <meshStandardMaterial color="#c8cfd6" roughness={0.25} metalness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Entrance threshold mat at roomExit (0, 0.08, 10.6) */}
      <mesh position={[0, 0.088, 10.55]} receiveShadow>
        <boxGeometry args={[3.1, 0.015, 1.15]} />
        <meshStandardMaterial color={theme.threshold} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.092, 10.02]}>
        <boxGeometry args={[3.1, 0.018, 0.05]} />
        <meshStandardMaterial color={palette.brass} roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  )
}
