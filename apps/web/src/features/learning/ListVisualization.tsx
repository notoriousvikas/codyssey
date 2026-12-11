import { useEffect, useState } from 'react'

export function ListVisualization({ values, reduced }: { values: number[]; reduced: boolean }) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(750)
  useEffect(() => {
    if (reduced || !playing || index >= values.length - 1) return
    const timer = window.setTimeout(() => setIndex(index + 1), speed)
    return () => window.clearTimeout(timer)
  }, [index, playing, speed, reduced, values.length])
  const valid = Number.isInteger(index) && index >= -values.length && index < values.length
  const selected = index < 0 ? index + values.length : index
  const active = playing && !reduced && index < values.length - 1
  function seek(value: number) { setPlaying(false); setIndex(value) }

  return <section aria-label="List visualizer">
    <h3>Inspect a list</h3>
    <p>Length: {values.length}</p>
    <ol className="python-list">
      {values.map((value, i) => <li key={i} data-selected={valid && selected === i}>
        <button type="button" aria-pressed={valid && selected === i} onClick={() => seek(i)}>
          <strong>{value}</strong><span>Index {i}</span>
        </button>
      </li>)}
    </ol>
    <label>Index <input type="number" value={index} min={-values.length - 1} max={values.length + 1}
      onChange={(event) => { if (event.target.value !== '') seek(Number(event.target.value)) }} /></label>
    <p role="status">{valid ? `nums[${index}] = ${values[selected]}`
      : !Number.isInteger(index) ? 'TypeError: a list index must be an integer.'
        : `IndexError: ${index} is outside the list. The non-negative indices run from 0 through ${values.length - 1}.`}</p>
    <button type="button" disabled={index <= -values.length - 1} onClick={() => seek(index - 1)}>Previous index</button>
    <button type="button" disabled={index >= values.length + 1} onClick={() => seek(index + 1)}>Next index</button>
    <button type="button" disabled={reduced} onClick={() => {
      if (active) setPlaying(false)
      else { if (index < 0 || index >= values.length - 1) setIndex(0); setPlaying(true) }
    }}>{active ? 'Pause' : 'Play iteration'}</button>
    <button type="button" onClick={() => seek(0)}>Reset</button>
    <label>Playback speed <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
      <option value={1300}>Slow</option><option value={750}>Normal</option><option value={350}>Fast</option>
    </select></label>
  </section>
}
