import { useEffect, useEffectEvent, useRef } from 'react'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
import 'monaco-editor/esm/vs/basic-languages/python/python.contribution'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution'
import 'monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution'
import 'monaco-editor/esm/vs/basic-languages/sql/sql.contribution'
import 'monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'

const monacoHost: typeof globalThis & { MonacoEnvironment?: { getWorker: () => Worker } } = globalThis
if (!monacoHost.MonacoEnvironment) {
  monacoHost.MonacoEnvironment = { getWorker: () => new EditorWorker() }
}

export function inferMonacoLanguage(path: string, fallback = 'javascript'): string {
  const lower = path.toLowerCase()
  if (lower.endsWith('.py')) return 'python'
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript'
  if (lower.endsWith('.js') || lower.endsWith('.jsx') || lower.endsWith('.mjs') || lower.endsWith('.cjs')) {
    return 'javascript'
  }
  if (lower.endsWith('.sql')) return 'sql'
  if (lower.endsWith('.md')) return 'markdown'
  if (lower.endsWith('.json')) return 'plaintext'
  return fallback
}

export default function MonacoCodeEditor({
  value,
  language = 'javascript',
  onChange,
  readOnly = false,
  fontSize = 14,
  height = '22rem',
}: {
  value: string
  language?: string
  onChange?: (code: string) => void
  readOnly?: boolean
  fontSize?: number
  height?: string
}) {
  const mount = useRef<HTMLDivElement>(null)
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  const syncing = useRef(false)
  const initial = useEffectEvent(() => value)
  const notify = useEffectEvent((source: string) => onChange?.(source))

  useEffect(() => {
    if (!mount.current) return
    const model = monaco.editor.createModel(initial(), language)
    const instance = monaco.editor.create(mount.current, {
      model,
      theme: 'vs-dark',
      minimap: { enabled: false },
      automaticLayout: true,
      scrollBeyondLastLine: false,
      tabSize: language === 'python' ? 4 : 2,
      fontSize,
      readOnly,
      wordWrap: 'on',
      ariaLabel: `${language} code editor`,
    })
    editor.current = instance
    const subscription = model.onDidChangeContent(() => {
      if (!syncing.current) notify(model.getValue())
    })
    return () => {
      subscription.dispose()
      editor.current = null
      instance.dispose()
      model.dispose()
    }
    // Mount once; value/language/readOnly updates are synced below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const model = editor.current?.getModel()
    if (!model) return
    if (model.getValue() !== value) {
      syncing.current = true
      model.setValue(value)
      syncing.current = false
    }
  }, [value])

  useEffect(() => {
    const model = editor.current?.getModel()
    if (model) monaco.editor.setModelLanguage(model, language)
    editor.current?.updateOptions({ tabSize: language === 'python' ? 4 : 2 })
  }, [language])

  useEffect(() => {
    editor.current?.updateOptions({ readOnly, fontSize })
  }, [readOnly, fontSize])

  return <div className="edu-monaco-host" style={{ height }} ref={mount} />
}
