import { lazy, Suspense, useRef, useState } from 'react'
import { RenderBoundary } from '../../app/RenderBoundary'
import { learningRequest } from './client'
import type { Lesson, Progress, Result } from './client'

const MonacoPython = lazy(() => import('./MonacoPython'))
const draftKey = 'codyssey.python-lists.draft.v1'
let recent: { result?: Result; hints?: string[] } = {}

function readDraft(starter: string) {
  try { return localStorage.getItem(draftKey)?.slice(0, 4096) ?? starter } catch { return starter }
}

export function PythonLab({ exercise, progress, updateProgress }: {
  exercise: Lesson['exercise']; progress: Progress; updateProgress: (progress: Progress) => void
}) {
  const [source, setSource] = useState(() => readDraft(exercise.starter))
  const [plain, setPlain] = useState(() => window.matchMedia('(pointer: coarse), (max-width: 650px)').matches)
  const [fontSize, setFontSize] = useState(15)
  const [editorKey, setEditorKey] = useState(0)
  const [result, setResult] = useState<Result | undefined>(() => recent.result)
  const [hints, setHints] = useState<string[]>(() => recent.hints ?? [])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)

  function saveDraft(value: string) {
    setSource(value)
    try { localStorage.setItem(draftKey, value.slice(0, 4096)) } catch { /* Draft stays in memory. */ }
  }

  async function action(submit: boolean | 'hint') {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      if (submit === 'hint' && result) {
        const hint = await learningRequest<{ message: string }>(`attempt/${result.attemptId}/hint`, {})
        const history = recent.hints ?? []
        recent = { ...recent, hints: history.includes(hint.message) ? history : [...history, hint.message] }
        setHints(recent.hints ?? [])
      } else if (submit !== 'hint') {
        const next = await learningRequest<Result>('run', { source, submit })
        recent = { ...recent, result: next }
        setResult(next)
        updateProgress(next.progress)
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'The lab request failed.') }
    finally { lock.current = false; setBusy(false) }
  }

  const textarea = <div><label htmlFor="python-source">Python source</label>
    <textarea id="python-source" rows={10} spellCheck={false} style={{ fontSize }} maxLength={4096}
      value={source} onChange={(event) => saveDraft(event.currentTarget.value)} /></div>

  return <div className="learning-layout">
    <section>
      <h3>{exercise.title}</h3><p>{exercise.description}</p>
      <p>Example output</p><pre>{'4\n8\n15\n16'}</pre>
      <p>The evaluator supports the lesson’s list, range and print operations. General Python execution is disabled.</p>
    </section>
    <section>
      <label><input type="checkbox" checked={plain} onChange={(event) => setPlain(event.target.checked)} /> Use plain text editor</label>
      <label>Editor font size <select value={fontSize} onChange={(event) => setFontSize(Number(event.target.value))}>
        <option>13</option><option>15</option><option>18</option><option>21</option>
      </select></label>
      {plain ? textarea : <RenderBoundary fallback={textarea}><Suspense fallback={<p role="status">Loading editor…</p>}>
        <MonacoPython key={editorKey} value={source} onChange={saveDraft} fontSize={fontSize} />
      </Suspense></RenderBoundary>}
      <div className="lab-actions">
        <button type="button" disabled={busy || source.length > 4096} onClick={() => void action(false)}>Run code</button>
        <button type="button" disabled={busy || source.length > 4096} onClick={() => void action(true)}>Submit</button>
        <button type="button" disabled={busy || !result} onClick={() => void action('hint')}>Get a hint</button>
        <button type="button" disabled={busy} onClick={() => { saveDraft(exercise.starter); setEditorKey((key) => key + 1) }}>Reset starter code</button>
      </div>
      {source.length > 4096 && <p role="alert">Keep the source under 4,096 characters.</p>}
      {busy && <p role="status">Working…</p>}
      {error && <p role="alert">{error}</p>}
      {result && <section aria-label="Execution results">
        <p role="status">Result: {result.status.replaceAll('_', ' ')}{result.line === null ? '' : `, line ${result.line}`}</p>
        <pre aria-label="Program output">{result.stdout || '(no output)'}</pre>
        {result.stderr && <p>{result.stderr}</p>}
        <p>Public example: {result.publicPassed ? 'passed' : 'did not pass'}.</p>
        {result.hiddenPassed !== null && <p>Hidden tests: {result.hiddenPassed ? 'passed' : 'did not pass'}.</p>}
      </section>}
    </section>
    <section>
      <h3>Kaito · Hints</h3>
      <p>{progress.attempts} attempts · {progress.practicePassed ? 'Practice passed' : 'Practice in progress'}</p>
      {hints.length > 0 && <ol aria-live="polite">{hints.map((message) => <li key={message}>{message}</li>)}</ol>}
    </section>
  </div>
}
