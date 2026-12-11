import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return [canvas, canvas.getContext('2d')]
}

export function createWoodTexture(
  baseHex: string,
  grainHex: string,
  plankHex: string,
  repeatX = 1,
  repeatY = 1,
  planks = 6,
): CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = baseHex
    ctx.fillRect(0, 0, 512, 512)

    const plankW = 512 / planks
    for (let p = 0; p < planks; p++) {
      const x = p * plankW
      // Subtle per-plank tone variation
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)'
      ctx.fillRect(x, 0, plankW, 512)

      // Wood grain streaks
      ctx.strokeStyle = grainHex
      ctx.lineWidth = 1.2
      for (let i = 0; i < 18; i++) {
        const gx = x + ((i * 29 + p * 17) % Math.max(8, plankW - 4)) + 2
        ctx.globalAlpha = 0.14 + ((i % 4) * 0.05)
        ctx.beginPath()
        ctx.moveTo(gx, 0)
        ctx.bezierCurveTo(
          gx + Math.sin(i + p) * 4, 170,
          gx - Math.cos(i + p) * 4, 340,
          gx + ((i % 3) - 1) * 2, 512,
        )
        ctx.stroke()
      }
      ctx.globalAlpha = 1

      // Plank seam
      if (planks > 1) {
        ctx.fillStyle = plankHex
        ctx.fillRect(x, 0, 1.5, 512)
      }
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.needsUpdate = true
  return tex
}

export type RoomBoardVariant = 'learn' | 'practice' | 'teach' | 'compete'

export function createRoomBoardTexture(variant: RoomBoardVariant = 'learn', customText?: string): CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 448)
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 1024, 448)
    bg.addColorStop(0, '#121d24')
    bg.addColorStop(1, '#182830')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 448)

    const accentByVariant: Record<RoomBoardVariant, { primary: string; secondary: string; title: string; badge: string }> = {
      learn: {
        primary: '#4a8286',
        secondary: '#dfb761',
        title: 'CS 101 · ARRAYS, ZERO-BASED INDEXING & ITERATION',
        badge: 'CODYSSEY LECTURE HALL',
      },
      practice: {
        primary: '#59c7ca',
        secondary: '#dfb761',
        title: 'LAB 201 · RUNTIME TRACE & DEBUGGING WORKBENCH',
        badge: 'SYSTEMS & DEBUGGING LAB',
      },
      teach: {
        primary: '#b398d8',
        secondary: '#79b8bc',
        title: 'STUDIO 301 · REVERSE CLASSROOM & EXPLANATION',
        badge: 'PEER TEACHING STUDIO',
      },
      compete: {
        primary: '#e5b84b',
        secondary: '#ff6b6b',
        title: 'WRESTLEMANIA CODING · CHAMPIONSHIP MAIN EVENT',
        badge: 'DEFENDING CHAMP: LENA V.',
      },
    }
    const theme = accentByVariant[variant]

    // Top bar
    ctx.fillStyle = '#1e323c'
    ctx.fillRect(0, 0, 1024, 54)
    ctx.fillStyle = theme.primary
    ctx.fillRect(0, 52, 1024, 2)

    ctx.fillStyle = '#f2efe9'
    ctx.font = '600 20px Segoe UI, system-ui, sans-serif'
    ctx.fillText(theme.title, 32, 34)

    ctx.fillStyle = theme.secondary
    ctx.font = '600 16px Segoe UI, system-ui, sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(theme.badge, 992, 33)
    ctx.textAlign = 'left'

    // Left card
    ctx.fillStyle = '#16232b'
    ctx.strokeStyle = '#314c57'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(36, 82, 430, 326, 12)
    ctx.fill()
    ctx.stroke()

    // Right card
    ctx.fillStyle = '#16232b'
    ctx.strokeStyle = '#314c57'
    ctx.beginPath()
    ctx.roundRect(496, 82, 492, 326, 12)
    ctx.fill()
    ctx.stroke()

    if (customText && customText.trim()) {
      ctx.fillStyle = '#16232b'
      ctx.strokeStyle = theme.primary
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(36, 82, 952, 326, 12)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = theme.secondary
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('LIVE BOARD NOTES · USER EDITED', 58, 114)

      const rawLines = customText.split(/\r?\n/)
      const wrapped: string[] = []
      ctx.font = '500 22px Consolas, monospace'
      for (const raw of rawLines) {
        if (!raw.trim()) {
          wrapped.push('')
          continue
        }
        const words = raw.split(' ')
        let current = ''
        for (const word of words) {
          const candidate = current ? `${current} ${word}` : word
          if (ctx.measureText(candidate).width <= 900) {
            current = candidate
          } else {
            if (current) wrapped.push(current)
            current = word
          }
        }
        if (current) wrapped.push(current)
      }
      wrapped.slice(0, 8).forEach((line, i) => {
        ctx.fillStyle = '#f2efe9'
        ctx.fillText(line, 58, 156 + i * 32)
      })
    } else if (variant === 'learn') {
      ctx.fillStyle = '#79b8bc'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('PYTHON EXAMPLE · LIST TRAVERSAL', 58, 114)

      const lines: readonly [string, string][] = [
        ['scores = [84, 91, 76, 95, 88]', '#e6e1d6'],
        ['', '#e6e1d6'],
        ['for idx in range(len(scores)):', '#dfb761'],
        ['    value = scores[idx]', '#9ad1d4'],
        ['    print(f"[{idx}] -> {value}")', '#9ad1d4'],
        ['', '#e6e1d6'],
        ['# Bounds: 0 <= idx < len(scores)', '#8399a3'],
      ]
      ctx.font = '500 18px Consolas, monospace'
      lines.forEach(([text, color], i) => {
        ctx.fillStyle = color
        ctx.fillText(text, 58, 156 + i * 32)
      })

      ctx.fillStyle = '#dfb761'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('MEMORY LAYOUT · CONTIGUOUS SLOTS', 520, 114)

      const values = [84, 91, 76, 95, 88]
      values.forEach((val, idx) => {
        const bx = 524 + idx * 90
        const by = 165
        ctx.fillStyle = idx === 2 ? '#2d5659' : '#1d2f3a'
        ctx.strokeStyle = idx === 2 ? '#dfb761' : '#4a8286'
        ctx.lineWidth = idx === 2 ? 2.5 : 1.5
        ctx.beginPath()
        ctx.roundRect(bx, by, 78, 86, 8)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = '#f2efe9'
        ctx.font = '700 24px Segoe UI, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(String(val), bx + 39, by + 50)

        ctx.fillStyle = '#9ad1d4'
        ctx.font = '600 15px Consolas, monospace'
        ctx.fillText(`[${idx}]`, bx + 39, by + 112)
      })

      ctx.textAlign = 'left'
      ctx.fillStyle = '#c5d3d8'
      ctx.font = '400 16px Segoe UI, sans-serif'
      ctx.fillText('O(1) Direct Offset:  address = base + index * stride', 524, 344)
      ctx.fillStyle = '#79b8bc'
      ctx.fillText('Active Pointer -> index [2]  (value = 76)', 524, 376)
    } else if (variant === 'practice') {
      ctx.fillStyle = '#59c7ca'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('FAULT ISOLATION · OFF-BY-ONE', 58, 114)
      const lines: readonly [string, string][] = [
        ['def last_item(items):', '#dfb761'],
        ['    # Bug: len(items) out of range', '#e07a68'],
        ['    return items[len(items)]', '#e07a68'],
        ['', '#e6e1d6'],
        ['# Fix: valid tail index is -1', '#9ad1d4'],
        ['    return items[len(items) - 1]', '#59c7ca'],
      ]
      ctx.font = '500 17px Consolas, monospace'
      lines.forEach(([text, color], i) => {
        ctx.fillStyle = color
        ctx.fillText(text, 58, 158 + i * 36)
      })

      ctx.fillStyle = '#dfb761'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('TEST SUITE & AST DIAGNOSTICS', 520, 114)
      const checks: readonly [string, string][] = [
        ['[PASS] Empty guard check', '#59c7ca'],
        ['[PASS] Single-element list', '#59c7ca'],
        ['[FAIL] Upper bound: IndexError', '#e07a68'],
        ['[HINT] Compare 0-based length vs max index', '#dfb761'],
      ]
      ctx.font = '500 17px Consolas, monospace'
      checks.forEach(([label, color], i) => {
        ctx.fillStyle = color
        ctx.fillText(label, 520, 166 + i * 48)
      })
    } else if (variant === 'teach') {
      ctx.fillStyle = '#b398d8'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('STUDENT MISCONCEPTION · SORA', 58, 114)
      const lines: readonly [string, string][] = [
        ['"If a list has 4 items, index 4', '#e6e1d6'],
        [' should return the 4th item."', '#e6e1d6'],
        ['', '#e6e1d6'],
        ['Root Cause:', '#dfb761'],
        ['  Counting starts at 0, not 1.', '#b398d8'],
        ['  Valid indices: 0, 1, 2, 3.', '#9ad1d4'],
      ]
      ctx.font = '500 18px Segoe UI, sans-serif'
      lines.forEach(([text, color], i) => {
        ctx.fillStyle = color
        ctx.fillText(text, 58, 160 + i * 34)
      })

      ctx.fillStyle = '#79b8bc'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('EXPLANATION RUBRIC', 520, 114)
      const steps = ['1. Identify off-by-one cause', '2. Explain 0-based offset', '3. Patch & verify example', '4. Answer follow-up']
      steps.forEach((step, i) => {
        ctx.fillStyle = '#20323c'
        ctx.beginPath()
        ctx.roundRect(520, 146 + i * 58, 440, 44, 8)
        ctx.fill()
        ctx.fillStyle = '#f2efe9'
        ctx.font = '500 17px Segoe UI, sans-serif'
        ctx.fillText(step, 540, 174 + i * 58)
      })
    } else {
      ctx.fillStyle = '#eba65c'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('ACTIVE ARENA SPECIFICATION', 58, 114)
      const lines: readonly [string, string][] = [
        ['Task: Deterministic Sliding Window', '#e6e1d6'],
        ['Constraints: O(n) time, O(1) space', '#9ad1d4'],
        ['Hidden Fixtures: 12 server tests', '#eba65c'],
        ['Verification: Isolated AST Runner', '#79b8bc'],
      ]
      ctx.font = '500 18px Segoe UI, sans-serif'
      lines.forEach(([text, color], i) => {
        ctx.fillStyle = color
        ctx.fillText(text, 58, 164 + i * 44)
      })

      ctx.fillStyle = '#59c7ca'
      ctx.font = '600 15px Segoe UI, sans-serif'
      ctx.fillText('SERVER TELEMETRY', 520, 114)
      const stats = ['MODE: TIMED INDEPENDENT VARIANT', 'HINTS: DISABLED IN ARENA', 'SCORING: SERVER-OWNED']
      stats.forEach((st, i) => {
        ctx.fillStyle = '#1f2e38'
        ctx.beginPath()
        ctx.roundRect(520, 152 + i * 66, 440, 48, 8)
        ctx.fill()
        ctx.fillStyle = '#f2efe9'
        ctx.font = '600 16px Consolas, monospace'
        ctx.fillText(st, 540, 182 + i * 66)
      })
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createSmartboardTexture(): CanvasTexture {
  return createRoomBoardTexture('learn')
}

export function createClockTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  if (ctx) {
    ctx.fillStyle = '#f2efe9'
    ctx.beginPath()
    ctx.arc(128, 128, 122, 0, Math.PI * 2)
    ctx.fill()

    // Outer ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2
      const inner = i % 3 === 0 ? 92 : 102
      ctx.strokeStyle = i % 3 === 0 ? '#2a2f35' : '#6c747e'
      ctx.lineWidth = i % 3 === 0 ? 4 : 2
      ctx.beginPath()
      ctx.moveTo(128 + Math.cos(a) * inner, 128 + Math.sin(a) * inner)
      ctx.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112)
      ctx.stroke()
    }

    // Hour hand (10:10)
    ctx.strokeStyle = '#2a2f35'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(128, 128)
    ctx.lineTo(128 - 46, 128 - 32)
    ctx.stroke()

    // Minute hand
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(128, 128)
    ctx.lineTo(128 + 64, 128 - 42)
    ctx.stroke()

    // Gold center cap
    ctx.fillStyle = '#c89b4b'
    ctx.beginPath()
    ctx.arc(128, 128, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createPosterTexture(title: string, subtitle: string, accent: string, variant: 'complexity' | 'architecture' | 'campus'): CanvasTexture {
  const [canvas, ctx] = makeCanvas(384, 512)
  if (ctx) {
    ctx.fillStyle = '#f4f0e8'
    ctx.fillRect(0, 0, 384, 512)

    // Header band
    ctx.fillStyle = '#243036'
    ctx.fillRect(28, 28, 328, 84)
    ctx.fillStyle = accent
    ctx.fillRect(28, 108, 328, 5)

    ctx.fillStyle = '#f4f0e8'
    ctx.font = '700 22px Segoe UI, sans-serif'
    ctx.fillText(title, 46, 66)
    ctx.fillStyle = '#b4c5c9'
    ctx.font = '500 14px Segoe UI, sans-serif'
    ctx.fillText(subtitle, 46, 92)

    // Diagram area
    ctx.strokeStyle = '#d3cdc0'
    ctx.lineWidth = 2
    ctx.strokeRect(28, 136, 328, 300)

    if (variant === 'complexity') {
      // Axes
      ctx.strokeStyle = '#363c44'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(64, 168)
      ctx.lineTo(64, 396)
      ctx.lineTo(324, 396)
      ctx.stroke()
      // O(1)
      ctx.strokeStyle = '#3b6e72'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(64, 368)
      ctx.lineTo(318, 368)
      ctx.stroke()
      // O(n log n)
      ctx.strokeStyle = '#c89b4b'
      ctx.beginPath()
      ctx.moveTo(64, 394)
      ctx.quadraticCurveTo(180, 340, 314, 210)
      ctx.stroke()
      // O(n^2)
      ctx.strokeStyle = '#9c4c42'
      ctx.beginPath()
      ctx.moveTo(64, 394)
      ctx.quadraticCurveTo(140, 350, 200, 174)
      ctx.stroke()
    } else if (variant === 'architecture') {
      const boxes = ['INPUT & AST', 'RUNTIME TRACE', 'HINT POLICY', 'MASTERY CHECK']
      boxes.forEach((label, i) => {
        const y = 160 + i * 68
        ctx.fillStyle = i % 2 === 0 ? '#3b6e72' : '#2a2f35'
        ctx.beginPath()
        ctx.roundRect(76, y, 232, 42, 6)
        ctx.fill()
        ctx.fillStyle = '#f4f0e8'
        ctx.font = '600 15px Segoe UI, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(label, 192, y + 26)
      })
      ctx.textAlign = 'left'
    } else {
      // Minimalist geometric arch / campus emblem
      ctx.strokeStyle = '#3b6e72'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(192, 286, 86, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = '#c89b4b'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(192, 286, 56, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#243036'
      ctx.beginPath()
      ctx.arc(192, 286, 18, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#5c646d'
    ctx.font = '500 13px Segoe UI, sans-serif'
    ctx.fillText('CODYSSEY UNIVERSITY · COMPUTING DEPT.', 28, 472)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createSignageTexture(code: string, title: string): CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160)
  if (ctx) {
    ctx.fillStyle = '#22282e'
    ctx.fillRect(0, 0, 512, 160)
    ctx.fillStyle = '#3b6e72'
    ctx.fillRect(0, 0, 14, 160)
    ctx.fillStyle = '#dfb761'
    ctx.fillRect(14, 0, 4, 160)

    ctx.fillStyle = '#dfb761'
    ctx.font = '700 28px Segoe UI, sans-serif'
    ctx.fillText(code, 42, 64)

    ctx.fillStyle = '#f2efe9'
    ctx.font = '500 22px Segoe UI, sans-serif'
    ctx.fillText(title, 42, 110)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createContactShadowTexture(): CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128)
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62)
    grad.addColorStop(0, 'rgba(14, 18, 22, 0.45)')
    grad.addColorStop(0.55, 'rgba(14, 18, 22, 0.18)')
    grad.addColorStop(1, 'rgba(14, 18, 22, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}
