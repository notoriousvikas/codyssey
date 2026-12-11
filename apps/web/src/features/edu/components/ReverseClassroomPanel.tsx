import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Award,
  BookOpen,
  Clock,
  Keyboard,
  Languages,
  Mic,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  StopCircle,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { reverseClassroomService } from '../services/reverseClassroomService'
import { useCampusStore } from '../../../state/useCampusStore'
import { navigateCampusUrl, parseCampusRoute } from '../campusRouter'
import { StudentAvatar } from './StudentAvatar'
import type {
  DifficultyLevel,
  InteractionMode,
  LanguageMode,
  ReverseClassroomCatalog,
  ReverseClassroomSession,
  SessionSummary,
  TeachingPerformanceDashboard,
} from '../types/reverseClassroom'

const ACTIVE_RC_KEY = 'codyssey.rc.activeSessionId'

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function base64ToBlobUrl(b64: string, mime = 'audio/mpeg'): string {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return URL.createObjectURL(new Blob([bytes], { type: mime }))
}

export default function ReverseClassroomPanel() {
  const [catalog, setCatalog] = useState<ReverseClassroomCatalog | null>(null)
  const [perf, setPerf] = useState<TeachingPerformanceDashboard | null>(null)
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [activeSession, setActiveSession] = useState<ReverseClassroomSession | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Creation form
  const [subject, setSubject] = useState('dsa')
  const [topic, setTopic] = useState('')
  const [customSubject, setCustomSubject] = useState('')
  const [customTopic, setCustomTopic] = useState('')
  const [useCustom, setUseCustom] = useState(false)
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner')
  const [language, setLanguage] = useState<LanguageMode>('en')
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('text')
  const [creating, setCreating] = useState(false)

  // Session runtime state
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [ending, setEnding] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [reportTab, setReportTab] = useState<'report' | 'transcript'>('report')

  // Voice & TTS state
  const [voicePhase, setVoicePhase] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle')
  const [muted, setMuted] = useState(false)
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null)
  const [failedAudioBlob, setFailedAudioBlob] = useState<Blob | null>(null)
  const [lastTranscript, setLastTranscript] = useState<string | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null)
  const activeObjectUrlRef = useRef<string | null>(null)
  const recordingLockRef = useRef(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const stopSpeaking = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause()
      audioPlayerRef.current = null
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current)
      activeObjectUrlRef.current = null
    }
    setPlayingMessageId(null)
    setVoicePhase((prev) => (prev === 'speaking' ? 'idle' : prev))
  }, [])

  const cleanupMic = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop()
      } catch {
        /* ignore */
      }
    }
    mediaRecorderRef.current = null
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop())
      mediaStreamRef.current = null
    }
    recordingLockRef.current = false
  }, [])

  useEffect(() => {
    return () => {
      cleanupMic()
      stopSpeaking()
    }
  }, [cleanupMic, stopSpeaking])

  const playAudioUrl = useCallback(
    (url: string, msgId: string) => {
      stopSpeaking()
      if (muted) {
        URL.revokeObjectURL(url)
        setVoicePhase('idle')
        return
      }
      const audio = new Audio(url)
      audioPlayerRef.current = audio
      activeObjectUrlRef.current = url
      setPlayingMessageId(msgId)
      setVoicePhase('speaking')
      audio.onended = () => {
        if (activeObjectUrlRef.current === url) {
          URL.revokeObjectURL(url)
          activeObjectUrlRef.current = null
        }
        setPlayingMessageId(null)
        setVoicePhase('idle')
      }
      audio.onerror = () => {
        if (activeObjectUrlRef.current === url) {
          URL.revokeObjectURL(url)
          activeObjectUrlRef.current = null
        }
        setPlayingMessageId(null)
        setVoicePhase('idle')
      }
      void audio.play().catch(() => {
        setPlayingMessageId(null)
        setVoicePhase('idle')
      })
    },
    [muted, stopSpeaking],
  )

  useEffect(() => {
    const history = activeSession?.conversation_history ?? []
    const lastStudent = [...history].reverse().find((m) => m.role === 'student')
    if (lastStudent?.content) {
      useCampusStore.getState().setSoraSpeech(lastStudent.content, voicePhase === 'speaking')
    }
  }, [activeSession?.conversation_history, voicePhase])

  const loadHub = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [cat, p, list] = await Promise.all([
        reverseClassroomService.getCatalog(),
        reverseClassroomService.getPerformance(),
        reverseClassroomService.listSessions(20),
      ])
      setCatalog(cat)
      setPerf(p)
      setSessions(list.items)
      if (cat.subjects[0] && !topic) {
        setSubject(cat.subjects[0].id)
        setTopic(cat.subjects[0].topics[0] || '')
      }
      // Restore active session from URL or sessionStorage
      try {
        const urlId = parseCampusRoute().rcSessionId
        const savedId = urlId || sessionStorage.getItem(ACTIVE_RC_KEY)
        if (savedId) {
          const restored = await reverseClassroomService.getSession(savedId)
          setActiveSession(restored)
          setLanguage(restored.language)
          setInteractionMode(restored.interaction_mode)
          navigateCampusUrl(`/reverse-classroom/${encodeURIComponent(restored.id)}`, true)
        }
      } catch {
        sessionStorage.removeItem(ACTIVE_RC_KEY)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Reverse Classroom backend.')
    } finally {
      setLoading(false)
    }
  }, [topic])

  useEffect(() => {
    void loadHub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!activeSession || activeSession.status !== 'active') return
    const createdMs = new Date(activeSession.created_at).getTime()
    const tick = () => {
      if (!Number.isNaN(createdMs)) {
        setElapsedSeconds(Math.max(0, Math.floor((Date.now() - createdMs) / 1000)))
      }
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [activeSession])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeSession?.conversation_history.length, sending, voicePhase])

  const selectedCategory = catalog?.subjects.find((s) => s.id === subject)

  async function handleStartSession(e: FormEvent) {
    e.preventDefault()
    if (creating) return
    const chosenSubject = useCustom ? customSubject.trim() : subject
    const chosenTopic = useCustom ? customTopic.trim() : topic
    if (!chosenSubject || !chosenTopic) return

    setCreating(true)
    setError(null)
    try {
      const created = await reverseClassroomService.createSession({
        subject: chosenSubject,
        topic: chosenTopic,
        difficulty,
        language,
        interaction_mode: interactionMode,
        is_custom_topic: useCustom,
      })
      sessionStorage.setItem(ACTIVE_RC_KEY, created.id)
      setActiveSession(created)
      navigateCampusUrl(`/reverse-classroom/${encodeURIComponent(created.id)}`)
      setSendError(null)
      setLastTranscript(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create classroom session.')
    } finally {
      setCreating(false)
    }
  }

  async function openExistingSession(sessionId: string) {
    setLoading(true)
    setError(null)
    try {
      const loaded = await reverseClassroomService.getSession(sessionId)
      setActiveSession(loaded)
      setLanguage(loaded.language)
      setInteractionMode(loaded.interaction_mode)
      navigateCampusUrl(`/reverse-classroom/${encodeURIComponent(loaded.id)}`)
      if (loaded.status === 'active') {
        sessionStorage.setItem(ACTIVE_RC_KEY, loaded.id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load session.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSendText(e?: FormEvent) {
    e?.preventDefault()
    if (!activeSession || !input.trim() || sending) return
    setSending(true)
    setSendError(null)
    try {
      const res = await reverseClassroomService.sendMessage(activeSession.id, input.trim(), language)
      setActiveSession(res.session)
      setInput('')
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to send explanation.')
    } finally {
      setSending(false)
    }
  }

  const processVoiceBlob = useCallback(
    async (blob: Blob) => {
      if (!activeSession) return
      setVoicePhase('processing')
      setSending(true)
      setSendError(null)
      setFailedAudioBlob(null)
      try {
        const res = await reverseClassroomService.sendVoiceTurn(activeSession.id, blob, language)
        setActiveSession(res.session)
        setLastTranscript(res.transcript)
        if (res.audio_base64) {
          const url = base64ToBlobUrl(res.audio_base64, res.audio_mime_type || 'audio/mpeg')
          playAudioUrl(url, res.student_message.id)
        } else {
          setVoicePhase('idle')
          if (res.tts_error) setSendError(res.tts_error)
        }
      } catch (err) {
        setFailedAudioBlob(blob)
        setVoicePhase('idle')
        setSendError(err instanceof Error ? err.message : 'Voice turn failed. Retry or use text.')
      } finally {
        setSending(false)
      }
    },
    [activeSession, language, playAudioUrl],
  )

  async function startRecording() {
    if (recordingLockRef.current || voicePhase === 'processing' || sending) return
    recordingLockRef.current = true
    try {
      stopSpeaking()
      setSendError(null)
      setFailedAudioBlob(null)
      if (!navigator.mediaDevices?.getUserMedia) {
        setSendError('Microphone access is not supported in this browser.')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : ''
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      audioChunksRef.current = []
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        cleanupMic()
        if (blob.size > 128) void processVoiceBlob(blob)
        else setVoicePhase('idle')
      }
      mediaRecorderRef.current = recorder
      recorder.start()
      setVoicePhase('listening')
    } catch (err) {
      cleanupMic()
      setVoicePhase('idle')
      setSendError(err instanceof Error ? err.message : 'Microphone permission denied.')
    } finally {
      recordingLockRef.current = false
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
  }

  async function handlePlayTts(msgId: string, text: string, langCode?: string) {
    if (!activeSession) return
    if (playingMessageId === msgId) {
      stopSpeaking()
      return
    }
    try {
      const code = langCode || (language === 'hi' ? 'hi-IN' : 'en-IN')
      const url = await reverseClassroomService.fetchTtsAudioUrl(activeSession.id, text, code)
      playAudioUrl(url, msgId)
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'TTS playback failed.')
    }
  }

  async function handleLanguageChange(nextLang: LanguageMode) {
    setLanguage(nextLang)
    if (!activeSession) return
    try {
      const updated = await reverseClassroomService.updateLanguage(activeSession.id, nextLang)
      setActiveSession(updated)
    } catch {
      /* keep local */
    }
  }

  async function handleEndSession() {
    if (!activeSession || ending) return
    setEnding(true)
    setSendError(null)
    cleanupMic()
    stopSpeaking()
    try {
      const completed = await reverseClassroomService.endSession(activeSession.id)
      setActiveSession(completed)
      sessionStorage.removeItem(ACTIVE_RC_KEY)
      setReportTab('report')
      void reverseClassroomService.getPerformance().then(setPerf).catch(() => {})
      void reverseClassroomService.listSessions(20).then((r) => setSessions(r.items)).catch(() => {})
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to end and evaluate session.')
    } finally {
      setEnding(false)
    }
  }

  function returnToHub() {
    cleanupMic()
    stopSpeaking()
    sessionStorage.removeItem(ACTIVE_RC_KEY)
    setActiveSession(null)
    navigateCampusUrl('/reverse-classroom')
    void loadHub()
  }

  if (loading && !activeSession) {
    return <p className="edu-muted" role="status">Connecting to Mentor Dojo Reverse Classroom…</p>
  }

  // Completed session: show Final Evaluation Report
  if (activeSession && activeSession.status === 'completed' && activeSession.final_evaluation) {
    const evalData = activeSession.final_evaluation
    return (
      <div className="edu-panel">
        <div className="edu-row-between">
          <div>
            <h3>Session Evaluation · {activeSession.topic}</h3>
            <p className="edu-muted edu-small">
              {activeSession.subject.toUpperCase()} · {activeSession.difficulty} · {activeSession.session_state.turns_completed} turns
            </p>
          </div>
          <div className="edu-row">
            <button type="button" onClick={() => setReportTab('report')} data-active={reportTab === 'report'}>
              Evaluation Report
            </button>
            <button type="button" onClick={() => setReportTab('transcript')} data-active={reportTab === 'transcript'}>
              Transcript ({activeSession.conversation_history.length})
            </button>
            <button type="button" onClick={returnToHub}>Back to Dojo Hub</button>
          </div>
        </div>

        {reportTab === 'report' ? (
          <div className="edu-eval-grid">
            <div className="edu-card edu-score-hero">
              <div className="edu-score-circle">
                <strong>{Math.round(evalData.overall_score)}</strong>
                <span>/ 100</span>
              </div>
              <div>
                <h4>Overall Teaching Score ({evalData.evaluation_confidence} confidence)</h4>
                <p className="edu-muted">{evalData.confidence_note}</p>
                <p><em>&ldquo;{evalData.ai_student_feedback}&rdquo;</em> — {activeSession.ai_student.name}</p>
              </div>
            </div>

            <div className="edu-card">
              <h4>Rubric Breakdown (Evaluated Post-Session)</h4>
              <div className="edu-dim-list">
                {evalData.dimensions.map((dim) => (
                  <div key={dim.name} className="edu-dim-item">
                    <div className="edu-row-between">
                      <strong>{dim.name} ({Math.round(dim.weight)}%)</strong>
                      <span>{Math.round(dim.score)}/100</span>
                    </div>
                    <div className="edu-progress-bar">
                      <div style={{ width: `${Math.min(100, Math.max(0, dim.score))}%` }} />
                    </div>
                    <p className="edu-muted edu-small">{dim.feedback}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="edu-two-col">
              <div className="edu-card">
                <h4>What You Taught Well</h4>
                <ul>
                  {evalData.what_you_taught_well.map((w, i) => (
                    <li key={i}><strong>{w.concept}:</strong> {w.evidence}</li>
                  ))}
                </ul>
              </div>
              <div className="edu-card">
                <h4>Where You Struggled</h4>
                <ul>
                  {evalData.where_you_struggled.map((w, i) => (
                    <li key={i}><strong>{w.issue}:</strong> {w.evidence}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="edu-two-col">
              <div className="edu-card">
                <h4>Concepts to Revise</h4>
                <div className="edu-tag-list">
                  {evalData.concepts_to_revise.map((c) => (
                    <span key={c} className="edu-tag">{c}</span>
                  ))}
                </div>
              </div>
              <div className="edu-card">
                <h4>Recommended Next Topic</h4>
                <p><strong>{evalData.next_classroom_recommendation.topic}</strong> ({evalData.next_classroom_recommendation.subject})</p>
                <p className="edu-muted edu-small">{evalData.next_classroom_recommendation.reason}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="edu-chat-log">
            {activeSession.conversation_history.map((msg) => (
              <div key={msg.id} className={`edu-msg edu-msg-${msg.role}`}>
                <strong>{msg.role === 'student' ? activeSession.ai_student.name : 'You (Teacher)'}</strong>
                <p>{msg.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // Active Session View
  if (activeSession) {
    const latestStudentMsg = [...activeSession.conversation_history]
      .reverse()
      .find((m) => m.role === 'student')

    return (
      <div className="edu-panel">
        <div className="edu-row-between edu-rc-header">
          <div className="edu-row">
            <StudentAvatar mood={latestStudentMsg?.mood || 'curious'} size="md" />
            <div>
              <h3>{activeSession.topic}</h3>
              <span className="edu-muted edu-small">
                AI Student: {activeSession.ai_student.name} · Mood: {latestStudentMsg?.mood || 'curious'} ·{' '}
                Turn {activeSession.session_state.turns_completed} · <Clock size={12} /> {formatClock(elapsedSeconds)}
              </span>
            </div>
          </div>
          <div className="edu-row">
            <label className="edu-inline-select" title="Conversation Language">
              <Languages size={14} />
              <select
                value={language}
                onChange={(e) => void handleLanguageChange(e.target.value as LanguageMode)}
              >
                <option value="en">English</option>
                <option value="hi">Hindi (Sarvam)</option>
                <option value="auto">Auto (EN/HI)</option>
              </select>
            </label>
            <button type="button" onClick={() => setMuted((m) => !m)} title={muted ? 'Unmute TTS' : 'Mute TTS'}>
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              className="edu-btn-primary"
              onClick={() => void handleEndSession()}
              disabled={ending}
            >
              <StopCircle size={14} /> {ending ? 'Evaluating…' : 'End & Evaluate'}
            </button>
            <button type="button" onClick={returnToHub}>Exit to Hub</button>
          </div>
        </div>

        {activeSession.session_state.suggest_conclude && (
          <div className="edu-card edu-notice">
            <span>Kabir has covered the core concepts for this topic. You can wrap up and generate your final teaching evaluation!</span>
          </div>
        )}

        <div className="edu-chat-log">
          {activeSession.conversation_history.map((msg) => (
            <div key={msg.id} className={`edu-msg edu-msg-${msg.role}`}>
              <div className="edu-row-between">
                <strong>
                  {msg.role === 'student' ? `${activeSession.ai_student.name} (AI Student)` : 'You (Teacher)'}
                </strong>
                {msg.role === 'student' && (
                  <button
                    type="button"
                    className="edu-btn-icon"
                    onClick={() => void handlePlayTts(msg.id, msg.content, msg.language_code)}
                    title="Listen with Sarvam AI voice"
                  >
                    {playingMessageId === msg.id ? <Square size={12} /> : <Volume2 size={12} />}
                  </button>
                )}
              </div>
              <p>{msg.content}</p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {lastTranscript && (
          <p className="edu-muted edu-small">Last voice transcript: &ldquo;{lastTranscript}&rdquo;</p>
        )}
        {sendError && (
          <div className="edu-alert" role="alert">
            <span>{sendError}</span>
            {failedAudioBlob && (
              <button type="button" onClick={() => void processVoiceBlob(failedAudioBlob)}>
                <RefreshCw size={12} /> Retry audio
              </button>
            )}
          </div>
        )}

        <div className="edu-rc-controls">
          <div className="edu-row">
            <button
              type="button"
              data-active={interactionMode === 'text'}
              onClick={() => setInteractionMode('text')}
            >
              <Keyboard size={14} /> Text
            </button>
            <button
              type="button"
              data-active={interactionMode === 'voice'}
              onClick={() => setInteractionMode('voice')}
            >
              <Mic size={14} /> Voice (Sarvam AI)
            </button>
          </div>

          {interactionMode === 'voice' ? (
            <div className="edu-row">
              {voicePhase === 'listening' ? (
                <button type="button" className="edu-btn-primary" onClick={stopRecording}>
                  <Square size={14} /> Stop &amp; Send Voice
                </button>
              ) : (
                <button
                  type="button"
                  className="edu-btn-primary"
                  onClick={() => void startRecording()}
                  disabled={sending || voicePhase === 'processing'}
                >
                  <Mic size={14} /> {voicePhase === 'processing' ? 'Transcribing & Thinking…' : 'Speak to Kabir'}
                </button>
              )}
            </div>
          ) : (
            <form className="edu-chat-form" onSubmit={(e) => void handleSendText(e)}>
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Explain the concept clearly or answer Kabir's question…"
                disabled={sending}
              />
              <button type="submit" className="edu-btn-primary" disabled={sending || !input.trim()}>
                <Send size={14} /> {sending ? 'Thinking…' : 'Teach'}
              </button>
            </form>
          )}
        </div>
      </div>
    )
  }

  // Hub View
  return (
    <div className="edu-panel">
      {error && <p className="edu-alert" role="alert">{error}</p>}

      {perf && (
        <div className="edu-stat-grid">
          <div className="edu-stat">
            <span className="edu-muted"><BookOpen size={13} /> Sessions Taught</span>
            <strong>{perf.sessions_completed}</strong>
          </div>
          <div className="edu-stat">
            <span className="edu-muted"><Award size={13} /> Avg Score</span>
            <strong>{Math.round(perf.average_teaching_score)} / 100</strong>
          </div>
          <div className="edu-stat">
            <span className="edu-muted"><Sparkles size={13} /> Concepts Mastered</span>
            <strong>{perf.concepts_mastered.length}</strong>
          </div>
        </div>
      )}

      <form className="edu-card edu-form" onSubmit={(e) => void handleStartSession(e)}>
        <div className="edu-row-between">
          <h4>Start a Reverse Classroom Session</h4>
          <label className="edu-checkbox">
            <input
              type="checkbox"
              checked={useCustom}
              onChange={(e) => setUseCustom(e.target.checked)}
            />
            Custom topic
          </label>
        </div>

        <div className="edu-two-col">
          {useCustom ? (
            <>
              <label>Subject
                <input
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="e.g. System Design"
                  required
                />
              </label>
              <label>Topic
                <input
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="e.g. Consistent Hashing"
                  required
                />
              </label>
            </>
          ) : (
            <>
              <label>Subject
                <select
                  value={subject}
                  onChange={(e) => {
                    const nextSub = e.target.value
                    setSubject(nextSub)
                    const cat = catalog?.subjects.find((s) => s.id === nextSub)
                    setTopic(cat?.topics[0] || '')
                  }}
                >
                  {catalog?.subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>
              <label>Topic
                <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                  {selectedCategory?.topics.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>

        <div className="edu-three-col">
          <label>Difficulty
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
          <label>Language
            <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageMode)}>
              <option value="en">English</option>
              <option value="hi">Hindi (Sarvam)</option>
              <option value="auto">Auto (EN/HI)</option>
            </select>
          </label>
          <label>Mode
            <select value={interactionMode} onChange={(e) => setInteractionMode(e.target.value as InteractionMode)}>
              <option value="text">Text</option>
              <option value="voice">Voice</option>
            </select>
          </label>
        </div>

        <button type="submit" className="edu-btn-primary" disabled={creating}>
          <Play size={14} /> {creating ? 'Preparing AI Student…' : 'Enter Classroom with Kabir'}
        </button>
      </form>

      {sessions.length > 0 && (
        <div className="edu-card">
          <h4>Recent Teaching Sessions</h4>
          <div className="edu-list">
            {sessions.slice(0, 5).map((s) => (
              <div key={s.id} className="edu-list-item">
                <div>
                  <strong>{s.topic}</strong>
                  <div className="edu-muted edu-small">
                    {s.subject.toUpperCase()} · {s.status} · {s.turns_completed} turns
                    {s.overall_score !== null ? ` · Score: ${Math.round(s.overall_score)}/100` : ''}
                  </div>
                </div>
                <button type="button" onClick={() => void openExistingSession(s.id)}>
                  {s.status === 'active' ? 'Resume' : 'View Report'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
