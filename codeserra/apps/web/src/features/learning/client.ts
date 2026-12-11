export interface Progress {
  checks: string[]
  practicePassed: boolean
  attempts: number
  lessonComplete: boolean
}
export interface Lesson {
  topic: {
    title: string
    description: string
    objectives: string[]
    sections: { title: string; text: string }[]
    example: number[]
    questions: { id: string; prompt: string; choices: number[] }[]
  }
  exercise: { title: string; description: string; starter: string }
}
export interface Result {
  status: string
  stdout: string
  stderr: string
  line: number | null
  durationMs: number | null
  attemptId: string
  publicPassed: boolean
  hiddenPassed: boolean | null
  progress: Progress
}

let session: string | undefined
function learner() {
  if (session) return session
  try { session = localStorage.getItem('codyssey.learner.v1') ?? undefined } catch { /* Storage is optional. */ }
  if (!session || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(session)) {
    session = crypto.randomUUID()
    try { localStorage.setItem('codyssey.learner.v1', session) } catch { /* Session remains available until reload. */ }
  }
  return session
}

export async function learningRequest<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/learning/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Codyssey-Learner': learner() },
    ...(body ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
  })
  if (!response.ok) {
    if (response.status === 429) throw new Error('The lab is busy. Wait a moment and try again.')
    throw new Error('The learning service could not complete the request.')
  }
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('The learning service is unavailable.')
  return response.json() as Promise<T>
}
