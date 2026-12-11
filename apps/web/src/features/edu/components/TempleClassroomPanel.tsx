import { lazy, Suspense, useEffect, useState } from 'react'
import { Award, BookOpen, Cpu } from 'lucide-react'
import { dashboardService } from '../services/dashboardService'
import { labsService } from '../services/labsService'
import { navigateCampusUrl, parseCampusRoute } from '../campusRouter'
import type { DashboardResponse, LabListItem } from '../types/api'

const LearningActivity = lazy(() => import('../../learning/LearningActivity'))

export default function TempleClassroomPanel() {
  const [tab, setTab] = useState<'sensei' | 'progress'>(() => parseCampusRoute().classroomTab ?? 'sensei')
  const [overview, setOverview] = useState<DashboardResponse | null>(null)
  const [labs, setLabs] = useState<LabListItem[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (tab !== 'progress') return
    let cancelled = false
    Promise.all([
      dashboardService.getDashboard(),
      labsService.listLabs(),
    ])
      .then(([dash, labList]) => {
        if (!cancelled) {
          setOverview(dash)
          setLabs(labList)
          setError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Progress service unavailable.')
      })
    return () => {
      cancelled = true
    }
  }, [tab])

  return (
    <div className="edu-panel">
      <div className="edu-row">
        <button type="button" data-active={tab === 'sensei'} onClick={() => { setTab('sensei'); navigateCampusUrl('/classroom') }}>
          <BookOpen size={14} /> Sensei&apos;s Python Classroom
        </button>
        <button type="button" data-active={tab === 'progress'} onClick={() => { setTab('progress'); navigateCampusUrl('/classroom/progress') }}>
          <Award size={14} /> Learning Progress &amp; CS/AI Tracks
        </button>
      </div>

      {tab === 'sensei' && (
        <Suspense fallback={<p className="edu-muted" role="status">Loading Python lesson…</p>}>
          <LearningActivity mode="teacher" />
        </Suspense>
      )}

      {tab === 'progress' && (
        <div className="edu-panel">
          {error && <p className="edu-alert" role="alert">{error}</p>}
          {overview && (
            <div className="edu-stat-grid">
              <div className="edu-stat">
                <span className="edu-muted">Solved Problems</span>
                <strong>{overview.stats.problems_solved} / {overview.stats.total_problems}</strong>
              </div>
              <div className="edu-stat">
                <span className="edu-muted">Lab Completion</span>
                <strong>{overview.stats.lab_completion_percent}%</strong>
              </div>
              <div className="edu-stat">
                <span className="edu-muted">Completed Projects</span>
                <strong>{overview.stats.projects_completed} / {overview.stats.total_projects}</strong>
              </div>
            </div>
          )}

          {labs.length > 0 && (
            <div className="edu-card">
              <h4><Cpu size={14} /> CS &amp; AI/ML Concept Labs</h4>
              <div className="edu-list">
                {labs.map((lab) => (
                  <div key={lab.id} className="edu-list-item">
                    <div>
                      <strong>{lab.title}</strong>
                      <div className="edu-muted edu-small">{lab.category} · {lab.difficulty} · {lab.xp_reward} XP</div>
                    </div>
                    <span className="edu-tag">{lab.completed ? 'Completed' : 'Available'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
