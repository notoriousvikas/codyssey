import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { campus } from '../config/campus'
import type { DistrictId, Point3 } from '../config/types'
import { nearbyAction, roomSpawn, type Action, type ObjectiveId, type SceneId, type StationId } from './districtScenes'
import { useCampusStore } from '../../state/useCampusStore'

const questKey = 'codyssey.exploration.v1'
function readQuest(): ObjectiveId[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(questKey) ?? '[]')
    const allowed = new Set(['guide', 'plaza', 'learn', 'teacher', 'practice', 'student', 'compete'])
    return Array.isArray(data) ? [...new Set(data.filter((id): id is ObjectiveId => allowed.has(id)))] : []
  } catch { return [] }
}

export function useCampusGame(focus: RefObject<HTMLDivElement | null>) {
  const [walk, setWalk] = useState<{ start: Point3; attempt: number; arrival: boolean } | null>(
    { start: campus.spawn.position, attempt: 0, arrival: true },
  )
  const [scene, setScene] = useState<SceneId>('campus')
  const [action, setAction] = useState<Action>()
  const [activity, setActivity] = useState<StationId>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(readQuest)
  const transition = useRef(false)
  const position = useRef<Point3>(campus.spawn.position)
  const exterior = useRef<Point3>(campus.spawn.position)
  const serial = useRef(0)

  useEffect(() => {
    try { localStorage.setItem(questKey, JSON.stringify(progress)) } catch { /* Storage can be unavailable. */ }
  }, [progress])

  const record = useCallback((id: ObjectiveId) => {
    setProgress((current) => current.includes(id) ? current : [...current, id])
  }, [])

  function start(point: Point3) {
    position.current = point
    setAction(undefined)
    setWalk({ start: point, attempt: ++serial.current, arrival: false })
    focus.current?.focus()
  }

  const onPosition = useCallback((point: Point3, targeted = true) => {
    position.current = point
    useCampusStore.setState({ mapPlayer: { position: point, scene } })
    const next = targeted ? nearbyAction(scene, point) : undefined
    setAction((current) => current?.label === next?.label ? current : next)
    if (scene === 'campus' && Math.hypot(point[0], point[2]) <= campus.plaza.radius) record('plaza')
  }, [scene, record])

  async function enter(district: DistrictId) {
    transition.current = true
    setLoading(true)
    setError('')
    exterior.current = position.current
    try {
      await import('../scene/DistrictRoom')
      setScene(district)
      start(roomSpawn)
      if (district !== 'teach') record(district)
    } catch {
      setError('The district could not load. You are still on campus.')
    } finally {
      transition.current = false
      setLoading(false)
    }
  }

  function interact() {
    if (!action || transition.current || activity) return
    if (action.id === 'entry') void enter(action.district)
    if (action.id === 'exit') { setScene('campus'); start(exterior.current) }
    if (action.id === 'talk') {
      setActivity(action.station)
      if (action.station === 'guide' || action.station === 'teacher' || action.station === 'student') record(action.station)
    }
  }

  function closeActivity() { setActivity(undefined); focus.current?.focus() }

  return { walk, scene, action, activity, loading, error, progress,
    start, onPosition, interact, closeActivity, inspect: () => {
      setWalk(null)
      useCampusStore.setState({ mapPlayer: null })
    } }
}
