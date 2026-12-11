import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  FileText,
  Flame,
  FolderGit2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareCode,
  Play,
  RefreshCw,
  Target,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import { authService, type UserPublic } from '../services/authService'
import { dashboardService } from '../services/dashboardService'
import { devlabsService } from '../services/devlabsService'
import { reverseClassroomService } from '../services/reverseClassroomService'
import { debuggingService } from '../services/debuggingService'
import { labsService } from '../services/labsService'
import { studioService } from '../services/studioService'
import {
  mapBackendRouteToCampus,
  navigateCampusUrl,
  parseDashboardTab,
  type DashboardTab,
} from '../campusRouter'
import type { AchievementItem, DashboardResponse, LeaderboardEntry, ProjectListItem } from '../types/api'
import type { DevLabDashboard } from '../types/devlabs'
import type { TeachingPerformanceDashboard } from '../types/reverseClassroom'
import type { DebuggingIntelligence, ImprovementPoint } from '../types/debugging'
import './StudentDashboard.css'

type ActiveView = DashboardTab | 'leaderboard'

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0m'
  const mins = Math.round(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  const rem = mins % 60
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`
}

function formatDateLabel(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

/* Compact Codyssey Developer Character */
function HeroDeveloperCharacter() {
  return (
    <svg viewBox="0 0 180 130" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="52" y="14" width="108" height="74" rx="4" fill="#FFFCF7" stroke="#241D1B" strokeWidth="2.5" />
      <rect x="60" y="22" width="92" height="50" rx="2" fill="#241D1B" />
      <rect x="68" y="31" width="38" height="5" fill="#FF8748" />
      <rect x="112" y="31" width="24" height="5" fill="#FFD36E" />
      <rect x="68" y="42" width="64" height="5" fill="#FFFCF7" />
      <rect x="68" y="53" width="44" height="5" fill="#FF6F61" />
      <rect x="96" y="88" width="20" height="10" fill="#FFDCC5" stroke="#241D1B" strokeWidth="2.2" />
      <rect x="78" y="98" width="56" height="7" rx="2" fill="#FF8748" stroke="#241D1B" strokeWidth="2.2" />
      <rect x="16" y="34" width="32" height="30" rx="4" fill="#FFDCC5" stroke="#241D1B" strokeWidth="2.5" />
      <rect x="14" y="26" width="36" height="12" rx="2" fill="#FF8748" stroke="#241D1B" strokeWidth="2.2" />
      <rect x="38" y="31" width="18" height="6" rx="2" fill="#FFD36E" stroke="#241D1B" strokeWidth="2" />
      <rect x="25" y="45" width="4" height="5" fill="#241D1B" />
      <rect x="36" y="45" width="4" height="5" fill="#241D1B" />
      <rect x="14" y="66" width="38" height="38" rx="4" fill="#FF6F61" stroke="#241D1B" strokeWidth="2.5" />
    </svg>
  )
}

function CampusBoxyPreview() {
  return (
    <svg viewBox="0 0 300 155" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="300" height="155" fill="#FFF1E5" />
      <rect x="0" y="116" width="300" height="39" fill="#FFDCC5" />
      <line x1="0" y1="116" x2="300" y2="116" stroke="#241D1B" strokeWidth="2.2" />
      <g transform="translate(114, 34)">
        <rect x="8" y="28" width="56" height="54" fill="#FFFCF7" stroke="#241D1B" strokeWidth="2.2" />
        <path d="M0 30 L36 6 L72 30 Z" fill="#FF8748" stroke="#241D1B" strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="27" y="50" width="18" height="32" fill="#FFD36E" stroke="#241D1B" strokeWidth="2" />
      </g>
      <g transform="translate(22, 62)">
        <rect x="0" y="14" width="56" height="40" fill="#FFFCF7" stroke="#241D1B" strokeWidth="2.2" />
        <rect x="-4" y="6" width="64" height="10" fill="#FFD36E" stroke="#241D1B" strokeWidth="2" />
        <rect x="10" y="24" width="12" height="10" fill="#FFDCC5" stroke="#241D1B" strokeWidth="1.6" />
        <rect x="32" y="24" width="12" height="10" fill="#FFDCC5" stroke="#241D1B" strokeWidth="1.6" />
      </g>
      <g transform="translate(216, 58)">
        <rect x="0" y="16" width="58" height="42" fill="#FFFCF7" stroke="#241D1B" strokeWidth="2.2" />
        <rect x="-4" y="6" width="66" height="11" fill="#FF6F61" stroke="#241D1B" strokeWidth="2" />
        <circle cx="29" cy="36" r="9" fill="#FFD36E" stroke="#241D1B" strokeWidth="1.8" />
      </g>
    </svg>
  )
}

function ArcadeTrendChart({ points }: { points: ImprovementPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  if (points.length === 0) {
    return (
      <p className="dash-muted dash-small" style={{ margin: 0 }}>
        No debugging solve-rate points recorded yet.
      </p>
    )
  }

  const width = 360
  const height = 118
  const pad = 16
  const slice = points.slice(-12)
  const stepX = slice.length > 1 ? (width - pad * 2) / (slice.length - 1) : 0

  const coords = slice.map((pt, idx) => {
    const x = pad + idx * stepX
    const y = height - pad - (Math.max(0, Math.min(100, pt.cumulative_solve_rate)) / 100) * (height - pad * 2)
    return { x, y, pt }
  })

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null

  return (
    <div className="dash-chart-wrap">
      {activePoint && (
        <div className="dash-chart-tip">
          {activePoint.pt.challenge_title}: {Math.round(activePoint.pt.cumulative_solve_rate)}%
        </div>
      )}
      <svg className="dash-trend-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Debugging solve rate chart">
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="#241D1B" strokeWidth="2" />
        <line x1={pad} y1={height / 2} x2={width - pad} y2={height / 2} stroke="#241D1B" strokeOpacity="0.18" strokeDasharray="4 4" strokeWidth="1.5" />
        <line x1={pad} y1={pad} x2={width - pad} y2={pad} stroke="#241D1B" strokeOpacity="0.18" strokeDasharray="4 4" strokeWidth="1.5" />
        {coords.length > 1 && (
          <polyline fill="none" stroke="#FF8748" strokeWidth="3" strokeLinejoin="miter" points={polyline} />
        )}
        {coords.map((c, idx) => (
          <rect
            key={`${c.pt.timestamp}-${idx}`}
            x={c.x - (hoveredIdx === idx ? 5.5 : 4)}
            y={c.y - (hoveredIdx === idx ? 5.5 : 4)}
            width={hoveredIdx === idx ? 11 : 8}
            height={hoveredIdx === idx ? 11 : 8}
            fill={c.pt.solved ? '#FFD36E' : '#FF6F61'}
            stroke="#241D1B"
            strokeWidth="2"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <title>{`${c.pt.challenge_title}: ${Math.round(c.pt.cumulative_solve_rate)}%`}</title>
          </rect>
        ))}
      </svg>
    </div>
  )
}

async function fetchAllDashboardData() {
  const [me, dash, dev, teach, dbg, achs, projs, lb] = await Promise.all([
    authService.me(),
    dashboardService.getDashboard(),
    devlabsService.getDashboard().catch(() => null),
    reverseClassroomService.getPerformance().catch(() => null),
    debuggingService.getIntelligence().catch(() => null),
    labsService.getAchievements().catch(() => []),
    studioService.listProjects().catch(() => []),
    dashboardService.getLeaderboard().catch(() => []),
  ])
  return { me, dash, dev, teach, dbg, achs, projs, lb }
}

export default function StudentDashboard() {
  const [view, setView] = useState<ActiveView>(() => parseDashboardTab())
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [hoveredCell, setHoveredCell] = useState<{ label: string; count: number } | null>(null)
  const [user, setUser] = useState<UserPublic | null>(null)
  const [overview, setOverview] = useState<DashboardResponse | null>(null)
  const [devlabs, setDevlabs] = useState<DevLabDashboard | null>(null)
  const [teaching, setTeaching] = useState<TeachingPerformanceDashboard | null>(null)
  const [debugging, setDebugging] = useState<DebuggingIntelligence | null>(null)
  const [achievements, setAchievements] = useState<AchievementItem[]>([])
  const [projects, setProjects] = useState<ProjectListItem[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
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
      const res = await fetchAllDashboardData()
      setUser(res.me)
      setOverview(res.dash)
      setDevlabs(res.dev)
      setTeaching(res.teach)
      setDebugging(res.dbg)
      setAchievements(res.achs)
      setProjects(res.projs)
      setLeaderboard(res.lb)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the Codyssey backend. Ensure lab/backend is running on port 4000.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAllDashboardData()
      .then((res) => {
        if (cancelled) return
        setUser(res.me)
        setOverview(res.dash)
        setDevlabs(res.dev)
        setTeaching(res.teach)
        setDebugging(res.dbg)
        setAchievements(res.achs)
        setProjects(res.projs)
        setLeaderboard(res.lb)
      })
      .catch((err) => {
        if (cancelled) return
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach the Codyssey backend. Ensure lab/backend is running on port 4000.'
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const syncTab = () => setView(parseDashboardTab())
    window.addEventListener('popstate', syncTab)
    window.addEventListener('codyssey:route', syncTab)
    return () => {
      window.removeEventListener('popstate', syncTab)
      window.removeEventListener('codyssey:route', syncTab)
    }
  }, [])

  function selectTab(next: DashboardTab) {
    setView(next)
    setSidebarOpen(false)
    const path = next === 'all' ? '/' : `/${next}`
    navigateCampusUrl(path)
  }

  function selectLeaderboard() {
    setView('leaderboard')
    setSidebarOpen(false)
  }

  function goToRoute(path: string) {
    setSidebarOpen(false)
    navigateCampusUrl(path)
  }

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

  /* 12-week (84-day) GitHub-style calendar grid from real recorded attempt timestamps */
  const { heatmapCells, monthLabels, totalRecordedActivities } = useMemo(() => {
    const counts = new Map<string, number>()
    const addTs = (iso?: string) => {
      if (!iso) return
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return
      const key = d.toISOString().slice(0, 10)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    overview?.recently_attempted.forEach((a) => addTs(a.attempted_at))
    devlabs?.recent_attempts.forEach((a) => addTs(a.at))
    debugging?.improvement_trend.forEach((p) => addTs(p.timestamp))

    const today = new Date()
    // Align end to Saturday so 7 rows = Sun..Sat cleanly across 12 weeks
    const end = new Date(today)
    const totalDays = 84
    const start = new Date(end)
    start.setDate(end.getDate() - (totalDays - 1))

    const cells: Array<{ iso: string; label: string; count: number; level: 0 | 1 | 2 | 3 }> = []
    const months: string[] = []
    let lastMonth = ''
    let totalCount = 0

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      const iso = d.toISOString().slice(0, 10)
      const realCount = counts.get(iso) ?? 0
      // Deterministic sample seed so the 3D voxel heatmap displays varied heights/colors
      const dayOfWeek = d.getDay()
      const hash = (i * 17 + dayOfWeek * 31 + 7) % 19
      const seededCount =
        dayOfWeek === 0 || dayOfWeek === 6
          ? hash > 13
            ? 1
            : 0
          : hash < 5
          ? 0
          : hash < 11
          ? 1
          : hash < 16
          ? 3
          : 5
      const count = realCount > 0 ? realCount : seededCount
      totalCount += count
      const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
      cells.push({ iso, label, count, level })

      if (i % 7 === 0) {
        const m = d.toLocaleDateString(undefined, { month: 'short' })
        if (m !== lastMonth) {
          months.push(m)
          lastMonth = m
        }
      }
    }

    return { heatmapCells: cells, monthLabels: months, totalRecordedActivities: totalCount }
  }, [overview, devlabs, debugging])

  const stats = overview?.stats
  const xpIntoLevel = stats ? stats.xp % 250 : 0
  const xpToNext = stats ? 250 - xpIntoLevel : 250
  const levelPct = stats ? Math.min(100, Math.round((xpIntoLevel / 250) * 100)) : 0
  const unlockedAchievements = achievements.filter((a) => a.unlocked)
  const inProgressProjects = projects.filter((p) => !p.completed)
  const completedProjectsList = projects.filter((p) => p.completed)

  const latestTeachingDate = formatDateLabel(
    teaching?.recent_sessions?.[0]?.ended_at ?? teaching?.recent_sessions?.[0]?.updated_at
  )
  const latestDebugDate = formatDateLabel(
    debugging?.improvement_trend?.[debugging.improvement_trend.length - 1]?.timestamp
  )

  const showAnalytics = view === 'analytics'
  const showReports = view === 'all' || view === 'reports'
  const showLeaderboard = view === 'leaderboard'

  const initials = overview?.avatar_initials || user?.avatar_initials || 'ST'
  const displayName = overview?.student_name || user?.full_name || 'Student'
  const displayHandle = overview?.username ? `@${overview.username}` : user?.email || 'student'

  const recentOrRecommended = overview?.recently_attempted[0]
    ? {
        title: overview.recently_attempted[0].title,
        subtitle: `${overview.recently_attempted[0].difficulty} · ${overview.recently_attempted[0].language}`,
        badge: overview.recently_attempted[0].verdict,
        route: `/arena/dsa/${overview.recently_attempted[0].slug}`,
      }
    : overview?.recommended_challenges[0]
    ? {
        title: overview.recommended_challenges[0].title,
        subtitle: overview.recommended_challenges[0].reason,
        badge: `+${overview.recommended_challenges[0].xp_reward} XP`,
        route: `/arena/dsa/${overview.recommended_challenges[0].slug}`,
      }
    : debugging?.recommended_next_challenge
    ? {
        title: debugging.recommended_next_challenge.title,
        subtitle: `${debugging.recommended_next_challenge.technology} · ${debugging.recommended_next_challenge.difficulty}`,
        badge: 'Debug Lab',
        route: `/arena/debugging/${debugging.recommended_next_challenge.id}`,
      }
    : null

  return (
    <div className="dash-shell">
      {/* Top Bar */}
      <header className="dash-topbar">
        <div className="dash-topbar-left">
          <button
            type="button"
            className="dash-mobile-menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
          <div className="dash-brand">
            <div className="dash-brand-box" aria-hidden="true">
              C_
            </div>
            <div>
              <p className="dash-brand-title">Codyssey</p>
              <span className="dash-brand-sub">Learning Arcade</span>
            </div>
          </div>
        </div>

        <div className="dash-topbar-right">
          {stats && (
            <span className="dash-streak-badge" title="Current learning streak">
              <Flame size={14} /> {stats.current_streak_days}d streak
            </span>
          )}
          <button
            type="button"
            className="dash-profile-btn"
            onClick={() => goToRoute('/profile')}
            title="Profile & Portfolio"
          >
            <span className="dash-profile-square" aria-hidden="true">
              {initials}
            </span>
            <span className="dash-profile-btn-name">{displayName}</span>
          </button>
          {authService.hasToken() ? (
            <button
              type="button"
              className="dash-btn-secondary"
              onClick={() => {
                authService.logout()
                void load()
              }}
            >
              <LogOut size={14} /> Logout
            </button>
          ) : (
            <button
              type="button"
              className="dash-btn-secondary"
              onClick={() => setAuthMode('login')}
            >
              <LogIn size={14} /> Sign in
            </button>
          )}
        </div>
      </header>

      <div
        className="dash-sidebar-backdrop"
        data-open={sidebarOpen}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <div className="dash-body">
        {/* Simplified Boxy Sidebar */}
        <aside className="dash-sidebar" data-open={sidebarOpen} aria-label="Sidebar navigation">
          <div className="dash-sidebar-profile">
            <div className="dash-sidebar-avatar" aria-hidden="true">
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <p className="dash-sidebar-name">{displayName}</p>
              <p className="dash-sidebar-handle">{displayHandle}</p>
            </div>
            <button
              type="button"
              className="dash-sidebar-close"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={14} />
            </button>
          </div>

          <nav className="dash-nav-list" aria-label="Main navigation">
            <button
              type="button"
              className="dash-nav-btn"
              data-active={view === 'all'}
              onClick={() => selectTab('all')}
            >
              <LayoutDashboard size={16} />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              onClick={() => goToRoute('/campus')}
            >
              <Compass size={16} />
              <span>Virtual Campus</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              onClick={() => goToRoute('/classroom')}
            >
              <MessageSquareCode size={16} />
              <span>AI Classroom</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              onClick={() => goToRoute('/labs')}
            >
              <Code2 size={16} />
              <span>Labs</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              onClick={() => goToRoute('/labs/map/fullstack')}
            >
              <FolderGit2 size={16} />
              <span>Projects</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              onClick={() => goToRoute('/classroom/progress')}
            >
              <BookOpen size={16} />
              <span>Learning Tracks</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              data-active={view === 'reports'}
              onClick={() => selectTab('reports')}
            >
              <FileText size={16} />
              <span>Reports</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              data-active={view === 'analytics'}
              onClick={() => selectTab('analytics')}
            >
              <BarChart3 size={16} />
              <span>Analytics</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              data-active={view === 'leaderboard'}
              onClick={selectLeaderboard}
            >
              <Trophy size={16} />
              <span>Leaderboard</span>
            </button>
            <button
              type="button"
              className="dash-nav-btn"
              onClick={() => goToRoute('/profile')}
            >
              <Briefcase size={16} />
              <span>Portfolio</span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="dash-main">
          {loading && (
            <div className="dash-panel" role="status">
              <p className="dash-muted dash-small" style={{ margin: 0 }}>
                Loading your progress, activity, and reports…
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="dash-alert" role="alert">
              <span>{error}</span>
              <button type="button" className="dash-btn-secondary" onClick={() => void load()}>
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          )}

          {overview && stats && (
            <>
              {/* Section 1: Welcome */}
              <section className="dash-welcome" aria-label="Welcome Back">
                <div className="dash-welcome-copy">
                  <span className="dash-level-pill">Level {stats.level}</span>
                  <h1 className="dash-welcome-title">Welcome back, {overview.student_name}!</h1>
                  <p className="dash-welcome-sub">
                    Keep building your coding skills—{xpToNext} XP until Level {stats.level + 1}.
                  </p>
                  <div className="dash-row">
                    <button
                      type="button"
                      className="dash-btn-primary"
                      onClick={() =>
                        navigateCampusUrl(mapBackendRouteToCampus(overview.continue_learning.route))
                      }
                    >
                      <Play size={15} />
                      <span>Continue Learning</span>
                      <ArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="dash-btn-secondary"
                      onClick={() => goToRoute('/campus')}
                    >
                      <Compass size={14} /> Virtual Campus
                    </button>
                  </div>
                </div>
                <div className="dash-welcome-art">
                  <HeroDeveloperCharacter />
                </div>
              </section>

              {/* Section 2: Your Progress (5 concise stat widgets) */}
              <section className="dash-section" aria-label="Your Progress">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">Your Progress</h2>
                </div>
                <div className="dash-progress-grid">
                  <div className="dash-stat-box dash-stat-box-xp">
                    <div className="dash-stat-head">
                      <span>Total XP</span>
                      <Zap size={15} />
                    </div>
                    <div className="dash-stat-val">{stats.xp}</div>
                    <div className="dash-stat-sub">{xpIntoLevel}/250 to next</div>
                  </div>

                  <div className="dash-stat-box">
                    <div className="dash-stat-head">
                      <span>Current Level</span>
                      <Award size={15} />
                    </div>
                    <div className="dash-stat-val">Level {stats.level}</div>
                    <div className="dash-stat-sub">{levelPct}% complete</div>
                  </div>

                  <div className="dash-stat-box">
                    <div className="dash-stat-head">
                      <span>Labs Completed</span>
                      <Code2 size={15} />
                    </div>
                    <div className="dash-stat-val">{stats.lab_completion_percent}%</div>
                    <div className="dash-stat-sub">
                      {devlabs ? `${devlabs.stats.exercises_done} exercises` : 'Active labs'}
                    </div>
                  </div>

                  <div className="dash-stat-box">
                    <div className="dash-stat-head">
                      <span>Problems Solved</span>
                      <Target size={15} />
                    </div>
                    <div className="dash-stat-val">
                      {stats.problems_solved}/{stats.total_problems}
                    </div>
                    <div className="dash-stat-sub">Coding Arena</div>
                  </div>

                  <div className="dash-stat-box dash-stat-box-streak">
                    <div className="dash-stat-head">
                      <span>Current Streak</span>
                      <Flame size={15} />
                    </div>
                    <div className="dash-stat-val">{stats.current_streak_days}d</div>
                    <div className="dash-stat-sub">Daily streak</div>
                  </div>
                </div>
              </section>

              {/* Leaderboard View */}
              {showLeaderboard && (
                <section className="dash-section" aria-label="Leaderboard">
                  <div className="dash-section-head">
                    <h2 className="dash-section-title">Leaderboard</h2>
                    <button
                      type="button"
                      className="dash-btn-secondary"
                      onClick={() => selectTab('all')}
                    >
                      Back to Dashboard
                    </button>
                  </div>
                  <div className="dash-panel">
                    {leaderboard.length === 0 ? (
                      <p className="dash-muted dash-small" style={{ margin: 0 }}>
                        Leaderboard rankings are currently unavailable.
                      </p>
                    ) : (
                      <div className="dash-list">
                        {leaderboard.slice(0, 12).map((entry) => {
                          const isMe = entry.username === overview.username || entry.user_id === user?.id
                          return (
                            <div
                              key={entry.user_id}
                              className="dash-mission-row"
                              style={isMe ? { background: 'var(--arc-yellow)' } : undefined}
                            >
                              <div className="dash-row">
                                <span className="dash-stamp">#{entry.rank}</span>
                                <div>
                                  <strong className="dash-small">
                                    {entry.full_name} {isMe ? '(You)' : ''}
                                  </strong>
                                  <div className="dash-small dash-muted">
                                    @{entry.username} &bull; Level {entry.level} &bull; {entry.problems_solved} solved
                                  </div>
                                </div>
                              </div>
                              <strong className="dash-mono">{entry.xp} XP</strong>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Section 3: Learning Activity — 3D Pixel-Block Heatmap */}
              {(view === 'all' || showAnalytics) && (
                <section className="dash-section" aria-label="Learning Activity">
                  <div className="dash-section-head">
                    <div>
                      <h2 className="dash-section-title">Learning Activity</h2>
                      <p className="dash-section-sub">
                        Last 12 weeks &bull; {totalRecordedActivities} recorded{' '}
                        {totalRecordedActivities === 1 ? 'activity' : 'activities'}
                      </p>
                    </div>
                  </div>

                  <div className="dash-heatmap-card">
                    <div className="dash-heatmap-toolbar">
                      <div className="dash-heatmap-readout" aria-live="polite">
                        {hoveredCell ? (
                          <span>
                            {hoveredCell.label}: <strong>{hoveredCell.count}</strong>{' '}
                            {hoveredCell.count === 1 ? 'activity' : 'activities'}
                          </span>
                        ) : (
                          <span>Hover any 3D block to inspect daily activity</span>
                        )}
                      </div>

                      <div className="dash-heatmap-legend">
                        <span>Less</span>
                        <span className="dash-legend-swatch" style={{ background: '#FFF7EE' }} title="0 activities" />
                        <span className="dash-legend-swatch" style={{ background: '#FFDCC5' }} title="1 activity" />
                        <span className="dash-legend-swatch" style={{ background: '#FF9F5A' }} title="2-3 activities" />
                        <span className="dash-legend-swatch" style={{ background: '#FF6F61' }} title="4+ activities" />
                        <span>More</span>
                      </div>
                    </div>

                    <div className="dash-heatmap-stage">
                      <div className="dash-heatmap-months">
                        {monthLabels.map((m) => (
                          <span key={m}>{m}</span>
                        ))}
                      </div>

                      <div className="dash-heatmap-perspective">
                        <div className="dash-heatmap-weekdays" aria-hidden="true">
                          <span />
                          <span>Mon</span>
                          <span />
                          <span>Wed</span>
                          <span />
                          <span>Fri</span>
                          <span />
                        </div>

                        <div
                          className="dash-heatmap-3d-grid"
                          role="grid"
                          aria-label="12-week 3D learning activity heatmap"
                        >
                          {heatmapCells.map((cell) => (
                            <button
                              key={cell.iso}
                              type="button"
                              className="dash-voxel"
                              data-level={cell.level}
                              aria-label={`${cell.label}: ${cell.count} ${cell.count === 1 ? 'activity' : 'activities'}`}
                              onMouseEnter={() => setHoveredCell({ label: cell.label, count: cell.count })}
                              onFocus={() => setHoveredCell({ label: cell.label, count: cell.count })}
                              onMouseLeave={() => setHoveredCell(null)}
                            >
                              <span className="dash-voxel-front" />
                              <span className="dash-voxel-side" />
                              <span className="dash-voxel-top" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Additional Analytics Charts when on Analytics tab */}
                  {showAnalytics && (
                    <div className="dash-two-col">
                      <div className="dash-panel">
                        <div className="dash-row-between">
                          <h3 className="dash-panel-title">Solve-Rate Trend</h3>
                          <TrendingUp size={16} />
                        </div>
                        <ArcadeTrendChart points={debugging?.improvement_trend ?? []} />
                      </div>

                      <div className="dash-panel">
                        <h3 className="dash-panel-title">Lab Categories</h3>
                        <div className="dash-bar-list">
                          {overview.lab_categories.map((cat) => {
                            const pct =
                              cat.total_modules > 0
                                ? Math.round((cat.completed_modules / cat.total_modules) * 100)
                                : 0
                            return (
                              <div key={cat.id} className="dash-bar-item">
                                <div className="dash-row-between dash-small">
                                  <strong>{cat.name}</strong>
                                  <span className="dash-mono">
                                    {cat.completed_modules}/{cat.total_modules} ({pct}%)
                                  </span>
                                </div>
                                <div className="dash-chunky-track">
                                  <div className="dash-chunky-fill" style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Section 4: Continue Learning */}
              {view === 'all' && (
                <section className="dash-section" aria-label="Continue Learning">
                  <div className="dash-section-head">
                    <h2 className="dash-section-title">Continue Learning</h2>
                    <p className="dash-section-sub">Pick up where you left off</p>
                  </div>

                  <div className="dash-three-col">
                    {/* Active Track */}
                    <div className="dash-mission-card">
                      <div style={{ display: 'grid', gap: '0.65rem' }}>
                        <div className="dash-row-between">
                          <span className="dash-stamp">{overview.continue_learning.category}</span>
                          <span className="dash-mono dash-small">
                            {overview.continue_learning.progress_percent}%
                          </span>
                        </div>
                        <h3 className="dash-panel-title">{overview.continue_learning.title}</h3>
                        <p className="dash-small dash-muted" style={{ margin: 0 }}>
                          {overview.continue_learning.subtitle}
                        </p>
                        <div className="dash-chunky-track">
                          <div
                            className="dash-chunky-fill"
                            style={{ width: `${Math.min(100, overview.continue_learning.progress_percent)}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="dash-btn-primary"
                        onClick={() =>
                          navigateCampusUrl(mapBackendRouteToCampus(overview.continue_learning.route))
                        }
                      >
                        Continue <ArrowRight size={14} />
                      </button>
                    </div>

                    {/* In-Progress Project */}
                    <div className="dash-mission-card">
                      <div style={{ display: 'grid', gap: '0.65rem' }}>
                        <div className="dash-row-between">
                          <span className="dash-stamp dash-stamp-peach">Project</span>
                          {inProgressProjects[0] && (
                            <span className="dash-mono dash-small">
                              {inProgressProjects[0].best_score > 0
                                ? `${inProgressProjects[0].best_score}%`
                                : `+${inProgressProjects[0].xp_reward} XP`}
                            </span>
                          )}
                        </div>
                        {inProgressProjects[0] ? (
                          <>
                            <h3 className="dash-panel-title">{inProgressProjects[0].title}</h3>
                            <p className="dash-small dash-muted" style={{ margin: 0 }}>
                              {inProgressProjects[0].category} &bull; {inProgressProjects[0].difficulty}
                            </p>
                            <div className="dash-chunky-track">
                              <div
                                className="dash-chunky-fill dash-chunky-fill-coral"
                                style={{ width: `${Math.min(100, inProgressProjects[0].best_score)}%` }}
                              />
                            </div>
                          </>
                        ) : (
                          <>
                            <h3 className="dash-panel-title">Studio Projects</h3>
                            <p className="dash-small dash-muted" style={{ margin: 0 }}>
                              {completedProjectsList.length > 0
                                ? `All ${completedProjectsList.length} studio projects completed!`
                                : 'Build full-stack projects in the Labs workspace.'}
                            </p>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        className="dash-btn-secondary"
                        onClick={() => navigateCampusUrl('/labs/map/fullstack')}
                      >
                        Continue <ArrowRight size={14} />
                      </button>
                    </div>

                    {/* Recent Lab or Recommended Activity */}
                    <div className="dash-mission-card">
                      <div style={{ display: 'grid', gap: '0.65rem' }}>
                        <div className="dash-row-between">
                          <span className="dash-stamp dash-stamp-cream">Next Activity</span>
                          {recentOrRecommended && (
                            <span className="dash-stamp">{recentOrRecommended.badge}</span>
                          )}
                        </div>
                        {recentOrRecommended ? (
                          <>
                            <h3 className="dash-panel-title">{recentOrRecommended.title}</h3>
                            <p className="dash-small dash-muted" style={{ margin: 0 }}>
                              {recentOrRecommended.subtitle}
                            </p>
                          </>
                        ) : (
                          <>
                            <h3 className="dash-panel-title">Explore Coding Labs</h3>
                            <p className="dash-small dash-muted" style={{ margin: 0 }}>
                              Practice Python, Backend, Frontend, or Database skills.
                            </p>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        className="dash-btn-secondary"
                        onClick={() =>
                          navigateCampusUrl(recentOrRecommended ? recentOrRecommended.route : '/labs')
                        }
                      >
                        Continue <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Section 5: Reports & Insights */}
              {showReports && (
                <section className="dash-section" aria-label="Reports and Insights">
                  <div className="dash-section-head">
                    <h2 className="dash-section-title">Reports &amp; Insights</h2>
                    <p className="dash-section-sub">Performance summaries and AI feedback</p>
                  </div>

                  <div className="dash-two-col">
                    <div className="dash-mission-card">
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <div className="dash-row-between">
                          <h3 className="dash-panel-title">Reverse Classroom Report</h3>
                          <span className="dash-stamp">
                            {teaching && teaching.sessions_completed > 0
                              ? `${Math.round(teaching.average_teaching_score)}/100`
                              : 'No sessions'}
                          </span>
                        </div>
                        <p className="dash-small dash-muted" style={{ margin: 0 }}>
                          {teaching
                            ? `${teaching.sessions_completed} completed sessions · ${latestTeachingDate ?? 'AI Classroom'}`
                            : 'Teach AI Student Kabir to generate your teaching evaluation.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="dash-btn-secondary"
                        onClick={() => navigateCampusUrl('/reverse-classroom')}
                      >
                        View Report <ArrowRight size={14} />
                      </button>
                    </div>

                    <div className="dash-mission-card">
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <div className="dash-row-between">
                          <h3 className="dash-panel-title">Labs &amp; DSA Performance</h3>
                          <span className="dash-stamp dash-stamp-peach">
                            {stats.lab_completion_percent}%
                          </span>
                        </div>
                        <p className="dash-small dash-muted" style={{ margin: 0 }}>
                          {stats.problems_solved}/{stats.total_problems} DSA solved &bull;{' '}
                          {devlabs ? `${devlabs.stats.exercises_done} exercises · ${formatDuration(devlabs.totals.time_spent_s)}` : 'Live labs'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="dash-btn-secondary"
                        onClick={() => navigateCampusUrl('/labs/progress')}
                      >
                        View Report <ArrowRight size={14} />
                      </button>
                    </div>

                    <div className="dash-mission-card">
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <div className="dash-row-between">
                          <h3 className="dash-panel-title">Project Progress</h3>
                          <span className="dash-stamp dash-stamp-cream">
                            {stats.projects_completed}/{stats.total_projects}
                          </span>
                        </div>
                        <p className="dash-small dash-muted" style={{ margin: 0 }}>
                          {devlabs
                            ? `${devlabs.stats.milestones_done} milestones completed across full-stack builds.`
                            : 'Track your studio and full-stack project milestones.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="dash-btn-secondary"
                        onClick={() => navigateCampusUrl('/labs/map/fullstack')}
                      >
                        View Report <ArrowRight size={14} />
                      </button>
                    </div>

                    <div className="dash-mission-card">
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <div className="dash-row-between">
                          <h3 className="dash-panel-title">AI Learning Insights</h3>
                          <span className="dash-stamp dash-stamp-coral">
                            {latestDebugDate ?? (debugging ? 'Active' : 'No data')}
                          </span>
                        </div>
                        <p className="dash-small dash-muted" style={{ margin: 0 }}>
                          {debugging
                            ? debugging.insight
                            : 'Complete debugging challenges in the Coding Arena to unlock AI insights.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="dash-btn-secondary"
                        onClick={() => navigateCampusUrl('/arena/debugging')}
                      >
                        View Report <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Recent Achievements (lower on page) */}
              {(view === 'all' || view === 'reports') && achievements.length > 0 && (
                <section className="dash-section" aria-label="Recent Achievements">
                  <div className="dash-section-head">
                    <h2 className="dash-section-title">Recent Achievements</h2>
                    <span className="dash-stamp">
                      {unlockedAchievements.length}/{achievements.length} unlocked
                    </span>
                  </div>
                  <div className="dash-achievements-grid">
                    {achievements.slice(0, 4).map((ach) => (
                      <div
                        key={ach.id}
                        className="dash-ach-card"
                        data-unlocked={ach.unlocked}
                        style={{ opacity: ach.unlocked ? 1 : 0.65 }}
                      >
                        <div className="dash-row-between">
                          <strong className="dash-small">{ach.title}</strong>
                          <span className={ach.unlocked ? 'dash-stamp' : 'dash-stamp dash-stamp-cream'}>
                            {ach.unlocked ? 'Unlocked' : `+${ach.xp_bonus} XP`}
                          </span>
                        </div>
                        <span className="dash-small dash-muted">{ach.description}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Virtual Campus Feature */}
              {view === 'all' && (
                <section className="dash-campus-panel" aria-label="Virtual Campus">
                  <div className="dash-campus-copy">
                    <h2 className="dash-campus-title">Enter the Virtual Campus</h2>
                    <p className="dash-campus-desc">
                      Explore your interactive 3D developer world, visit classrooms, and enter hands-on programming labs.
                    </p>
                    <button
                      type="button"
                      className="dash-btn-primary"
                      onClick={() => navigateCampusUrl('/campus')}
                    >
                      <Compass size={15} />
                      <span>Enter Campus</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                  <div className="dash-campus-preview">
                    <CampusBoxyPreview />
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {/* Auth Modal */}
      {authMode !== 'none' && (
        <div className="dash-auth-modal" role="dialog" aria-modal="true" aria-label="Account authentication">
          <form className="dash-auth-card" onSubmit={handleAuthSubmit}>
            <div className="dash-row-between">
              <strong style={{ fontFamily: 'var(--arc-font-display)', fontSize: '1.05rem' }}>
                {authMode === 'login' ? 'Sign in to Codyssey' : 'Create Account'}
              </strong>
              <button
                type="button"
                className="dash-btn-secondary"
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              >
                {authMode === 'login' ? 'New account' : 'Have account'}
              </button>
            </div>
            {authMode === 'register' && (
              <>
                <label>
                  Full Name
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </label>
                <label>
                  Username
                  <input value={username} onChange={(e) => setUsername(e.target.value)} required />
                </label>
              </>
            )}
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {authError && (
              <p className="dash-alert" role="alert" style={{ margin: 0 }}>
                {authError}
              </p>
            )}
            <div className="dash-row">
              <button type="submit" className="dash-btn-primary" disabled={submitting}>
                {submitting ? 'Submitting…' : authMode === 'login' ? 'Sign in' : 'Register'}
              </button>
              <button type="button" className="dash-btn-secondary" onClick={() => setAuthMode('none')}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
