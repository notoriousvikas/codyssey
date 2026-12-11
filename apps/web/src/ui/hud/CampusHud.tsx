import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Compass, Flame, Sparkles, Trophy, Wallet } from 'lucide-react'
import { useCampusStore } from '../../state/useCampusStore'
import { getGraphicsPreset } from '../../world/config/graphics'
import { navigateCampusUrl } from '../../features/edu/campusRouter'
import { dashboardService } from '../../features/edu/services/dashboardService'
import { labsService } from '../../features/edu/services/labsService'
import type { AchievementItem, DashboardResponse } from '../../features/edu/types/api'

export function CampusHud() {
  const graphics = useCampusStore((state) => state.graphicsPreset)
  const setGraphics = useCampusStore((state) => state.setGraphicsPreset)
  const [walletOpen, setWalletOpen] = useState(false)
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null)
  const [achievements, setAchievements] = useState<AchievementItem[]>([])
  const [walletLoading, setWalletLoading] = useState(false)
  const [walletError, setWalletError] = useState<string | null>(null)
  const walletDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = walletDialogRef.current
    if (!dialog) return
    if (walletOpen && !dialog.open) {
      dialog.showModal()
      setWalletLoading(true)
      setWalletError(null)
      Promise.all([dashboardService.getDashboard(), labsService.getAchievements().catch(() => [])])
        .then(([dash, achs]) => {
          setDashboard(dash)
          setAchievements(achs)
        })
        .catch((err) => {
          setWalletError(err instanceof Error ? err.message : 'Unable to load XP & rewards.')
        })
        .finally(() => setWalletLoading(false))
    } else if (!walletOpen && dialog.open) {
      dialog.close()
    }
  }, [walletOpen])

  const unlocked = achievements.filter((a) => a.unlocked)

  return (
    <header className="campus-header">
      <div className="campus-brand">
        <Compass aria-hidden="true" size={24} strokeWidth={1.5} />
        <div>
          <p className="wordmark">CODYSSEY</p>
          <h1>Knowledge Campus</h1>
        </div>
      </div>

      <div className="edu-row">
        <button type="button" onClick={() => navigateCampusUrl('/')}>
          <ArrowLeft size={15} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          Dashboard
        </button>
        <button type="button" onClick={() => setWalletOpen(true)}>
          <Wallet size={15} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          Campus Wallet
        </button>
        <label className="field graphics-field">
          <span>Graphics</span>
          <select value={graphics} onChange={(event) => setGraphics(getGraphicsPreset(event.currentTarget.value))}>
            <option value="low">Low</option>
            <option value="balanced">Balanced</option>
            <option value="high">High</option>
          </select>
        </label>
      </div>

      <dialog
        ref={walletDialogRef}
        aria-labelledby="campus-wallet-title"
        className="activity-dialog"
        onCancel={(event) => {
          event.preventDefault()
          setWalletOpen(false)
        }}
      >
        <h2 id="campus-wallet-title">Campus Wallet &amp; Rewards</h2>
        {walletLoading && <p className="edu-muted" role="status">Loading XP balance and rewards…</p>}
        {walletError && <p className="edu-alert" role="alert">{walletError}</p>}
        {dashboard && (
          <div className="edu-panel">
            <div className="edu-stat-grid">
              <div className="edu-stat">
                <span className="edu-muted"><Sparkles size={13} /> XP Balance</span>
                <strong>{dashboard.stats.xp} XP</strong>
              </div>
              <div className="edu-stat">
                <span className="edu-muted">Level</span>
                <strong>Level {dashboard.stats.level}</strong>
              </div>
              <div className="edu-stat">
                <span className="edu-muted"><Flame size={13} /> Streak</span>
                <strong>{dashboard.stats.current_streak_days} days</strong>
              </div>
              <div className="edu-stat">
                <span className="edu-muted"><Trophy size={13} /> Rewards</span>
                <strong>{unlocked.length} / {achievements.length}</strong>
              </div>
            </div>

            <div className="edu-card">
              <h4>Unlocked Rewards &amp; Milestones</h4>
              {unlocked.length === 0 ? (
                <p className="edu-muted edu-small">
                  Complete labs, DSA challenges, and Reverse Classroom sessions to earn XP and unlock rewards.
                </p>
              ) : (
                <div className="edu-list">
                  {unlocked.map((item) => (
                    <div key={item.id} className="edu-row-between">
                      <span className="edu-small"><strong>{item.title}</strong> — {item.description}</span>
                      <span className="edu-small">+{item.xp_bonus} XP</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        <button type="button" onClick={() => setWalletOpen(false)}>Return to world</button>
      </dialog>
    </header>
  )
}
