function inline(text: string) {
  return text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={index} className="rounded bg-neutral-200 px-1 text-[0.9em]">{part.slice(1, -1)}</code>
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }
    return part
  })
}

const ordered = /^\s*\d+\.\s+/
const unordered = /^\s*[-*]\s+/

export function HelpDeskAnswer({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\s*\n/)
  return (
    <div className="space-y-2 leading-relaxed">
      {blocks.map((block, index) => {
        const lines = block.split('\n')
        const heading = lines[0].match(/^#{1,6}\s+(.+)$/)
        if (heading) {
          return <div key={index} className="space-y-1">
            <h4 className="font-semibold">{inline(heading[1])}</h4>
            {lines.length > 1 && <p className="whitespace-pre-wrap">{inline(lines.slice(1).join('\n'))}</p>}
          </div>
        }
        if (lines.length >= 3 && lines.every(line => line.startsWith('|') && line.endsWith('|')) &&
            /^\|(?:\s*:?-{3,}:?\s*\|)+$/.test(lines[1])) {
          const cells = (line: string) => line.slice(1, -1).split('|').map(cell => cell.trim())
          return <div key={index} className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead><tr>{cells(lines[0]).map((cell, col) => <th key={col} scope="col" className="border border-neutral-300 bg-neutral-100 px-2 py-1">{inline(cell)}</th>)}</tr></thead>
              <tbody>{lines.slice(2).map((row, number) => <tr key={number}>{cells(row).map((cell, col) => <td key={col} className="border border-neutral-300 px-2 py-1">{inline(cell)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        }
        const marker = lines.every(line => ordered.test(line)) ? ordered
          : lines.every(line => unordered.test(line)) ? unordered : null
        if (marker) {
          const List = marker === ordered ? 'ol' : 'ul'
          return <List key={index} className={`space-y-1 pl-5 ${marker === ordered ? 'list-decimal' : 'list-disc'}`}>
            {lines.map((line, offset) => <li key={offset}>{inline(line.replace(marker, ''))}</li>)}
          </List>
        }
        if (block.startsWith('```') && block.endsWith('```') && lines.length >= 3) {
          return <pre key={index} className="overflow-x-auto rounded-md bg-neutral-200 p-2"><code>{lines.slice(1, -1).join('\n')}</code></pre>
        }
        return <p key={index} className="whitespace-pre-wrap">{inline(block)}</p>
      })}
    </div>
  )
}
