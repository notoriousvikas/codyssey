import { useEffect, useState } from 'react'
import { useReducedMotion } from '../../world/config/useReducedMotion'
import { ListVisualization } from './ListVisualization'
import { PythonLab } from './PythonLab'
import { learningRequest } from './client'
import type { Lesson, Progress } from './client'

function Classroom({ lesson, progress, updateProgress }: {
  lesson: Lesson; progress: Progress; updateProgress: (next: Progress) => void
}) {
  const [feedback, setFeedback] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const reduced = useReducedMotion()

  async function check(question: string, value: number) {
    setPending(true)
    try {
      const result = await learningRequest<{ correct: boolean; explanation: string; mode: string; progress: Progress }>(
        'answer', { question, value },
      )
      updateProgress(result.progress)
      setFeedback((answers) => ({ ...answers, [question]: `${result.correct ? 'Correct.' : 'Try again.'} ${result.explanation} (${result.mode})` }))
    } catch { setFeedback((answers) => ({ ...answers, [question]: 'The learning service is unavailable. Try again.' })) }
    finally { setPending(false) }
  }

  return <div className="learning-layout">
    <section><h3>{lesson.topic.title}</h3><p>{lesson.topic.description}</p>
      <ul>{lesson.topic.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
      <p>{progress.checks.length}/{lesson.topic.questions.length} knowledge checks passed</p>
      <p>{progress.lessonComplete ? 'Lesson and practice complete' : 'Complete the checks and lab practice to finish.'}</p>
    </section>
    <section>
      {lesson.topic.sections.map(({ title, text }) => <section key={title}><h3>{title}</h3><p>{text}</p></section>)}
      <ListVisualization values={lesson.topic.example} reduced={reduced} />
    </section>
    <section>
      <h3>Sensei · Knowledge checks</h3>
      {lesson.topic.questions.map(({ id, prompt, choices }) => (
        <fieldset key={id} disabled={pending}><legend>{prompt}</legend>
          {choices.map((value) => <button type="button" key={value} onClick={() => void check(id, value)}>{value}</button>)}
          {feedback[id] && <p role="status">{feedback[id]}</p>}
        </fieldset>
      ))}
    </section>
  </div>
}

export default function LearningActivity({ mode }: { mode: 'teacher' | 'lab' }) {
  const [data, setData] = useState<{ lesson: Lesson; progress: Progress }>()
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const control = new AbortController()
    void Promise.all([
      learningRequest<Lesson>('topic', undefined, control.signal),
      learningRequest<Progress>('progress', undefined, control.signal),
    ]).then(([lesson, progress]) => setData({ lesson, progress }))
      .catch(() => { if (!control.signal.aborted) setError(true) })
    return () => control.abort()
  }, [retry])
  if (error) return <><p role="alert">The learning service is unavailable.</p>
    <button type="button" onClick={() => { setError(false); setRetry((count) => count + 1) }}>Retry learning service</button></>
  if (!data) return <p role="status">Loading Python lesson…</p>
  const updateProgress = (progress: Progress) => setData({ ...data, progress })
  return mode === 'teacher'
    ? <Classroom lesson={data.lesson} progress={data.progress} updateProgress={updateProgress} />
    : <PythonLab exercise={data.lesson.exercise} progress={data.progress} updateProgress={updateProgress} />
}
