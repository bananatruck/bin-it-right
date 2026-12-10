// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { decodeEntities, htmlToText } from './extract.ts'

describe('htmlToText (round 4)', () => {
  it('joins text split across adjacent inline elements, as a browser renders it', () => {
    // The City's paint page writes "Sealers" as <span>S</span><span>ealers</span>.
    expect(htmlToText('<li><span class="TextRun">S</span><span class="TextRun">ealers</span></li>')).toBe('Sealers')
    expect(htmlToText('<p>Please call <a href="#">us</a>.</p>')).toBe('Please call us.')
  })

  it('keeps real spaces between inline elements', () => {
    expect(htmlToText('<p><span>Clear</span> <span>coatings</span></p>')).toBe('Clear coatings')
  })

  it('still breaks lines at block elements', () => {
    expect(htmlToText('<ul><li>House paint</li><li>Primers</li></ul><p>Stains</p>')).toBe('House paint\nPrimers\nStains')
    expect(htmlToText('<td>a</td><td>b</td>')).toBe('a\nb')
  })
})

describe('decodeEntities', () => {
  it('decodes named, decimal and hexadecimal entities', () => {
    expect(decodeEntities('Tom &amp; Jerry &#8217;s &#x2019; &nbsp;')).toBe('Tom & Jerry ’s ’  ')
  })

  // A browser shows U+FFFD for a numeric entity that is not a Unicode scalar value (HTML, "numeric
  // character reference end state"); one malformed entity must not abort the whole source refresh.
  it.each(['&#x110000;', '&#99999999;', '&#0;', '&#xD800;'])('replaces the invalid code point %s instead of throwing', (entity) => {
    expect(decodeEntities(`a ${entity} b`)).toBe('a \uFFFD b')
  })
})
