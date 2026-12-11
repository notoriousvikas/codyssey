import type { ReactNode } from 'react'

function renderInline(text: string): ReactNode[] {
  // Tokenize inline code, bold, and italic without dangerouslySetInnerHTML
  const nodes: ReactNode[] = []
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(<code key={key++} className="edu-inline-code">{token.slice(1, -1)}</code>)
    } else if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      nodes.push(<strong key={key++}>{renderInline(token.slice(2, -2))}</strong>)
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={key++}>{renderInline(token.slice(1, -1))}</em>)
    }
    lastIndex = pattern.lastIndex
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }
  return nodes
}

export function InlineMarkdown({ text }: { text: string }) {
  return <>{renderInline(text)}</>
}

export function MarkdownText({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i] ?? ''
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '')
        i++
      }
      i++ // skip closing ```
      blocks.push(
        <pre key={key++} className="edu-pre">
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    // Headings (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      const level = headingMatch[1]!.length
      const content = renderInline(headingMatch[2]!)
      if (level === 1) blocks.push(<h3 key={key++}>{content}</h3>)
      else if (level === 2) blocks.push(<h4 key={key++}>{content}</h4>)
      else blocks.push(<h5 key={key++}>{content}</h5>)
      i++
      continue
    }

    // Ordered list (1. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: ReactNode[] = []
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        const itemText = (lines[i] ?? '').trim().replace(/^\d+\.\s+/, '')
        items.push(<li key={items.length}>{renderInline(itemText)}</li>)
        i++
      }
      blocks.push(<ol key={key++}>{items}</ol>)
      continue
    }

    // Unordered list (- ... or * ...)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: ReactNode[] = []
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? '').trim())) {
        const itemText = (lines[i] ?? '').trim().replace(/^[-*]\s+/, '')
        items.push(<li key={items.length}>{renderInline(itemText)}</li>)
        i++
      }
      blocks.push(<ul key={key++}>{items}</ul>)
      continue
    }

    // Blockquote (> ...)
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('> ')) {
        quoteLines.push((lines[i] ?? '').trim().slice(2))
        i++
      }
      blocks.push(<blockquote key={key++}>{renderInline(quoteLines.join(' '))}</blockquote>)
      continue
    }

    // Regular paragraph (collect consecutive non-special lines)
    const paraLines: string[] = []
    while (i < lines.length) {
      const cur = (lines[i] ?? '').trim()
      if (
        !cur ||
        cur.startsWith('```') ||
        /^(#{1,4})\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        cur.startsWith('> ')
      ) {
        break
      }
      paraLines.push(cur)
      i++
    }
    blocks.push(<p key={key++}>{renderInline(paraLines.join(' '))}</p>)
  }

  return <div className="edu-md">{blocks}</div>
}
