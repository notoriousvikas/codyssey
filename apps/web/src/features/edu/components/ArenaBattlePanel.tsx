import { useCallback, useEffect, useState } from 'react'
import {
  Bug,
  CheckCircle2,
  FileCode2,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  XCircle,
} from 'lucide-react'
import { arenaService } from '../services/arenaService'
import { debuggingService } from '../services/debuggingService'
import { navigateCampusUrl, parseCampusRoute } from '../campusRouter'
import MonacoCodeEditor, { inferMonacoLanguage } from './MonacoCodeEditor'
import type {
  ProblemDetail,
  ProblemListItem,
  RunCodeResponse,
  SubmissionRecord,
  SupportedLanguage,
} from '../types/api'
import type {
  DebugChallengeSummary,
  DebugHintResponse,
  DebugReviewResponse,
  DebugRunResponse,
  DebugSubmitResponse,
  DebugWorkspaceDetail,
} from '../types/debugging'

type ArenaTab = 'debugging' | 'dsa'

export default function ArenaBattlePanel() {
  const initialRoute = parseCampusRoute()
  const [tab, setTab] = useState<ArenaTab>(initialRoute.arenaTab ?? 'debugging')

  // Debugging state
  const [challenges, setChallenges] = useState<DebugChallengeSummary[]>([])
  const [debugLoading, setDebugLoading] = useState(true)
  const [debugError, setDebugError] = useState<string | null>(null)
  const [debugWs, setDebugWs] = useState<DebugWorkspaceDetail | null>(null)
  const [debugFiles, setDebugFiles] = useState<Record<string, string>>({})
  const [activeDebugFile, setActiveDebugFile] = useState('')
  const [debugRunning, setDebugRunning] = useState(false)
  const [debugSubmitting, setDebugSubmitting] = useState(false)
  const [debugRunResp, setDebugRunResp] = useState<DebugRunResponse | null>(null)
  const [debugSubmitResp, setDebugSubmitResp] = useState<DebugSubmitResponse | null>(null)
  const [hintResp, setHintResp] = useState<DebugHintResponse | null>(null)
  const [reviewResp, setReviewResp] = useState<DebugReviewResponse | null>(null)
  const [generating, setGenerating] = useState(false)

  // DSA Arena state
  const [problems, setProblems] = useState<ProblemListItem[]>([])
  const [dsaLoading, setDsaLoading] = useState(false)
  const [dsaError, setDsaError] = useState<string | null>(null)
  const [problem, setProblem] = useState<ProblemDetail | null>(null)
  const [lang, setLang] = useState<SupportedLanguage>('python')
  const [code, setCode] = useState('')
  const [dsaRunning, setDsaRunning] = useState(false)
  const [dsaSubmitting, setDsaSubmitting] = useState(false)
  const [runOut, setRunOut] = useState<RunCodeResponse | null>(null)
  const [subOut, setSubOut] = useState<SubmissionRecord | null>(null)

  const loadDebugging = useCallback(async () => {
    setDebugLoading(true)
    setDebugError(null)
    try {
      const res = await debuggingService.listChallenges()
      setChallenges(res.items)
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Debugging service unavailable.')
    } finally {
      setDebugLoading(false)
    }
  }, [])

  const loadDsa = useCallback(async () => {
    setDsaLoading(true)
    setDsaError(null)
    try {
      const res = await arenaService.listProblems({ page: 1, page_size: 20 })
      setProblems(res.items)
    } catch (err) {
      setDsaError(err instanceof Error ? err.message : 'Coding Arena unavailable.')
    } finally {
      setDsaLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDebugging()
  }, [loadDebugging])

  useEffect(() => {
    if (tab === 'dsa' && problems.length === 0 && !dsaLoading) {
      void loadDsa()
    }
  }, [tab, problems.length, dsaLoading, loadDsa])

  useEffect(() => {
    const r = parseCampusRoute()
    if (!r.arenaItemId) return
    if (r.arenaTab === 'dsa') void openProblem(r.arenaItemId)
    else void openDebugChallenge(r.arenaItemId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function openDebugChallenge(id: string) {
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
      setDebugError(err instanceof Error ? err.message : 'Failed to open challenge.')
    }
  }

  async function handleGenerateDebug() {
    setGenerating(true)
    setDebugError(null)
    try {
      const res = await debuggingService.generateAdaptiveChallenge({
        technology: 'node-express',
        difficulty: 'intermediate',
      })
      await loadDebugging()
      await openDebugChallenge(res.challenge.id)
    } catch (err) {
      setDebugError(err instanceof Error ? err.message : 'Could not generate AI challenge.')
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

  async function openProblem(slug: string) {
    setDsaError(null)
    setRunOut(null)
    setSubOut(null)
    try {
      const detail = await arenaService.getProblem(slug)
      setProblem(detail)
      const initialLang = (detail.starter_code[lang] ? lang : Object.keys(detail.starter_code)[0] || 'python') as SupportedLanguage
      setLang(initialLang)
      setCode(detail.starter_code[initialLang] || '')
      navigateCampusUrl(`/arena/dsa/${encodeURIComponent(slug)}`)
    } catch (err) {
      setDsaError(err instanceof Error ? err.message : 'Could not load problem.')
    }
  }

  async function handleDsaRun() {
    if (!problem || dsaRunning) return
    setDsaRunning(true)
    setDsaError(null)
    try {
      const res = await arenaService.runCode({ problem_id: problem.id, language: lang, code })
      setRunOut(res)
    } catch (err) {
      setDsaError(err instanceof Error ? err.message : 'Execution failed.')
    } finally {
      setDsaRunning(false)
    }
  }

  async function handleDsaSubmit() {
    if (!problem || dsaSubmitting) return
    setDsaSubmitting(true)
    setDsaError(null)
    try {
      const res = await arenaService.submitCode({ problem_id: problem.id, language: lang, code })
      setSubOut(res)
      void loadDsa()
    } catch (err) {
      setDsaError(err instanceof Error ? err.message : 'Submission failed.')
    } finally {
      setDsaSubmitting(false)
    }
  }

  return (
    <div className="edu-panel">
      <div className="edu-row">
        <button type="button" data-active={tab === 'debugging'} onClick={() => { setTab('debugging'); navigateCampusUrl('/arena') }}>
          <Bug size={14} /> AI Debugging Duels
        </button>
        <button type="button" data-active={tab === 'dsa'} onClick={() => { setTab('dsa'); navigateCampusUrl('/arena/dsa') }}>
          <Swords size={14} /> DSA Coding Arena
        </button>
      </div>

      {tab === 'debugging' && !debugWs && (
        <div className="edu-panel">
          <div className="edu-row-between">
            <h4>Adaptive Debugging Challenges</h4>
            <button type="button" className="edu-btn-primary" onClick={() => void handleGenerateDebug()} disabled={generating}>
              <Sparkles size={14} /> {generating ? 'Generating…' : 'Generate AI Bug Challenge'}
            </button>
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
      )}

      {tab === 'debugging' && debugWs && (
        <div className="edu-panel">
          <div className="edu-row-between">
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
              <button type="button" onClick={() => { setDebugWs(null); navigateCampusUrl('/arena') }}>All Challenges</button>
            </div>
          </div>

          <div className="edu-card">
            <p>{debugWs.problem_description}</p>
            <p className="edu-muted edu-small">Expected: {debugWs.expected_behaviour}</p>
          </div>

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
            height="17rem"
          />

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

      {tab === 'dsa' && !problem && (
        <div className="edu-panel">
          {dsaLoading && <p className="edu-muted" role="status">Loading DSA problems…</p>}
          {dsaError && <p className="edu-alert" role="alert">{dsaError}</p>}
          <div className="edu-list">
            {problems.map((p) => (
              <div key={p.id} className="edu-list-item">
                <div>
                  <strong>{p.title}</strong>
                  <div className="edu-muted edu-small">
                    {p.difficulty} · {p.topics.join(', ')} · {p.xp_reward} XP {p.status === 'solved' ? '· SOLVED' : ''}
                  </div>
                </div>
                <button type="button" onClick={() => void openProblem(p.slug)}>Solve</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'dsa' && problem && (
        <div className="edu-panel">
          <div className="edu-row-between">
            <div>
              <h3>{problem.title}</h3>
              <span className="edu-muted edu-small">{problem.difficulty} · {problem.xp_reward} XP</span>
            </div>
            <div className="edu-row">
              <select
                value={lang}
                onChange={(e) => {
                  const next = e.target.value as SupportedLanguage
                  setLang(next)
                  setCode(problem.starter_code[next] || '')
                }}
              >
                {Object.keys(problem.starter_code).map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
              <button type="button" onClick={() => void handleDsaRun()} disabled={dsaRunning}>
                <Play size={14} /> {dsaRunning ? 'Running…' : 'Run'}
              </button>
              <button type="button" className="edu-btn-primary" onClick={() => void handleDsaSubmit()} disabled={dsaSubmitting}>
                <CheckCircle2 size={14} /> {dsaSubmitting ? 'Submitting…' : 'Submit'}
              </button>
              <button type="button" onClick={() => { setProblem(null); navigateCampusUrl('/arena/dsa') }}>All Problems</button>
            </div>
          </div>

          <div className="edu-card">
            <p>{problem.statement}</p>
          </div>

          <MonacoCodeEditor
            value={code}
            language={lang === 'cpp' ? 'cpp' : lang}
            onChange={setCode}
            height="17rem"
          />

          {dsaError && <p className="edu-alert" role="alert">{dsaError}</p>}

          {subOut && (
            <div className={subOut.verdict === 'Accepted' ? 'edu-card edu-notice' : 'edu-alert'}>
              <strong>{subOut.verdict}</strong> · {subOut.passed_count}/{subOut.total_count} test cases
              {subOut.xp_awarded > 0 && ` (+${subOut.xp_awarded} XP)`}
            </div>
          )}

          {runOut && (
            <div className="edu-list">
              {runOut.results.map((r, i) => (
                <div key={i} className="edu-list-item">
                  <span className="edu-row">
                    {r.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    <span>Case {i + 1}: {r.passed ? 'Passed' : 'Failed'}</span>
                  </span>
                  <span className="edu-muted edu-small">
                    Got: <code>{r.actual_output}</code> · Expected: <code>{r.expected_output}</code>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
