import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  FileCode2,
  Flame,
  FolderGit2,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Terminal,
  Trophy,
  Unlock,
  XCircle,
} from 'lucide-react'
import { arenaService } from '../services/arenaService'
import { devlabsService } from '../services/devlabsService'
import { navigateCampusUrl, parseCampusRoute } from '../campusRouter'
import MonacoCodeEditor, { inferMonacoLanguage } from './MonacoCodeEditor'
import { InlineMarkdown, MarkdownText } from './MarkdownText'
import DebuggingDuelsPanel from './DebuggingDuelsPanel'
import { LAB_ZONES, type LabNode, type LabView, type LabZoneId } from './LabsJourneyTypes'
import type { ProblemDetail, ProblemListItem, RunCodeResponse, SubmissionRecord, SupportedLanguage } from '../types/api'
import type {
  DatabaseOverview,
  DevLabDashboard,
  MongoChallengeSubmitResult,
  MongoQueryResult,
  RunWorkspaceResponse,
  TechDetail,
  TestWorkspaceResponse,
  WorkspaceDetail,
} from '../types/devlabs'

const LearningActivity = lazy(() => import('../../learning/LearningActivity'))

function normalizeStatus(status?: string): 'completed' | 'in_progress' | 'available' {
  if (status === 'completed' || status === 'passed' || status === 'solved') return 'completed'
  if (status === 'in_progress' || status === 'attempted') return 'in_progress'
  return 'available'
}

export default function LabsWorkshopPanel() {
  const initialRoute = useRef(parseCampusRoute())
  const restoredFromUrl = useRef(false)

  const [view, setView] = useState<LabView>(initialRoute.current.labView ?? 'entrance')
  const [showDebugging, setShowDebugging] = useState(false)
  const [carouselIndex, setCarouselIndex] = useState(1) // 0: Explore Labs, 1: Continue Journey, 2: My Progress
  const [editorFullPage, setEditorFullPage] = useState(true)
  const [activeZone, setActiveZone] = useState<LabZoneId>(initialRoute.current.labZone ?? 'backend')
  const [selectedNode, setSelectedNode] = useState<LabNode | null>(null)
  const [activeNode, setActiveNode] = useState<LabNode | null>(null)

  // Real backend catalog & progress state
  const [dashboard, setDashboard] = useState<DevLabDashboard | null>(null)
  const [techDetails, setTechDetails] = useState<TechDetail[]>([])
  const [dbOverview, setDbOverview] = useState<DatabaseOverview | null>(null)
  const [dsaProblems, setDsaProblems] = useState<ProblemListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Existing DevLabs Workspace state (preserved intact)
  const [ws, setWs] = useState<WorkspaceDetail | null>(null)
  const [files, setFiles] = useState<Record<string, string>>({})
  const [activeFile, setActiveFile] = useState('')
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [running, setRunning] = useState(false)
  const [testing, setTesting] = useState(false)
  const [runResp, setRunResp] = useState<RunWorkspaceResponse | null>(null)
  const [testResp, setTestResp] = useState<TestWorkspaceResponse | null>(null)
  const [execError, setExecError] = useState<string | null>(null)
  const [guideTab, setGuideTab] = useState<'statement' | 'hints' | 'solution'>('statement')
  const [consoleTab, setConsoleTab] = useState<'tests' | 'output' | 'http'>('tests')
  const [reqMethod, setReqMethod] = useState('GET')
  const [reqUrl, setReqUrl] = useState('/health')
  const [reqBody, setReqBody] = useState('{\n  "name": "Keyboard",\n  "price": 99\n}')

  // Existing Database Lab state (preserved intact)
  const [mongoQuery, setMongoQuery] = useState('db.products.find({}).limit(5)')
  const [mongoResult, setMongoResult] = useState<MongoQueryResult | null>(null)
  const [selectedDbChallengeId, setSelectedDbChallengeId] = useState<string>('')
  const [dbSubmitResp, setDbSubmitResp] = useState<MongoChallengeSubmitResult | null>(null)
  const [dbError, setDbError] = useState<string | null>(null)

  // Existing DSA Workspace state (preserved intact)
  const [problem, setProblem] = useState<ProblemDetail | null>(null)
  const [dsaLang, setDsaLang] = useState<SupportedLanguage>('python')
  const [dsaCode, setDsaCode] = useState('')
  const [dsaRunning, setDsaRunning] = useState(false)
  const [dsaSubmitting, setDsaSubmitting] = useState(false)
  const [dsaRunOut, setDsaRunOut] = useState<RunCodeResponse | null>(null)
  const [dsaSubOut, setDsaSubOut] = useState<SubmissionRecord | null>(null)
  const [dsaError, setDsaError] = useState<string | null>(null)

  const saveTimerRef = useRef<number | null>(null)

  const loadAllLabsData = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [dash, techs, dbData, dsaData] = await Promise.all([
        devlabsService.getDashboard(),
        devlabsService.listTechnologies(),
        devlabsService.getDatabaseOverview().catch(() => null),
        arenaService.listProblems({ page: 1, page_size: 20 }).catch(() => null),
      ])
      const details = await Promise.all(
        techs.map((t) => devlabsService.getTechnology(t.id)),
      )
      setDashboard(dash)
      setTechDetails(details)
      setDbOverview(dbData)
      if (dsaData) setDsaProblems(dsaData.items)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach Labs backend (port 4000).')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAllLabsData()
  }, [loadAllLabsData])

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    }
  }, [])

  // Build real game-map nodes from actual backend curriculum
  const nodesByZone = useMemo(() => {
    const grouped: Record<LabZoneId, LabNode[]> = {
      backend: [],
      frontend: [],
      database: [],
      fullstack: [],
      dsa: [],
    }

    for (const detail of techDetails) {
      const zone: LabZoneId = detail.tech.category === 'frontend' ? 'frontend' : 'backend'
      const moduleById = new Map(detail.roadmap.map((m) => [m.id, m]))
      const seenEx = new Set<string>()
      const orderedExercises: Array<NonNullable<(typeof detail.exercises)[string]>> = []
      for (const m of detail.roadmap) {
        for (const eid of m.exercise_ids) {
          const ex = detail.exercises[eid]
          if (ex && !seenEx.has(ex.id)) {
            seenEx.add(ex.id)
            orderedExercises.push(ex)
          }
        }
      }
      for (const ex of Object.values(detail.exercises)) {
        if (!seenEx.has(ex.id)) {
          seenEx.add(ex.id)
          orderedExercises.push(ex)
        }
      }

      for (const ex of orderedExercises) {
        const mod = moduleById.get(ex.module)
        grouped[zone].push({
          key: `ex:${detail.tech.id}:${ex.id}`,
          zone,
          kind: 'exercise',
          title: ex.title,
          subtitle: `${detail.tech.label}${mod ? ` · ${mod.title}` : ''}`,
          description: mod?.summary || `${detail.tech.description}`,
          difficulty: ex.difficulty,
          xp: ex.xp,
          status: normalizeStatus(ex.status),
          progressLabel: `${ex.best_passed}/${ex.total} tests · ${ex.attempts} attempts`,
          skills: mod?.skills || detail.tech.stack,
          tasks: [`Complete ${ex.total} automated test cases`, `Estimated ~${ex.minutes} min`],
          techId: detail.tech.id,
          itemId: ex.id,
        })
      }

      for (const proj of Object.values(detail.projects)) {
        grouped.fullstack.push({
          key: `proj:${detail.tech.id}:${proj.id}`,
          zone: 'fullstack',
          kind: 'project',
          title: proj.title,
          subtitle: `${detail.tech.label} · Project`,
          description: proj.summary,
          difficulty: proj.difficulty,
          xp: proj.xp,
          status: normalizeStatus(proj.status),
          progressLabel: `${proj.milestones.filter((m) => m.status === 'completed' || m.status === 'passed').length}/${proj.milestones.length} milestones`,
          skills: detail.tech.stack,
          tasks: proj.milestones.map((m) => `${m.title} (${m.tests} tests · ${m.xp} XP)`),
          techId: detail.tech.id,
          itemId: proj.id,
        })
      }
    }

    if (dbOverview) {
      for (const ch of dbOverview.challenges) {
        grouped.database.push({
          key: `db:${ch.id}`,
          zone: 'database',
          kind: 'database',
          title: ch.topic,
          subtitle: `MongoDB · ${ch.collection}`,
          description: ch.prompt,
          difficulty: ch.difficulty,
          xp: ch.xp,
          status: normalizeStatus(ch.status),
          progressLabel: `${ch.kind.toUpperCase()} query · ${ch.attempts} attempts`,
          skills: ['MongoDB', ch.collection, ch.kind],
          tasks: [ch.prompt, `Hint: ${ch.hint}`],
          itemId: ch.id,
        })
      }
    }

    grouped.dsa.push({
      key: 'python-lab:lists',
      zone: 'dsa',
      kind: 'python-lab',
      title: 'Python Lists & Indexing Lab',
      subtitle: 'Kaito’s Interactive Python Lab',
      description: 'Trace loop boundaries, list indexing, and off-by-one diagnostics in Python.',
      difficulty: 'beginner',
      xp: 50,
      status: 'available',
      progressLabel: 'Interactive Python sandbox',
      skills: ['Python', 'Lists', 'Loops'],
      tasks: ['Fix loop index boundaries', 'Pass public and hidden fixtures'],
    })

    for (const p of dsaProblems) {
      grouped.dsa.push({
        key: `dsa:${p.id}`,
        zone: 'dsa',
        kind: 'dsa',
        title: p.title,
        subtitle: `DSA Arena · #${p.number}`,
        description: `Solve ${p.title} across ${p.supported_languages.join(', ')}.`,
        difficulty: p.difficulty,
        xp: p.xp_reward,
        status: normalizeStatus(p.status),
        progressLabel: `${p.acceptance_rate}% acceptance`,
        skills: p.topics,
        tasks: ['Write solution in Monaco Editor', 'Pass all sample & hidden test cases'],
        slug: p.slug,
        itemId: p.id,
      })
    }

    return grouped
  }, [techDetails, dbOverview, dsaProblems])

  const allNodes = useMemo(
    () => LAB_ZONES.flatMap((z) => nodesByZone[z.id]),
    [nodesByZone],
  )

  const nextRecommendedNode = useMemo(
    () =>
      allNodes.find((n) => n.status === 'in_progress') ||
      allNodes.find((n) => n.status === 'available') ||
      allNodes[0] ||
      null,
    [allNodes],
  )

  const nextLabInZone = useMemo(() => {
    if (!activeNode) return null
    const list = nodesByZone[activeNode.zone]
    const idx = list.findIndex((n) => n.key === activeNode.key)
    if (idx === -1) return null
    return list[idx + 1] ?? null
  }, [activeNode, nodesByZone])

  const enterLabNode = useCallback(async (node: LabNode) => {
    setActiveNode(node)
    setSelectedNode(node)
    setActiveZone(node.zone)
    setExecError(null)
    setRunResp(null)
    setTestResp(null)
    setDbError(null)
    setDbSubmitResp(null)
    setMongoResult(null)
    setDsaError(null)
    setDsaRunOut(null)
    setDsaSubOut(null)
    setWs(null)
    setProblem(null)

    if ((node.kind === 'exercise' || node.kind === 'project') && node.techId && node.itemId) {
      try {
        const detail = await devlabsService.getWorkspace(node.techId, node.kind, node.itemId)
        setWs(detail)
        setFiles(detail.files)
        const keys = Object.keys(detail.files).sort()
        setActiveFile(keys[0] ?? '')
        setDirty(false)
        setGuideTab('statement')
        setConsoleTab('tests')
        setView('workspace')
        navigateCampusUrl(`/labs/workspace/${node.kind}/${encodeURIComponent(node.techId)}/${encodeURIComponent(node.itemId)}`)
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Could not open lab workspace.')
      }
      return
    }

    if (node.kind === 'database' && node.itemId) {
      setSelectedDbChallengeId(node.itemId)
      setView('workspace')
      navigateCampusUrl(`/labs/database/${encodeURIComponent(node.itemId)}`)
      return
    }

    if (node.kind === 'dsa' && node.slug) {
      try {
        const detail = await arenaService.getProblem(node.slug)
        setProblem(detail)
        const initialLang = (detail.starter_code[dsaLang]
          ? dsaLang
          : Object.keys(detail.starter_code)[0] || 'python') as SupportedLanguage
        setDsaLang(initialLang)
        setDsaCode(detail.starter_code[initialLang] || '')
        setView('workspace')
        navigateCampusUrl(`/labs/dsa/${encodeURIComponent(node.slug)}`)
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Could not load DSA problem.')
      }
      return
    }

    if (node.kind === 'python-lab') {
      setView('workspace')
      navigateCampusUrl('/labs/python')
    }
  }, [dsaLang])

  const goToLabView = useCallback((nextView: LabView, zone: LabZoneId = activeZone) => {
    setView(nextView)
    if (nextView === 'entrance') navigateCampusUrl('/labs')
    else if (nextView === 'map') navigateCampusUrl(`/labs/map/${zone}`)
    else if (nextView === 'progress') navigateCampusUrl('/labs/progress')
  }, [activeZone])

  // Restore workspace or selected node when refreshing on a /labs/* URL
  useEffect(() => {
    if (restoredFromUrl.current || loading || allNodes.length === 0) return
    restoredFromUrl.current = true
    const r = initialRoute.current
    if (r.labView === 'map') {
      const zoneNodes = nodesByZone[r.labZone ?? 'backend']
      if (zoneNodes[0]) setSelectedNode(zoneNodes[0])
      return
    }
    if (r.labView === 'workspace') {
      const match = allNodes.find((n) => {
        if (r.labKind === 'python-lab') return n.kind === 'python-lab'
        if (r.labKind === 'database') return n.kind === 'database' && (!r.labItemId || n.itemId === r.labItemId)
        if (r.labKind === 'dsa') return n.kind === 'dsa' && (!r.labSlug || n.slug === r.labSlug)
        return n.kind === r.labKind && n.techId === r.labTechId && n.itemId === r.labItemId
      })
      if (match) void enterLabNode(match)
      else goToLabView('map')
    }
  }, [loading, allNodes, nodesByZone, enterLabNode, goToLabView])

  // Existing workspace handlers (preserved intact)
  function handleCodeChange(nextCode: string) {
    if (!activeFile || !ws) return
    const nextFiles = { ...files, [activeFile]: nextCode }
    setFiles(nextFiles)
    setDirty(true)
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(() => {
      setSaving(true)
      void devlabsService
        .saveWorkspace(ws.tech.id, ws.kind, ws.id, nextFiles)
        .then(() => setDirty(false))
        .catch(() => {})
        .finally(() => setSaving(false))
    }, 900)
  }

  async function handleSaveNow() {
    if (!ws) return
    setSaving(true)
    try {
      await devlabsService.saveWorkspace(ws.tech.id, ws.kind, ws.id, files)
      setDirty(false)
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  async function handleReset() {
    if (!ws) return
    try {
      const res = await devlabsService.resetWorkspace(ws.tech.id, ws.kind, ws.id)
      setFiles(res.files)
      const keys = Object.keys(res.files).sort()
      if (!keys.includes(activeFile)) setActiveFile(keys[0] ?? '')
      setDirty(false)
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Reset failed.')
    }
  }

  async function handleRun(mode: 'run' | 'request') {
    if (!ws || running) return
    setRunning(true)
    setExecError(null)
    setConsoleTab(mode === 'request' ? 'http' : 'output')
    try {
      await devlabsService.saveWorkspace(ws.tech.id, ws.kind, ws.id, files).catch(() => {})
      const res = await devlabsService.runWorkspace(
        ws.tech.id,
        ws.kind,
        ws.id,
        mode === 'request'
          ? {
              files,
              mode,
              requests: [
                reqMethod === 'GET'
                  ? { method: reqMethod, url: reqUrl }
                  : { method: reqMethod, url: reqUrl, body: reqBody },
              ],
            }
          : { files, mode },
      )
      setRunResp(res)
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Execution failed.')
    } finally {
      setRunning(false)
    }
  }

  async function handleRunTests() {
    if (!ws || testing) return
    setTesting(true)
    setExecError(null)
    setConsoleTab('tests')
    try {
      await devlabsService.saveWorkspace(ws.tech.id, ws.kind, ws.id, files).catch(() => {})
      const res = await devlabsService.testWorkspace(ws.tech.id, ws.kind, ws.id, files)
      setTestResp(res)
      void loadAllLabsData()
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Test run failed.')
    } finally {
      setTesting(false)
    }
  }

  async function handleRevealSolution() {
    if (!ws || ws.kind !== 'exercise') return
    try {
      const res = await devlabsService.revealSolution(ws.tech.id, ws.id)
      setWs({ ...ws, explanation: res.explanation, solution_files: res.solution_files })
      setGuideTab('solution')
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Could not reveal solution.')
    }
  }

  async function handleRunMongoQuery() {
    setDbError(null)
    setDbSubmitResp(null)
    try {
      const res = await devlabsService.runMongoQuery(mongoQuery)
      setMongoResult(res)
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Query failed.')
    }
  }

  async function handleSubmitMongoChallenge() {
    if (!selectedDbChallengeId) return
    setDbError(null)
    try {
      const res = await devlabsService.submitMongoChallenge(selectedDbChallengeId, mongoQuery)
      setDbSubmitResp(res)
      void loadAllLabsData()
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Challenge submission failed.')
    }
  }

  async function handleDsaRun() {
    if (!problem || dsaRunning) return
    setDsaRunning(true)
    setDsaError(null)
    try {
      const res = await arenaService.runCode({ problem_id: problem.id, language: dsaLang, code: dsaCode })
      setDsaRunOut(res)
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
      const res = await arenaService.submitCode({ problem_id: problem.id, language: dsaLang, code: dsaCode })
      setDsaSubOut(res)
      void loadAllLabsData()
    } catch (err) {
      setDsaError(err instanceof Error ? err.message : 'Submission failed.')
    } finally {
      setDsaSubmitting(false)
    }
  }

  const completedCount = allNodes.filter((n) => n.status === 'completed').length
  const isCompletedWorkspace =
    Boolean(testResp?.all_passed) ||
    Boolean(dbSubmitResp?.passed) ||
    dsaSubOut?.verdict === 'Accepted'

  if (loading && allNodes.length === 0) {
    return <p className="edu-muted" role="status">Entering Labs District…</p>
  }

  if (showDebugging) {
    return <DebuggingDuelsPanel onBack={() => setShowDebugging(false)} />
  }

  return (
    <div className="edu-panel">
      {loadError && <p className="edu-alert" role="alert">{loadError}</p>}

      {/* 1. LABS ENTRANCE SCREEN */}
      {view === 'entrance' && (
        <div className="lab-entrance">
          <div className="lab-entrance-hero">
            <div>
              <p className="wordmark">INNOVATION LABS · DISTRICT</p>
              <h3>Choose Your Learning Journey</h3>
              <p className="edu-muted">
                Master Backend, Frontend, Database, Full-Stack, and DSA through connected hands-on coding stations.
              </p>
            </div>
            {dashboard && (
              <div className="edu-row" style={{ gap: '0.75rem', alignItems: 'center' }}>
                <button type="button" onClick={() => setShowDebugging(true)}>
                  <Bug size={14} /> AI Debugging
                </button>
                <div className="edu-stat">
                  <span className="edu-muted"><Sparkles size={13} /> Level {dashboard.level}</span>
                  <strong>{dashboard.xp} XP · {completedCount}/{allNodes.length} Labs</strong>
                </div>
              </div>
            )}
          </div>

          <div className="lab-carousel-shell">
            <button
              type="button"
              className="lab-carousel-nav"
              aria-label="Previous journey card"
              onClick={() => setCarouselIndex((i) => (i + 2) % 3)}
            >
              <ChevronLeft size={18} />
            </button>

            <div className="lab-entrance-actions">
              {[
                {
                  key: 'map',
                  icon: <MapIcon size={22} />,
                  title: 'Explore Labs',
                  desc: 'Open the 5-zone world map and pick any track or lab node.',
                  onSelect: () => goToLabView('map'),
                },
                {
                  key: 'continue',
                  icon: <Compass size={22} />,
                  title: 'Continue Journey',
                  desc: nextRecommendedNode ? `Resume: ${nextRecommendedNode.title}` : 'Start your next available lab',
                  onSelect: () => {
                    if (nextRecommendedNode) void enterLabNode(nextRecommendedNode)
                    else goToLabView('map')
                  },
                },
                {
                  key: 'progress',
                  icon: <Trophy size={22} />,
                  title: 'My Progress',
                  desc: 'View XP, unlocked achievements, skills, and recent submissions.',
                  onSelect: () => goToLabView('progress'),
                },
              ].map((card, idx) => {
                const slot = (idx - carouselIndex + 3) % 3
                const order = slot === 0 ? 1 : slot === 1 ? 2 : 0
                const isActive = idx === carouselIndex
                return (
                  <button
                    key={card.key}
                    type="button"
                    style={{ order }}
                    className={`lab-action-card ${isActive ? 'lab-action-primary lab-carousel-active' : 'lab-carousel-side'}`}
                    onClick={() => {
                      if (isActive) card.onSelect()
                      else setCarouselIndex(idx)
                    }}
                  >
                    {card.icon}
                    <strong>{card.title}</strong>
                    <span className="edu-muted edu-small">{card.desc}</span>
                    <span className="lab-carousel-cta">{isActive ? 'Open →' : 'Focus'}</span>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className="lab-carousel-nav"
              aria-label="Next journey card"
              onClick={() => setCarouselIndex((i) => (i + 1) % 3)}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="lab-carousel-dots" role="tablist" aria-label="Journey cards">
            {['Explore Labs', 'Continue Journey', 'My Progress'].map((label, idx) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={carouselIndex === idx}
                aria-label={label}
                className={`lab-carousel-dot ${carouselIndex === idx ? 'active' : ''}`}
                onClick={() => setCarouselIndex(idx)}
              />
            ))}
          </div>
        </div>
      )}

      {/* 2. MY PROGRESS VIEW */}
      {view === 'progress' && (
        <div className="edu-panel">
          <div className="edu-row-between">
            <h3>My Lab Progress</h3>
            <div className="edu-row">
              <button type="button" onClick={() => goToLabView('map')}><MapIcon size={14} /> Lab Map</button>
              <button type="button" onClick={() => goToLabView('entrance')}><ArrowLeft size={14} /> Entrance</button>
            </div>
          </div>

          {dashboard && (
            <>
              <div className="edu-stat-grid">
                <div className="edu-stat">
                  <span className="edu-muted"><Sparkles size={13} /> Level &amp; XP</span>
                  <strong>Lvl {dashboard.level} · {dashboard.xp} / {dashboard.next_level_xp}</strong>
                </div>
                <div className="edu-stat">
                  <span className="edu-muted"><CheckCircle2 size={13} /> Exercises Done</span>
                  <strong>{dashboard.stats.exercises_done}</strong>
                </div>
                <div className="edu-stat">
                  <span className="edu-muted"><FolderGit2 size={13} /> Projects Done</span>
                  <strong>{dashboard.stats.projects_done}</strong>
                </div>
                <div className="edu-stat">
                  <span className="edu-muted"><Database size={13} /> DB Challenges</span>
                  <strong>{dashboard.stats.db_done}</strong>
                </div>
              </div>

              {dashboard.skills.length > 0 && (
                <div className="edu-card">
                  <h4>Unlocked Skills</h4>
                  <div className="edu-tag-list">
                    {dashboard.skills.map((s) => <span key={s} className="edu-tag">{s}</span>)}
                  </div>
                </div>
              )}

              {dashboard.all_achievements.length > 0 && (
                <div className="edu-card">
                  <h4>Achievements ({dashboard.achievements.length}/{dashboard.all_achievements.length})</h4>
                  <div className="edu-list">
                    {dashboard.all_achievements.map((a) => (
                      <div key={a.code} className="edu-list-item">
                        <div>
                          <strong>{a.title}</strong>
                          <div className="edu-muted edu-small">{a.description}</div>
                        </div>
                        <span className="edu-tag">{a.unlocked ? 'Unlocked' : 'Locked'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 3. GAME-STYLE LAB SELECTION MAP + INTRO PANEL */}
      {view === 'map' && (
        <div className="edu-panel">
          <div className="edu-row-between">
            <div>
              <h3>Campus Lab Map</h3>
              <span className="edu-muted edu-small">Select a learning zone and click any lab node to inspect &amp; enter.</span>
            </div>
            <div className="edu-row">
              <button type="button" onClick={() => goToLabView('progress')}><Award size={14} /> Progress</button>
              <button type="button" onClick={() => goToLabView('entrance')}><ArrowLeft size={14} /> Entrance</button>
            </div>
          </div>

          {/* 5 Learning Zones */}
          <div className="lab-zone-bar">
            {LAB_ZONES.map((zone) => {
              const items = nodesByZone[zone.id]
              const done = items.filter((i) => i.status === 'completed').length
              return (
                <button
                  key={zone.id}
                  type="button"
                  className="lab-zone-tab"
                  data-active={activeZone === zone.id}
                  style={{ '--zone-accent': zone.accent } as React.CSSProperties}
                  onClick={() => {
                    setActiveZone(zone.id); setSelectedNode(items[0] ?? null); navigateCampusUrl('/labs/map/' + zone.id)
                  }}
                >
                  <strong>{zone.name}</strong>
                  <span className="edu-muted edu-small">{done}/{items.length} completed</span>
                </button>
              )
            })}
          </div>

          <div className="lab-map-layout">
            {/* Connected Trail of Lab Nodes */}
            <div className="lab-trail">
              {nodesByZone[activeZone].map((node, idx) => (
                <button
                  key={node.key}
                  type="button"
                  className={`lab-node lab-node-${node.status}`}
                  data-selected={selectedNode?.key === node.key}
                  onClick={() => setSelectedNode(node)}
                >
                  <span className="lab-node-index">{idx + 1}</span>
                  <div className="lab-node-body">
                    <div className="edu-row-between">
                      <strong>{node.title}</strong>
                      <span className="edu-tag">{node.xp} XP</span>
                    </div>
                    <span className="edu-muted edu-small">
                      {node.subtitle} · {node.difficulty} · {node.progressLabel}
                    </span>
                  </div>
                  <span className="lab-node-status">
                    {node.status === 'completed' ? <CheckCircle2 size={16} /> : node.status === 'in_progress' ? <Flame size={16} /> : <Play size={14} />}
                  </span>
                </button>
              ))}
              {nodesByZone[activeZone].length === 0 && (
                <p className="edu-muted">No labs available in this zone yet.</p>
              )}
            </div>

            {/* Lab Introduction Panel */}
            <div className="edu-card lab-intro-panel">
              {selectedNode ? (
                <>
                  <span className="wordmark">{selectedNode.subtitle}</span>
                  <h3>{selectedNode.title}</h3>
                  <p>{selectedNode.description}</p>
                  <div className="edu-row">
                    <span className="edu-tag">{selectedNode.difficulty}</span>
                    <span className="edu-tag">{selectedNode.xp} XP</span>
                    <span className="edu-tag">{selectedNode.status.replace('_', ' ')}</span>
                  </div>
                  {selectedNode.skills.length > 0 && (
                    <div>
                      <strong className="edu-small">Learning Objectives</strong>
                      <div className="edu-tag-list" style={{ marginTop: '0.3rem' }}>
                        {selectedNode.skills.map((s) => <span key={s} className="edu-tag">{s}</span>)}
                      </div>
                    </div>
                  )}
                  <div>
                    <strong className="edu-small">Tasks &amp; Progress</strong>
                    <ul className="edu-small" style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem' }}>
                      {selectedNode.tasks.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                    <p className="edu-muted edu-small" style={{ marginTop: '0.4rem' }}>
                      Status: {selectedNode.progressLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="edu-btn-primary"
                    onClick={() => void enterLabNode(selectedNode)}
                  >
                    Enter Lab <ArrowRight size={14} />
                  </button>
                </>
              ) : (
                <p className="edu-muted">Select a lab node on the trail to view its briefing and enter.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. EXISTING CODING WORKSPACE + COMPLETION PROGRESSION UI */}
      {view === 'workspace' && (
        <div className="edu-panel">
          {isCompletedWorkspace && (
            <div className="edu-card lab-complete-banner">
              <div className="edu-row-between">
                <div>
                  <h3><Trophy size={16} /> Lab Completed!</h3>
                  <p className="edu-muted edu-small">
                    {testResp?.xp_awarded ? `+${testResp.xp_awarded} XP earned. ` : ''}
                    {dbSubmitResp?.xp_awarded ? `+${dbSubmitResp.xp_awarded} XP earned. ` : ''}
                    {dsaSubOut?.xp_awarded ? `+${dsaSubOut.xp_awarded} XP earned. ` : ''}
                    Your progress has been saved to the campus backend.
                  </p>
                </div>
                <div className="edu-row">
                  <button type="button" onClick={() => goToLabView('map')}>
                    <MapIcon size={14} /> Return to Lab Map
                  </button>
                  {nextLabInZone && (
                    <button type="button" className="edu-btn-primary" onClick={() => void enterLabNode(nextLabInZone)}>
                      Next Lab: {nextLabInZone.title} <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* DevLabs Multi-File Workspace */}
          {ws && (
            <div className={editorFullPage ? 'edu-workspace-fullpage' : 'edu-panel'}>
              <div className="edu-row-between">
                <div>
                  <h3>{ws.title}</h3>
                  <span className="edu-muted edu-small">
                    {ws.tech.label} · {ws.difficulty} · {saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved'}
                  </span>
                </div>
                <div className="edu-row">
                  <button type="button" onClick={() => setEditorFullPage((f) => !f)}>
                    {editorFullPage ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                    {editorFullPage ? ' Exit Full Page' : ' Full Page'}
                  </button>
                  <button type="button" onClick={() => void handleSaveNow()}><Save size={14} /> Save</button>
                  <button type="button" onClick={() => void handleReset()}><RotateCcw size={14} /> Reset</button>
                  <button type="button" onClick={() => void handleRun('run')} disabled={running}>
                    <Play size={14} /> {running ? 'Running…' : 'Run'}
                  </button>
                  <button type="button" className="edu-btn-primary" onClick={() => void handleRunTests()} disabled={testing}>
                    <CheckCircle2 size={14} /> {testing ? 'Testing…' : 'Run Tests'}
                  </button>
                  <button type="button" onClick={() => goToLabView('map')}><MapIcon size={14} /> Lab Map</button>
                </div>
              </div>

              <div className="edu-workspace-grid">
                <div className="edu-card edu-workspace-guide">
                  <div className="edu-row">
                    <button type="button" data-active={guideTab === 'statement'} onClick={() => setGuideTab('statement')}>Brief</button>
                    <button type="button" data-active={guideTab === 'hints'} onClick={() => setGuideTab('hints')}>Hints</button>
                    {ws.kind === 'exercise' && (
                      <button type="button" onClick={() => void handleRevealSolution()}><Unlock size={13} /> Solution</button>
                    )}
                  </div>
                  {guideTab === 'statement' && (
                    <div className="edu-scroll-box">
                      <MarkdownText text={ws.statement || ws.overview || ws.summary || ''} />
                      {ws.requirements && ws.requirements.length > 0 && (
                        <>
                          <h5>Requirements</h5>
                          <ul>{ws.requirements.map((r, i) => <li key={i}><InlineMarkdown text={r} /></li>)}</ul>
                        </>
                      )}
                      {ws.milestones && ws.milestones.length > 0 && (
                        <div>
                          <h5>Milestones</h5>
                          {ws.milestones.map((m) => (
                            <div key={m.id} className="edu-small" style={{ marginBottom: '0.4rem' }}>
                              <strong>{m.title}</strong> ({m.status}) — <InlineMarkdown text={m.description} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {guideTab === 'hints' && (
                    <div className="edu-scroll-box">
                      {ws.hints && ws.hints.length > 0 ? <ul>{ws.hints.map((h, i) => <li key={i}><InlineMarkdown text={h} /></li>)}</ul> : <p className="edu-muted">No hints configured.</p>}
                    </div>
                  )}
                  {guideTab === 'solution' && (
                    <div className="edu-scroll-box">
                      <MarkdownText text={ws.explanation || 'Solution unlocked.'} />
                      {ws.solution_files && Object.entries(ws.solution_files).map(([name, src]) => (
                        <div key={name}><strong>{name}</strong><pre className="edu-pre">{src}</pre></div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="edu-workspace-editor">
                  <div className="edu-file-tabs">
                    {Object.keys(files).sort().map((fname) => (
                      <button key={fname} type="button" data-active={activeFile === fname} onClick={() => setActiveFile(fname)}>
                        <FileCode2 size={12} /> {fname}
                      </button>
                    ))}
                  </div>
                  <MonacoCodeEditor
                    value={files[activeFile] ?? ''}
                    language={inferMonacoLanguage(activeFile, ws.language)}
                    onChange={handleCodeChange}
                    height={editorFullPage ? 'calc(100dvh - 19rem)' : '20rem'}
                  />
                </div>
              </div>

              <div className="edu-card">
                <div className="edu-row">
                  <button type="button" data-active={consoleTab === 'tests'} onClick={() => setConsoleTab('tests')}>
                    Test Results {testResp ? `(${testResp.passed}/${testResp.total})` : ''}
                  </button>
                  <button type="button" data-active={consoleTab === 'output'} onClick={() => setConsoleTab('output')}>
                    <Terminal size={13} /> Terminal Output
                  </button>
                  {ws.can_send_requests && (
                    <button type="button" data-active={consoleTab === 'http'} onClick={() => setConsoleTab('http')}>
                      HTTP Request Tester
                    </button>
                  )}
                </div>

                {execError && <p className="edu-alert" role="alert">{execError}</p>}

                {consoleTab === 'tests' && (
                  testResp ? (
                    <div>
                      <p>
                        <strong>{testResp.all_passed ? 'All tests passed!' : `${testResp.passed}/${testResp.total} passed`}</strong>
                        {testResp.xp_awarded > 0 && ` (+${testResp.xp_awarded} XP)`}
                      </p>
                      <div className="edu-list">
                        {testResp.tests.map((t, i) => (
                          <div key={i} className="edu-list-item">
                            <span className="edu-row">{t.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}<span>{t.name}</span></span>
                            {t.message && <span className="edu-muted edu-small">{t.message}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="edu-muted edu-small">Click &ldquo;Run Tests&rdquo; to execute your code against real test cases.</p>
                  )
                )}

                {consoleTab === 'output' && (
                  <pre className="edu-pre">{runResp?.output || testResp?.output || 'No output yet.'}</pre>
                )}

                {consoleTab === 'http' && ws.can_send_requests && (
                  <div className="edu-panel">
                    <div className="edu-row">
                      <select value={reqMethod} onChange={(e) => setReqMethod(e.target.value)}>
                        <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
                      </select>
                      <input value={reqUrl} onChange={(e) => setReqUrl(e.target.value)} placeholder="/health" />
                      <button type="button" onClick={() => void handleRun('request')} disabled={running}>Send Request</button>
                    </div>
                    {reqMethod !== 'GET' && <textarea rows={3} value={reqBody} onChange={(e) => setReqBody(e.target.value)} />}
                    {runResp?.responses?.map((r, idx) => (
                      <pre key={idx} className="edu-pre">{`HTTP ${r.status_code} (${r.response_time_ms}ms)\n${r.body || r.error || ''}`}</pre>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MongoDB Database Lab Workspace */}
          {activeNode?.kind === 'database' && dbOverview && (
            <>
              <div className="edu-row-between">
                <h3>{activeNode.title}</h3>
                <button type="button" onClick={() => goToLabView('map')}><MapIcon size={14} /> Lab Map</button>
              </div>
              {dbError && <p className="edu-alert" role="alert">{dbError}</p>}
              <div className="edu-card">
                {dbOverview.challenges
                  .filter((c) => c.id === selectedDbChallengeId)
                  .map((c) => (
                    <div key={c.id}>
                      <p>{c.prompt}</p>
                      <p className="edu-muted edu-small">Collection: <code>{c.collection}</code> · Hint: {c.hint}</p>
                    </div>
                  ))}
                <MonacoCodeEditor value={mongoQuery} language="javascript" onChange={setMongoQuery} height="9rem" />
                <div className="edu-row">
                  <button type="button" onClick={() => void handleRunMongoQuery()}><Play size={14} /> Run Query</button>
                  <button type="button" className="edu-btn-primary" onClick={() => void handleSubmitMongoChallenge()}>
                    <CheckCircle2 size={14} /> Submit Challenge
                  </button>
                </div>
              </div>
              {dbSubmitResp && (
                <div className={dbSubmitResp.passed ? 'edu-card edu-notice' : 'edu-alert'}>
                  <strong>{dbSubmitResp.passed ? 'Passed!' : 'Not yet'}</strong> {dbSubmitResp.detail}
                </div>
              )}
              {mongoResult && <pre className="edu-pre">{JSON.stringify(mongoResult.result, null, 2)}</pre>}
            </>
          )}

          {/* DSA Problem Workspace */}
          {activeNode?.kind === 'dsa' && problem && (
            <>
              <div className="edu-row-between">
                <div>
                  <h3>{problem.title}</h3>
                  <span className="edu-muted edu-small">{problem.difficulty} · {problem.xp_reward} XP</span>
                </div>
                <div className="edu-row">
                  <select
                    value={dsaLang}
                    onChange={(e) => {
                      const next = e.target.value as SupportedLanguage
                      setDsaLang(next)
                      setDsaCode(problem.starter_code[next] || '')
                    }}
                  >
                    {Object.keys(problem.starter_code).map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <button type="button" onClick={() => void handleDsaRun()} disabled={dsaRunning}><Play size={14} /> {dsaRunning ? 'Running…' : 'Run'}</button>
                  <button type="button" className="edu-btn-primary" onClick={() => void handleDsaSubmit()} disabled={dsaSubmitting}>
                    <CheckCircle2 size={14} /> {dsaSubmitting ? 'Submitting…' : 'Submit'}
                  </button>
                  <button type="button" onClick={() => goToLabView('map')}><MapIcon size={14} /> Lab Map</button>
                </div>
              </div>
              <div className="edu-card"><p>{problem.statement}</p></div>
              <MonacoCodeEditor value={dsaCode} language={dsaLang === 'cpp' ? 'cpp' : dsaLang} onChange={setDsaCode} height="17rem" />
              {dsaError && <p className="edu-alert" role="alert">{dsaError}</p>}
              {dsaRunOut && (
                <div className="edu-list">
                  {dsaRunOut.results.map((r, i) => (
                    <div key={i} className="edu-list-item">
                      <span className="edu-row">{r.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}<span>Case {i + 1}: {r.passed ? 'Passed' : 'Failed'}</span></span>
                      <span className="edu-muted edu-small">Got: <code>{r.actual_output}</code> · Expected: <code>{r.expected_output}</code></span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Kaito's Python Lab */}
          {activeNode?.kind === 'python-lab' && (
            <>
              <div className="edu-row-between">
                <h3>Kaito&apos;s Python Lists Lab</h3>
                <button type="button" onClick={() => goToLabView('map')}><MapIcon size={14} /> Lab Map</button>
              </div>
              <Suspense fallback={<p className="edu-muted" role="status">Loading Python Lab…</p>}>
                <LearningActivity mode="lab" />
              </Suspense>
            </>
          )}
        </div>
      )}
    </div>
  )
}
