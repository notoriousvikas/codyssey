import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { StationId } from '../../world/interactions/districtScenes'

const CampusGuideProfile = lazy(() => import('../../features/edu/components/CampusGuideProfile'))
const CampusMentorDialog = lazy(() => import('../../features/edu/components/CampusMentorDialog').then((m) => ({ default: m.CampusMentorDialog })))
const TempleClassroomPanel = lazy(() => import('../../features/edu/components/TempleClassroomPanel'))
const LabsWorkshopPanel = lazy(() => import('../../features/edu/components/LabsWorkshopPanel'))
const ReverseClassroomPanel = lazy(() => import('../../features/edu/components/ReverseClassroomPanel'))
const ArenaBattlePanel = lazy(() => import('../../features/edu/components/ArenaBattlePanel'))

const profiles = {
  guide: ['Hikari', 'Cross the Torii to reach Knowledge Plaza. From there, the bridges lead to the Classroom and Labs. The Reverse Classroom and Coding & Debugging Arena are on the south bank.'],
  teacher: ['Sensei', 'Welcome to the Classroom. Explore Python concepts or review your learning progress and CS/AI tracks.'],
  lab: ['Kaito', 'Welcome to the Labs. Pick a Backend, Frontend, Database, Full-Stack, or Python coding lab.'],
  student: ['Sora', 'Welcome to the Reverse Classroom. Teach Kabir a topic by voice or text—he will ask follow-up doubts and evaluate your session at the end.'],
  host: ['Ren', 'Welcome to the Coding & Debugging Arena. Take on AI Debugging Duels or DSA Coding Arena challenges.'],
} as const

export function ActivityDialog({
  station,
  skipGreeting = false,
  onClose,
}: {
  station: StationId
  skipGreeting?: boolean
  onClose: () => void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(skipGreeting ? 1 : 0)
  useEffect(() => { modal.current?.showModal() }, [])

  if (station === 'mentor') {
    return (
      <dialog
        ref={modal}
        aria-labelledby="activity-speaker"
        className="activity-dialog"
        style={{
          background: 'rgba(9, 14, 26, 0.92)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(56, 189, 248, 0.32)',
          color: '#e2e8f0',
          borderRadius: '16px',
          padding: '18px 20px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
        }}
        onCancel={(event) => { event.preventDefault(); onClose() }}
      >
        <Suspense fallback={<p className="edu-muted" role="status">Connecting to Astra…</p>}>
          <CampusMentorDialog onClose={onClose} />
        </Suspense>
      </dialog>
    )
  }

  const [speaker, greeting] = profiles[station]

  const wide = station === 'teacher' || station === 'lab' || station === 'student' || station === 'host'
  return (
    <dialog
      ref={modal}
      aria-labelledby="activity-speaker"
      className={wide && step > 0 ? 'activity-dialog learning-dialog' : 'activity-dialog'}
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <h2 id="activity-speaker">{speaker}</h2>
      <p>{greeting}</p>
      {step === 0 && <button type="button" onClick={() => setStep(1)}>Continue</button>}
      {step > 0 && (
        <Suspense fallback={<p className="edu-muted" role="status">Loading educational module…</p>}>
          {station === 'guide' && <CampusGuideProfile />}
          {station === 'teacher' && <TempleClassroomPanel />}
          {station === 'lab' && <LabsWorkshopPanel />}
          {station === 'student' && <ReverseClassroomPanel />}
          {station === 'host' && <ArenaBattlePanel />}
        </Suspense>
      )}
      <button type="button" onClick={onClose}>{step === 0 ? 'Skip and return' : 'Return to world'}</button>
    </dialog>
  )
}
