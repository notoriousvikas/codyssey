const keys: Record<string, readonly [number, number]> = {
  w: [0, -1], ArrowUp: [0, -1], s: [0, 1], ArrowDown: [0, 1],
  a: [-1, 0], ArrowLeft: [-1, 0], d: [1, 0], ArrowRight: [1, 0],
}

const held = new Set<string>()
let touch: readonly [number, number] = [0, 0]
let jumpQueued = false
let touchSprint = false
let touchCrouch = false

export function setTouchInput(x: number, z: number) { touch = [x, z] }
export function queueJump() { jumpQueued = true }
export function setTouchStance(kind: 'sprint' | 'crouch', active: boolean) {
  if (kind === 'sprint') touchSprint = active
  else touchCrouch = active
}
export function readMovement() {
  const jump = jumpQueued
  jumpQueued = false
  return { jump, sprint: held.has('Shift') || touchSprint, crouch: held.has('Control') || held.has('c') || touchCrouch }
}

export function clearWalkInput() { held.clear(); setTouchInput(0, 0); jumpQueued = false; touchSprint = false; touchCrouch = false }

export function bindWalkInput() {
  const key = (event: KeyboardEvent) => event.key.length === 1 ? event.key.toLowerCase() : event.key
  function down(event: KeyboardEvent) {
    const target = event.target
    if (target instanceof HTMLElement && target.closest('input, select, textarea, button, [contenteditable], dialog')) return
    const input = key(event)
    if (event.metaKey || event.altKey || (!keys[input] && !['Shift', 'Control', 'c', ' '].includes(input))) return
    event.preventDefault()
    if (input === ' ' && !event.repeat) queueJump()
    else if (input !== ' ') held.add(input)
  }
  function up(event: KeyboardEvent) { held.delete(key(event)) }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', clearWalkInput)
  document.addEventListener('visibilitychange', clearWalkInput)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', clearWalkInput)
    document.removeEventListener('visibilitychange', clearWalkInput)
    clearWalkInput()
  }
}

export function walkDirection(): readonly [number, number] {
  let [x, z] = touch
  for (const key of held) {
    const direction = keys[key]
    if (direction) { x += direction[0]; z += direction[1] }
  }
  const length = Math.max(1, Math.hypot(x, z))
  return [x / length, z / length]
}
