import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { StationId } from '../../world/interactions/districtScenes'

const LearningActivity = lazy(() => import('../../features/learning/LearningActivity'))

const profiles = {
  guide: ['Hikari', 'Cross the Torii to reach Knowledge Plaza. From there, the bridges lead to the temple and workshop. The dojo and arena are on the south bank.'],
  teacher: ['Sensei', 'Welcome to the Knowledge Temple. Our first lesson is Python array indexing.'],
  lab: ['Kaito', 'Trace the loop boundary and find why it tries to read past the end.'],
  student: ['Sora', 'Scripted example: I thought the first item in a Python list was at index 1. Why does my loop skip it?'],
  host: ['Ren', 'You can review the rules and challenge formats here.'],
} as const

export function ActivityDialog({ station, onClose }: { station: StationId; onClose: () => void }) {
  const modal = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(0)
  const [speaker, greeting] = profiles[station]
  useEffect(() => { modal.current?.showModal() }, [])

  const learning = station === 'teacher' || station === 'lab'
  return <dialog ref={modal} aria-labelledby="activity-speaker"
    className={learning && step > 0 ? 'activity-dialog learning-dialog' : 'activity-dialog'}
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <h2 id="activity-speaker">{speaker}</h2>
    <p>{greeting}</p>
    {step === 0 && <button type="button" onClick={() => setStep(1)}>Continue</button>}
    {step > 0 && station === 'guide' && <p>Journey of Knowledge tracks your visits and conversations. Use the district selector whenever you prefer direct navigation.</p>}
    {step > 0 && learning && <Suspense fallback={<p role="status">Loading Python lesson…</p>}>
      <LearningActivity mode={station} />
    </Suspense>}
    {step > 0 && station === 'student' && <>
      <h3>Reverse classroom · Scripted demo</h3><pre>{'for i in range(1, len(items)):\n    print(items[i])'}</pre>
      <label>Explain the root cause<textarea rows={3} /></label><label>Propose a correction<textarea rows={3} /></label>
      <button type="button" onClick={() => setStep(2)}>Show scripted follow-up</button>
      {step > 1 && <p>What should happen when the list contains exactly one item? Independent assessment is pending.</p>}
    </>}
    {step > 0 && station === 'host' && <>
      <h3>Practice challenge · Preview</h3><p>Choose a format to review. Live timing, submissions and rankings are pending.</p>
      <label>Challenge <select><option>Coding challenge</option><option>Debugging duel</option></select></label>
      <label>Difficulty <select><option>Introductory</option><option>Intermediate</option></select></label>
      <p>Rules preview: solve independently and start from the given code.</p>
    </>}
    <button type="button" onClick={onClose}>{step === 0 ? 'Skip and return' : 'Return to world'}</button>
  </dialog>
}
