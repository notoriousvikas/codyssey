import { useEffect, useEffectEvent } from 'react'
import { clearWalkInput } from './walkInput'
import { requestViewLock, unlockView } from './lookInput'

export function useFreeLook(canvas: HTMLCanvasElement, paused: boolean,
  onLook: (dx: number, dy: number, touch: boolean) => void, onLock: (locked: boolean) => void,
  onActivate: () => void) {
  const look = useEffectEvent(onLook)
  const lock = useEffectEvent(onLock)
  const activate = useEffectEvent(onActivate)

  useEffect(() => {
    if (paused) { unlockView(); clearWalkInput(); return }
    let pointer: { id: number; x: number; y: number; distance: number; type: string } | undefined
    function start(event: PointerEvent) {
      if (document.pointerLockElement === canvas || pointer || event.button !== 0) return
      if (event.pointerType === 'touch' && event.clientX < canvas.getBoundingClientRect().left + canvas.clientWidth * 0.42) return
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0, type: event.pointerType }
      canvas.setPointerCapture?.(event.pointerId)
    }
    function drag(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return
      const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y
      pointer.distance += Math.abs(dx) + Math.abs(dy)
      if (pointer.distance > 2) look(dx, dy, pointer.type === 'touch')
      pointer.x = event.clientX
      pointer.y = event.clientY
    }
    function end(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return
      if (event.type === 'pointerup' && pointer.type === 'mouse' && pointer.distance < 4) requestViewLock(canvas)
      pointer = undefined
    }
    function mouse(event: MouseEvent) {
      if (document.pointerLockElement === canvas) look(event.movementX, event.movementY, false)
    }
    function press(event: MouseEvent) {
      if (document.pointerLockElement === canvas && event.button === 0) activate()
    }
    function changed() {
      const captured = document.pointerLockElement === canvas
      canvas.dataset.pointerLocked = String(captured)
      lock(captured)
      if (!captured) clearWalkInput()
    }
    function wipe() { pointer = undefined; clearWalkInput(); unlockView() }
    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointermove', drag)
    canvas.addEventListener('pointerup', end)
    canvas.addEventListener('pointercancel', end)
    canvas.addEventListener('lostpointercapture', end)
    canvas.addEventListener('mousedown', press)
    document.addEventListener('mousemove', mouse)
    document.addEventListener('pointerlockchange', changed)
    document.addEventListener('visibilitychange', wipe)
    window.addEventListener('blur', wipe)
    return () => {
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', drag)
      canvas.removeEventListener('pointerup', end)
      canvas.removeEventListener('pointercancel', end)
      canvas.removeEventListener('lostpointercapture', end)
      canvas.removeEventListener('mousedown', press)
      document.removeEventListener('mousemove', mouse)
      document.removeEventListener('pointerlockchange', changed)
      document.removeEventListener('visibilitychange', wipe)
      window.removeEventListener('blur', wipe)
      wipe()
      changed()
    }
  }, [canvas, paused])
}
