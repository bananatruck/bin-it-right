// Turns a longbeach.gov HTML page into plain text lines and keeps only the page's main content.
// Kept dependency-free on purpose so the extraction is easy to read and audit.

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  raquo: '»',
  laquo: '«',
  reg: '®',
  copy: '©',
  zwnj: '',
  zwj: '',
}

// A numeric entity that is not a Unicode scalar value (zero, a surrogate, or past U+10FFFF) reads as
// U+FFFD, as in a browser, instead of throwing.
function fromCodePoint(code: number): string {
  return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : '\uFFFD'
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) return fromCodePoint(parseInt(body.slice(2), 16))
    if (body.startsWith('#')) return fromCodePoint(parseInt(body.slice(1), 10))
    return NAMED_ENTITIES[body.toLowerCase()] ?? whole
  })
}

export function htmlToText(html: string): string {
  let text = html.replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, '')
  text = text.replace(/<br\s*\/?>/gi, '\n')
  text = text.replace(/<\/?(p|div|li|h\d|tr|td|th|ul|ol|dl|dt|dd|table|section|header|footer|article|main|nav|aside|blockquote|figure|form)\b[^>]*>/gi, '\n')
  // Every other tag is inline: a browser draws adjacent inline elements with no gap, and the City's pages
  // split words across them (<span>S</span><span>ealers</span>), so they are removed, not replaced by a space.
  text = text.replace(/<[^>]+>/g, '')
  text = decodeEntities(text)
  return text
    .split('\n')
    .map((line) => line.replace(/[\s\u200B]+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n')
}

// The main content starts at the last breadcrumb line ("Home »") and ends before the site footer.
export function extractMainContent(text: string): string {
  const lines = text.split('\n')
  let start = -1
  lines.forEach((line, index) => {
    if (line === 'Home »') start = index
  })
  if (start === -1) return ''
  const end = lines.findIndex((line, index) => index > start && /^(Find Us Online:|Useful Links)$/.test(line))
  return lines.slice(start, end === -1 ? undefined : end).join('\n')
}
