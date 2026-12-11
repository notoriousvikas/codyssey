import { useCallback, useEffect, useState } from 'react'
import { Bug, CheckCircle2, FileCode2, Lightbulb, Play, RotateCcw, Sparkles } from 'lucide-react'
import { debuggingService } from '../services/debuggingService'
import { navigateCampusUrl, parseCampusRoute } from '../campusRouter'
import MonacoCodeEditor, { inferMonacoLanguage } from './MonacoCodeEditor'
import { InlineMarkdown, MarkdownText } from './MarkdownText'
import type {
  DebugChallengeSummary,
  DebugHintResponse,
  DebugReviewResponse,
  DebugRunResponse,
  DebugSubmitResponse,
  DebugWorkspaceDetail,
} from '../types/debugging'

export default function DebuggingDuelsPanel({ onBack }: { onBack?: () => void }) {
  const [challenges, setChallenges] = useState<DebugChallengeSummary[]>([])
  const [debugWs, setDebugWs] = useState<DebugWorkspaceDetail | null>(null)
  const [debugFiles, setDebugFiles] = useState<Record<string, string>>({})
  const [activeDebugFile, setActiveDebugFile] = useState('')
  const [debugRunResp, setDebugRunResp] = useState<DebugRunResponse | null>(null)
  const [debugSubmitResp, setDebugSubmitResp] = useState<DebugSubmitResponse | null>(null)
  const [hintResp, setHintResp] = useState<DebugHintResponse | null>(null)
  const [reviewResp, setReviewResp] = useState<DebugReviewResponse | null>(null)
  const [debugLoading, setDebugLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [debugRunning, setDebugRunning] = useState(false)
  const [debugSubmitting, setDebugSubmitting] = useState(false)
  const [debugError, setDebugError] = useState<string | null>(null)

  const openDebugChallenge = useCallback(async (id: string) => {
    setDebugError(null)
    setDebugRunResp(null)
    setDebugSubmitResp(null)
    setHintResp(null)
    setReviewResp(null)
    try {
      const ws = await debuggingService.getWorkspace(id)
      setDebugWs(ws)
      setDebugFiles(ws.files)
      const keys = Object.keys(ws.files).sort()
      setActiveDebugFile(keys[0] || '')
      navigateCampusUrl(`/arena/debugging/${encodeURIComponent(id)}`)
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Unable to load debugging challenge.')
    }
  }, [])

  const loadDebugging = useCallback(async (showSpinner = false) => {
    if (showSpinner) setDebugLoading(true)
    setDebugError(null)
    try {
      const data = await debuggingService.listChallenges()
      setChallenges(data.items)
      const route = parseCampusRoute()
      if (route.arenaTab === 'debugging' && route.arenaItemId) {
        await openDebugChallenge(route.arenaItemId)
      }
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Unable to reach Debugging API.')
    } finally {
      setDebugLoading(false)
    }
  }, [openDebugChallenge])

  useEffect(() => {
    let cancelled = false
    debuggingService.listChallenges()
      .then(async (data) => {
        if (cancelled) return
        setChallenges(data.items)
        const route = parseCampusRoute()
        if (route.arenaTab === 'debugging' && route.arenaItemId) {
          await openDebugChallenge(route.arenaItemId)
        }
      })
      .catch((err) => {
        if (!cancelled) setDebugError(err instanceof Error ? err.message : 'Unable to reach Debugging API.')
      })
      .finally(() => {
        if (!cancelled) setDebugLoading(false)
      })
    return () => { cancelled = true }
  }, [openDebugChallenge])

  async function handleGenerateDebug() {
    setGenerating(true)
    setDebugError(null)
    try {
      const created = await debuggingService.generateAdaptiveChallenge({
        technology: 'node-express',
        difficulty: 'beginner',
        force_new: true,
      })
      await loadDebugging()
      await openDebugChallenge(created.challenge.id)
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Could not generate AI debugging challenge.')
    } finally {
      setGenerating(false)
    }
  }

  async function handleDebugRun() {
    if (!debugWs || debugRunning) return
    setDebugRunning(true)
    setDebugError(null)
    try {
      const res = await debuggingService.runCode(debugWs.id, debugFiles)
      setDebugRunResp(res)
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Run failed.')
    } finally {
      setDebugRunning(false)
    }
  }

  async function handleDebugSubmit() {
    if (!debugWs || debugSubmitting) return
    setDebugSubmitting(true)
    setDebugError(null)
    try {
      const res = await debuggingService.submitSolution(debugWs.id, debugFiles)
      setDebugSubmitResp(res)
      void loadDebugging()
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Submission failed.')
    } finally {
      setDebugSubmitting(false)
    }
  }

  async function handleDebugHint() {
    if (!debugWs) return
    try {
      const res = await debuggingService.requestHint(debugWs.id, debugFiles)
      setHintResp(res)
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Hint failed.')
    }
  }

  async function handleDebugReview() {
    if (!debugWs) return
    try {
      const res = await debuggingService.unlockReview(debugWs.id)
      setReviewResp(res)
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Review failed.')
    }
  }

  async function handleDebugReset() {
    if (!debugWs) return
    try {
      const res = await debuggingService.resetWorkspace(debugWs.id)
      setDebugFiles(res.files)
      const keys = Object.keys(res.files).sort()
      if (!keys.includes(activeDebugFile)) setActiveDebugFile(keys[0] || '')
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Reset failed.')
    }
  }

  return (
    <div className="edu-panel">
      {!debugWs ? (
        <div className="edu-panel">
          <div className="edu-row-between" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                <Bug size={16} /> AI Debugging · Generated Bugged Code
              </h4>
              <span className="edu-muted edu-small">
                Diagnose and fix AI-generated bugs in multi-file codebases.
              </span>
            </div>
            <div className="edu-row">
              {onBack && <button type="button" onClick={onBack}>Back to Labs</button>}
              <button type="button" className="edu-btn-primary" onClick={() => void handleGenerateDebug()} disabled={generating}>
                <Sparkles size={14} /> {generating ? 'Generating…' : 'Generate AI Bug Challenge'}
              </button>
            </div>
          </div>
          {debugLoading && <p className="edu-muted" role="status">Loading debugging challenges…</p>}
          {debugError && <p className="edu-alert" role="alert">{debugError}</p>}
          <div className="edu-list">
            {challenges.map((c) => (
              <div key={c.id} className="edu-list-item">
                <div>
                  <strong>{c.title}</strong>
                  <div className="edu-muted edu-small">
                    {c.technology} · {c.difficulty} · {c.mistake_category} · {c.xp} XP {c.status === 'solved' ? '· SOLVED' : ''}
                  </div>
                </div>
                <button type="button" onClick={() => void openDebugChallenge(c.id)}>Debug</button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="edu-panel">
          <div className="edu-row-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3>{debugWs.title}</h3>
              <span className="edu-muted edu-small">
                {debugWs.technology} · {debugWs.difficulty} · {debugWs.mistake_category}
              </span>
            </div>
            <div className="edu-row">
              <button type="button" onClick={() => void handleDebugHint()}><Lightbulb size={14} /> Hint</button>
              <button type="button" onClick={() => void handleDebugReview()}>Solution Review</button>
              <button type="button" onClick={() => void handleDebugReset()}><RotateCcw size={14} /> Reset</button>
              <button type="button" onClick={() => void handleDebugRun()} disabled={debugRunning}>
                <Play size={14} /> {debugRunning ? 'Running…' : 'Run'}
              </button>
              <button type="button" className="edu-btn-primary" onClick={() => void handleDebugSubmit()} disabled={debugSubmitting}>
                <CheckCircle2 size={14} /> {debugSubmitting ? 'Checking…' : 'Submit Fix'}
              </button>
              <button type="button" onClick={() => { setDebugWs(null) }}>All Challenges</button>
            </div>
          </div>

          <div className="edu-workspace-grid">
            <div className="edu-card edu-workspace-guide">
              <div className="edu-scroll-box">
                <MarkdownText text={debugWs.problem_description} />
                <p className="edu-muted edu-small">
                  <strong>Expected:</strong> <InlineMarkdown text={debugWs.expected_behaviour} />
                </p>
              </div>
            </div>

            <div className="edu-workspace-editor">
              <div className="edu-file-tabs">
                {Object.keys(debugFiles).sort().map((fname) => (
                  <button
                    key={fname}
                    type="button"
                    data-active={activeDebugFile === fname}
                    onClick={() => setActiveDebugFile(fname)}
                  >
                    <FileCode2 size={12} /> {fname}
                  </button>
                ))}
              </div>
              <MonacoCodeEditor
                value={debugFiles[activeDebugFile] ?? ''}
                language={inferMonacoLanguage(activeDebugFile, debugWs.monaco_language || 'javascript')}
                onChange={(val) => setDebugFiles({ ...debugFiles, [activeDebugFile]: val })}
                height="min(58dvh, 34rem)"
              />
            </div>
          </div>

          {debugError && <p className="edu-alert" role="alert">{debugError}</p>}
          {hintResp && (
            <div className="edu-card edu-notice">
              <strong>Hint (Level {hintResp.level} · {hintResp.level_name}):</strong> {hintResp.hint}
            </div>
          )}
          {reviewResp && (
            <div className="edu-card">
              <strong>Solution Review:</strong> {reviewResp.expected_behaviour}
              {reviewResp.bug_explanations && reviewResp.bug_explanations.length > 0 && (
                <ul>{reviewResp.bug_explanations.map((b, i) => <li key={i}>{b}</li>)}</ul>
              )}
            </div>
          )}
          {debugSubmitResp && (
            <div className={debugSubmitResp.solved ? 'edu-card edu-notice' : 'edu-alert'}>
              <strong>{debugSubmitResp.solved ? 'Bug Fixed!' : 'Tests Still Failing'}</strong>{' '}
              ({debugSubmitResp.passed}/{debugSubmitResp.total})
              {debugSubmitResp.xp_awarded > 0 && ` · +${debugSubmitResp.xp_awarded} XP`}
              {debugSubmitResp.improvement_summary && <p>{debugSubmitResp.improvement_summary}</p>}
            </div>
          )}
          {debugRunResp && (
            <pre className="edu-pre">{debugRunResp.output || 'Executed.'}</pre>
          )}
        </div>
      )}
    </div>
  )
}
