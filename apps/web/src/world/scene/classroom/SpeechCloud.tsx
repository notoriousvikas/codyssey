import { Billboard } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, 4)
}

function createComicCloudTexture(text: string, speaking: boolean): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 280
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 640, 280)

    // Soft drop shadow
    ctx.fillStyle = 'rgba(18, 24, 30, 0.24)'
    ctx.beginPath()
    ctx.roundRect(26, 22, 592, 198, 44)
    ctx.fill()

    // Comic cloud body
    ctx.fillStyle = '#fbf9f4'
    ctx.strokeStyle = speaking ? '#7c5ca8' : '#262b30'
    ctx.lineWidth = speaking ? 6 : 4.5
    ctx.beginPath()
    ctx.roundRect(20, 14, 594, 198, 44)
    ctx.fill()
    ctx.stroke()

    // Cloud puffs along top edge for comic cloud silhouette
    const puffs = [
      [110, 20, 26],
      [210, 14, 30],
      [330, 12, 32],
      [445, 16, 28],
      [535, 22, 24],
    ] as const
    for (const [px, py, pr] of puffs) {
      ctx.fillStyle = '#fbf9f4'
      ctx.beginPath()
      ctx.arc(px, py, pr, Math.PI, 0)
      ctx.fill()
    }

    // Comic pointer tail pointing down toward Sora
    ctx.fillStyle = '#fbf9f4'
    ctx.beginPath()
    ctx.moveTo(286, 210)
    ctx.lineTo(318, 264)
    ctx.lineTo(348, 210)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = speaking ? '#7c5ca8' : '#262b30'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.moveTo(286, 211)
    ctx.lineTo(318, 264)
    ctx.lineTo(348, 211)
    ctx.stroke()

    // AI Student header pill
    ctx.fillStyle = '#574a6e'
    ctx.beginPath()
    ctx.roundRect(44, 32, 188, 30, 15)
    ctx.fill()
    ctx.fillStyle = '#f6f2fa'
    ctx.font = '700 15px Segoe UI, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(speaking ? 'SORA · AI SPEAKING' : 'SORA · AI STUDENT', 138, 47)

    // Spoken text
    ctx.fillStyle = '#1e242a'
    ctx.font = '600 25px Segoe UI, system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    const lines = wrapText(ctx, text, 540)
    lines.forEach((line, idx) => {
      ctx.fillText(line, 44, 78 + idx * 32)
    })
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function SpeechCloud({ position, text, speaking = false }: {
  position: [number, number, number]
  text: string
  speaking?: boolean
}) {
  const texture = useMemo(() => createComicCloudTexture(text, speaking), [text, speaking])

  useEffect(() => () => {
    texture.dispose()
  }, [texture])

  return (
    <Billboard position={position}>
      <mesh renderOrder={4}>
        <planeGeometry args={[2.35, 1.03]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </Billboard>
  )
}
