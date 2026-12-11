import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { palette } from './ClassroomArchitecture'

function createLeaderboardTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 680
  const ctx = canvas.getContext('2d')
  if (ctx) {
    // Rich dark obsidian & gold championship card
    const bg = ctx.createLinearGradient(0, 0, 0, 680)
    bg.addColorStop(0, '#18141c')
    bg.addColorStop(1, '#11181e')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 680)

    // Gold outer border
    ctx.strokeStyle = '#e5b84b'
    ctx.lineWidth = 6
    ctx.strokeRect(10, 10, 492, 660)

    // Header banner
    ctx.fillStyle = '#8c2323'
    ctx.fillRect(16, 16, 480, 96)
    ctx.fillStyle = '#e5b84b'
    ctx.fillRect(16, 110, 480, 4)

    ctx.fillStyle = '#fff5d6'
    ctx.font = '800 24px Segoe UI, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('WRESTLEMANIA CODING', 256, 52)
    ctx.fillStyle = '#f5d278'
    ctx.font = '700 16px Segoe UI, system-ui, sans-serif'
    ctx.fillText("PREVIOUS WEEK'S CHAMPIONS", 256, 86)

    const champions = [
      { rank: '1', name: 'LENA V.', title: 'WEEKLY CHAMPION · GOLD BELT', score: '2,480 XP', gold: true },
      { rank: '2', name: 'ARJUN K.', title: 'SPEED DEBUGGER', score: '2,310 XP', gold: false },
      { rank: '3', name: 'MAYA R.', title: 'DSA TITAN', score: '2,190 XP', gold: false },
      { rank: '4', name: 'KAI T.', title: 'CLEAN ARCHITECTURE', score: '2,045 XP', gold: false },
      { rank: '5', name: 'ZARA M.', title: 'ZERO-BUG STREAK', score: '1,920 XP', gold: false },
    ]

    champions.forEach((entry, idx) => {
      const y = 142 + idx * 96
      ctx.fillStyle = entry.gold ? '#352916' : '#1b242c'
      ctx.strokeStyle = entry.gold ? '#e5b84b' : '#394854'
      ctx.lineWidth = entry.gold ? 2.5 : 1.5
      ctx.beginPath()
      ctx.roundRect(28, y, 456, 78, 10)
      ctx.fill()
      ctx.stroke()

      // Rank badge
      ctx.fillStyle = entry.gold ? '#e5b84b' : '#35434f'
      ctx.beginPath()
      ctx.roundRect(44, y + 17, 44, 44, 8)
      ctx.fill()
      ctx.fillStyle = entry.gold ? '#1a140c' : '#e6e1d6'
      ctx.font = '800 20px Segoe UI, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`#${entry.rank}`, 66, y + 46)

      // Name & title
      ctx.textAlign = 'left'
      ctx.fillStyle = entry.gold ? '#ffe494' : '#f2efe9'
      ctx.font = '700 20px Segoe UI, sans-serif'
      ctx.fillText(entry.name, 104, y + 36)
      ctx.fillStyle = entry.gold ? '#dfb761' : '#8ea2ad'
      ctx.font = '600 13px Segoe UI, sans-serif'
      ctx.fillText(entry.title, 104, y + 58)

      // Score
      ctx.textAlign = 'right'
      ctx.fillStyle = entry.gold ? '#ffe494' : '#59c7ca'
      ctx.font = '700 18px Consolas, monospace'
      ctx.fillText(entry.score, 466, y + 46)
    })

    ctx.textAlign = 'center'
    ctx.fillStyle = '#9db0b8'
    ctx.font = '600 14px Segoe UI, sans-serif'
    ctx.fillText('NEXT TITLE MATCH STARTS TONIGHT · ENTER THE RING', 256, 646)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function createWrestleBannerTexture(headline: string, subline: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 640, 192)
    grad.addColorStop(0, '#2b0d12')
    grad.addColorStop(0.5, '#59161e')
    grad.addColorStop(1, '#2b0d12')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 640, 192)

    ctx.strokeStyle = '#e5b84b'
    ctx.lineWidth = 6
    ctx.strokeRect(6, 6, 628, 180)

    ctx.fillStyle = '#ffe28a'
    ctx.font = '900 38px Segoe UI, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(headline, 320, 88)

    ctx.fillStyle = '#f4ede0'
    ctx.font = '700 20px Segoe UI, system-ui, sans-serif'
    ctx.fillText(subline, 320, 138)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function WrestleManiaArenaProps() {
  const leaderboardTex = useMemo(() => createLeaderboardTexture(), [])
  const jumbotronTex = useMemo(
    () => createWrestleBannerTexture('WRESTLEMANIA CODING', 'MAIN EVENT · CODE FOR THE CHAMPIONSHIP BELT'),
    [],
  )
  const promoTex = useMemo(
    () => createWrestleBannerTexture('ROAD TO WRESTLEMANIA', 'BEAT THE CLOCK · DEFEAT THE BUGS'),
    [],
  )

  useEffect(() => () => {
    leaderboardTex.dispose()
    jumbotronTex.dispose()
    promoTex.dispose()
  }, [leaderboardTex, jumbotronTex, promoTex])

  return (
    <group name="wrestlemania-arena-props">
      {/* Overhead WrestleMania Coding Jumbotron */}
      <group position={[0, 4.1, 0.5]}>
        <mesh castShadow>
          <boxGeometry args={[4.4, 1.35, 2.2]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Front & Back Jumbotron screens */}
        <mesh position={[0, 0, 1.11]}>
          <planeGeometry args={[4.15, 1.15]} />
          <meshStandardMaterial map={jumbotronTex} emissive="#3d1418" emissiveMap={jumbotronTex} emissiveIntensity={0.75} />
        </mesh>
        <mesh position={[0, 0, -1.11]} rotation-y={Math.PI}>
          <planeGeometry args={[4.15, 1.15]} />
          <meshStandardMaterial map={jumbotronTex} emissive="#3d1418" emissiveMap={jumbotronTex} emissiveIntensity={0.75} />
        </mesh>
      </group>

      {/* Center Coding Ring Corner Turnbuckles & Side Ropes (open aisle along x = 0 so walking is unobstructed) */}
      {[-2.95, 2.95].map((rx) => (
        <group key={`ring-side-${rx}`}>
          {[-2.0, 3.0].map((rz) => (
            <group key={`post-${rz}`} position={[rx, 0.08, rz]}>
              <mesh position={[0, 0.68, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.11, 1.36, 14]} />
                <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.7} />
              </mesh>
              <mesh position={[0, 1.38, 0]}>
                <sphereGeometry args={[0.12, 12, 12]} />
                <meshStandardMaterial color="#b52b2b" roughness={0.35} />
              </mesh>
            </group>
          ))}
          {/* Triple WrestleMania Ring Ropes along left & right sides */}
          {[0.52, 0.86, 1.2].map((ry, idx) => (
            <mesh key={`rope-${ry}`} position={[rx, 0.08 + ry, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 5.0, 10]} />
              <meshStandardMaterial
                color={idx === 1 ? '#e5b84b' : '#b52b2b'}
                emissive={idx === 1 ? '#614612' : '#4a1010'}
                emissiveIntensity={0.45}
                roughness={0.4}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Nearby Pretty Weekly Champions Leaderboard (right beside the stage/aisle, facing the player) */}
      <group position={[3.35, 0.08, -4.2]} rotation-y={-0.38}>
        {/* Pedestal base */}
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.15, 0.24, 0.56]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.4} />
        </mesh>
        {/* Championship Gold Trim */}
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[2.08, 0.04, 0.5]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.75} />
        </mesh>
        {/* Leaderboard frame */}
        <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.98, 2.58, 0.16]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Illuminated Leaderboard Screen */}
        <mesh position={[0, 1.55, 0.086]}>
          <planeGeometry args={[1.84, 2.44]} />
          <meshStandardMaterial
            map={leaderboardTex}
            emissive="#1c1824"
            emissiveMap={leaderboardTex}
            emissiveIntensity={0.68}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* WrestleMania Promo Banner on Rear Balcony / Entrance */}
      <mesh position={[0, 3.85, 11.08]} rotation-y={Math.PI}>
        <planeGeometry args={[5.4, 1.4]} />
        <meshStandardMaterial map={promoTex} emissive="#2b0d12" emissiveMap={promoTex} emissiveIntensity={0.5} />
      </mesh>

      {/* Dramatic Golden & Crimson Arena Spotlights */}
      <pointLight color="#ffcf70" intensity={8} distance={14} decay={2} position={[0, 4.3, 0.5]} />
      <pointLight color="#e04f4f" intensity={4.5} distance={12} decay={2} position={[3.35, 3.2, -3.5]} />
    </group>
  )
}
