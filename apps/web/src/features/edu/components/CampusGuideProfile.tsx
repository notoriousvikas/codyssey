import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Award, Flame, LogIn, LogOut, Sparkles, UserCheck } from 'lucide-react'
import { authService, type UserPublic } from '../services/authService'
import { dashboardService } from '../services/dashboardService'
import { reverseClassroomService } from '../services/reverseClassroomService'
import type { DashboardResponse } from '../types/api'
import type { TeachingPerformanceDashboard } from '../types/reverseClassroom'

export default function CampusGuideProfile() {
  const [user, setUser] = useState<UserPublic | null>(null)
  const [overview, setOverview] = useState<DashboardResponse | null>(null)
  const [teaching, setTeaching] = useState<TeachingPerformanceDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [authMode, setAuthMode] = useState<'none' | 'login' | 'register'>('none')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [me, dash, perf] = await Promise.all([
        authService.me(),
        dashboardService.getDashboard().catch(() => null),
        reverseClassroomService.getPerformance().catch(() => null),
      ])
      setUser(me)
      setOverview(dash)
      setTeaching(perf)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Educational backend unavailable (start lab/backend on port 4000).')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setAuthError(null)
    try {
      if (authMode === 'login') {
        await authService.login(email, password)
      } else {
        await authService.register({ username, email, full_name: fullName, password })
      }
      setAuthMode('none')
      setPassword('')
      await load()
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="edu-panel">
      <div className="edu-section-header">
        <div>
          <h3>Campus Guide &amp; Learner Profile</h3>
          <p className="edu-muted">
            Navigate the 4 campus buildings to access Reverse Classroom (AI Student Kabir),
            Interactive Coding Labs (Backend, Frontend, Database, Full-Stack),
            Classroom (Python &amp; CS/AI Tracks), and Coding &amp; Debugging Arena (DSA &amp; AI Debugging).
          </p>
        </div>
      </div>

      {loading && <p className="edu-muted" role="status">Loading student profile &amp; progress…</p>}
      {error && <p className="edu-alert" role="alert">{error}</p>}

      {user && (
        <div className="edu-card">
          <div className="edu-row-between">
            <div className="edu-row">
              <UserCheck size={18} />
              <div>
                <strong>{user.full_name}</strong>{' '}
                <span className="edu-muted">@{user.username}</span>
                <div className="edu-muted edu-small">
                  {authService.hasToken() ? 'Signed in with JWT account' : 'Active Campus Demo Learner'}
                </div>
              </div>
            </div>
            <div className="edu-row">
              {authService.hasToken() ? (
                <button type="button" onClick={() => { authService.logout(); void load() }}>
                  <LogOut size={14} /> Sign out
                </button>
              ) : (
                <button type="button" onClick={() => setAuthMode(authMode === 'login' ? 'none' : 'login')}>
                  <LogIn size={14} /> Switch / Sign in
                </button>
              )}
            </div>
          </div>

          <div className="edu-stat-grid">
            <div className="edu-stat">
              <span className="edu-muted"><Sparkles size={13} /> Level &amp; XP</span>
              <strong>Lvl {user.level} · {user.xp} XP</strong>
            </div>
            <div className="edu-stat">
              <span className="edu-muted"><Flame size={13} /> Streak</span>
              <strong>{user.streak_days} days</strong>
            </div>
            <div className="edu-stat">
              <span className="edu-muted"><Award size={13} /> Teaching Avg</span>
              <strong>{teaching ? `${Math.round(teaching.average_teaching_score)}/100` : '—'}</strong>
            </div>
            <div className="edu-stat">
              <span className="edu-muted">Solved / Projects</span>
              <strong>
                {overview ? `${overview.stats.problems_solved} DSA · ${overview.stats.projects_completed} Proj` : '—'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {authMode !== 'none' && (
        <form className="edu-card edu-form" onSubmit={handleAuthSubmit}>
          <div className="edu-row-between">
            <strong>{authMode === 'login' ? 'Sign in to Codyssey' : 'Create Learner Account'}</strong>
            <button
              type="button"
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
            >
              {authMode === 'login' ? 'Need an account?' : 'Already have an account?'}
            </button>
          </div>
          {authMode === 'register' && (
            <>
              <label>Full Name
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </label>
              <label>Username
                <input value={username} onChange={(e) => setUsername(e.target.value)} required />
              </label>
            </>
          )}
          <label>Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {authError && <p className="edu-alert" role="alert">{authError}</p>}
          <div className="edu-row">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Submitting…' : authMode === 'login' ? 'Sign in' : 'Register'}
            </button>
            <button type="button" onClick={() => setAuthMode('none')}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  )
}
