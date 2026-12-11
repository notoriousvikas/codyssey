import { useEffect, useEffectEvent, useRef } from 'react'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
import 'monaco-editor/esm/vs/basic-languages/python/python.contribution'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'

const monacoHost: typeof globalThis & { MonacoEnvironment?: { getWorker: () => Worker } } = globalThis
monacoHost.MonacoEnvironment = { getWorker: () => new EditorWorker() }

export default function MonacoPython({ value, onChange, fontSize }: {
  value: string; onChange: (code: string) => void; fontSize: number
}) {
  const mount = useRef<HTMLDivElement>(null)
  const editor = useRef<monaco.editor.IStandaloneCodeEditor>(null)
  const initial = useEffectEvent(() => value)
  const notify = useEffectEvent((source: string) => onChange(source))
  useEffect(() => {
    if (!mount.current) return
    const model = monaco.editor.createModel(initial(), 'python')
    const instance = monaco.editor.create(mount.current, {
      model, theme: 'vs-dark', minimap: { enabled: false }, automaticLayout: true,
      ariaLabel: 'Python source editor', scrollBeyondLastLine: false, tabSize: 4,
      accessibilitySupport: 'auto', wordWrap: 'on',
    })
    editor.current = instance
    const subscription = model.onDidChangeContent(() => notify(model.getValue()))
    return () => { subscription.dispose(); editor.current = null; instance.dispose(); model.dispose() }
  }, [])
  useEffect(() => { editor.current?.updateOptions({ fontSize }) }, [fontSize])
  return <div className="monaco-python" ref={mount} />
}
