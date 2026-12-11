import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Play, Trophy, XCircle } from 'lucide-react'
import { arenaService } from '../services/arenaService'
import { navigateCampusUrl, parseCampusRoute } from '../campusRouter'
import MonacoCodeEditor from './MonacoCodeEditor'
import { MarkdownText } from './MarkdownText'
import type {
  ProblemDetail,
  ProblemListItem,
  RunCodeResponse,
  SubmissionRecord,
  SupportedLanguage,
} from '../types/api'

export default function WrestleManiaContestPanel() {
  const [problems, setProblems] = useState<ProblemListItem[]>([])
  const [problem, setProblem] = useState<ProblemDetail | null>(null)
  const [lang, setLang] = useState<SupportedLanguage>('python')
  const [code, setCode] = useState('')
  const [runOut, setRunOut] = useState<RunCodeResponse | null>(null)
  const [subOut, setSubOut] = useState<SubmissionRecord | null>(null)
  const [dsaLoading, setDsaLoading] = useState(true)
  const [dsaRunning, setDsaRunning] = useState(false)
  const [dsaSubmitting, setDsaSubmitting] = useState(false)
  const [dsaError, setDsaError] = useState<string | null>(null)

  const openProblem = useCallback(async (slug: string) => {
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
      setDsaError(err instanceof Error ? err.message : 'Could not load contest problem.')
    }
  }, [lang])

  const loadDsa = useCallback(async (showSpinner = false) => {
    if (showSpinner) setDsaLoading(true)
    setDsaError(null)
    try {
      const data = await arenaService.listProblems()
      setProblems(data.items)
      const route = parseCampusRoute()
      if (route.arenaTab === 'dsa' && route.arenaItemId) {
        await openProblem(route.arenaItemId)
      }
    } catch (err) {
      setDsaError(err instanceof Error ? err.message : 'Unable to load WrestleMania Weekly Contest.')
    } finally {
      setDsaLoading(false)
    }
  }, [openProblem])

  useEffect(() => {
    let cancelled = false
    arenaService.listProblems()
      .then(async (data) => {
        if (cancelled) return
        setProblems(data.items)
        const route = parseCampusRoute()
        if (route.arenaTab === 'dsa' && route.arenaItemId) {
          await openProblem(route.arenaItemId)
        }
      })
      .catch((err) => {
        if (!cancelled) setDsaError(err instanceof Error ? err.message : 'Unable to load WrestleMania Weekly Contest.')
      })
      .finally(() => {
        if (!cancelled) setDsaLoading(false)
      })
    return () => { cancelled = true }
  }, [openProblem])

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
      {!problem ? (
        <div className="edu-panel">
          <div className="edu-card" style={{ borderColor: '#e5b84b', background: 'linear-gradient(135deg, #21181c, #182226)' }}>
            <div className="edu-row-between" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
              <div>
                <p className="wordmark" style={{ color: '#e5b84b', margin: 0 }}>WRESTLEMANIA CODING · WEEKLY CONTEST</p>
                <h4 style={{ margin: '0.2rem 0' }}>This Week&apos;s Championship Bouts</h4>
                <span className="edu-muted edu-small">
                  Compete in timed algorithmic matches to claim next week&apos;s Championship Belt.
                </span>
              </div>
              <div className="edu-stat" style={{ borderColor: '#e5b84b' }}>
                <span className="edu-muted"><Trophy size={13} /> Last Week&apos;s Champion</span>
                <strong style={{ color: '#ffe494' }}>Lena V. · 2,480 XP</strong>
              </div>
            </div>
          </div>

          {dsaLoading && <p className="edu-muted" role="status">Loading weekly contest problems…</p>}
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
                <button type="button" onClick={() => void openProblem(p.slug)}>Enter Bout</button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="edu-panel">
          <div className="edu-row-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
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
              <button type="button" onClick={() => { setProblem(null); navigateCampusUrl('/arena/dsa') }}>All Bouts</button>
            </div>
          </div>

          <div className="edu-workspace-grid">
            <div className="edu-card edu-workspace-guide">
              <div className="edu-scroll-box">
                <MarkdownText text={problem.statement} />
              </div>
            </div>

            <div className="edu-workspace-editor">
              <MonacoCodeEditor
                value={code}
                language={lang === 'cpp' ? 'cpp' : lang}
                onChange={setCode}
                height="min(58dvh, 34rem)"
              />
            </div>
          </div>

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
