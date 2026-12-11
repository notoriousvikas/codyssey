import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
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
  const [fullScreen, setFullScreen] = useState(false)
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
  const dialogClass = [
    'activity-dialog',
    wide && step > 0 ? 'learning-dialog' : '',
    fullScreen ? 'activity-dialog-fullscreen' : '',
  ].filter(Boolean).join(' ')
  return (
    <dialog
      ref={modal}
      aria-labelledby="activity-speaker"
      className={dialogClass}
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <div className="edu-row-between" style={{ marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h2 id="activity-speaker" style={{ margin: 0 }}>{speaker}</h2>
        <div className="edu-row" style={{ margin: 0 }}>
          <button
            type="button"
            onClick={() => setFullScreen((f) => !f)}
            style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            {fullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {fullScreen ? 'Exit Full Screen' : 'Full Screen'}
          </button>
          <button type="button" onClick={onClose} style={{ margin: 0 }}>
            {step === 0 ? 'Skip and return' : 'Return to world'}
          </button>
        </div>
      </div>
      {step === 0 && <p>{greeting}</p>}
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
    </dialog>
  )
}
