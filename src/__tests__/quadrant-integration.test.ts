import { describe, it, expect } from 'bun:test'
import { renderMermaidSVG, renderMermaidASCII } from '../index.ts'

const QUADRANT = `quadrantChart
  title Reach and engagement of campaigns
  x-axis Low Reach --> High Reach
  y-axis Low Engagement --> High Engagement
  quadrant-1 We should expand
  quadrant-2 Need to promote
  quadrant-3 Re-evaluate
  quadrant-4 May be improved
  Campaign A: [0.3, 0.6]
  Campaign B: [0.45, 0.23]
  Campaign C: [0.57, 0.69]
  Campaign D: [0.78, 0.34]`

describe('renderMermaidSVG – quadrant charts', () => {
  it('renders a quadrant chart to valid SVG', () => {
    const svg = renderMermaidSVG(QUADRANT)

    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"')
    expect(svg).toContain('class="quadrant-chart"')
    expect(svg).toContain('class="quadrant-axis"')
    expect(svg).toContain('class="quadrant-plot-frame"')
    expect(svg).toContain('class="quadrant-point"')
    expect(svg).toContain('Reach and engagement of campaigns')
    expect(svg).toContain('Low Reach')
    expect(svg).toContain('High Engagement')
    expect(svg).toContain('We should expand')
    expect(svg).toContain('Campaign A')
    expect(svg).toContain('Campaign D')
  })

  it('emits point data attributes', () => {
    const svg = renderMermaidSVG(QUADRANT)

    expect(svg).toContain('data-label="Campaign A"')
    expect(svg).toContain('data-x="0.3"')
    expect(svg).toContain('data-y="0.6"')
    expect(svg).toContain('data-label="Campaign D"')
  })

  it('uses the accent color when provided', () => {
    const svg = renderMermaidSVG(QUADRANT, {
      bg: '#111827',
      fg: '#f9fafb',
      accent: '#f59e0b',
    })

    expect(svg).toContain('--accent:#f59e0b')
    expect(svg).toContain('quadrant-point')
  })

  it('supports CSS variable colors without producing NaN output', () => {
    const svg = renderMermaidSVG(QUADRANT, {
      bg: 'var(--background)',
      fg: 'var(--foreground)',
      accent: 'var(--accent)',
    })

    expect(svg).not.toContain('NaN')
    expect(svg).toContain('var(--accent)')
  })

  it('does not emit tooltip elements by default', () => {
    const svg = renderMermaidSVG(QUADRANT)

    expect(svg).not.toContain('quadrant-tip')
    expect(svg).not.toContain('quadrant-point-hit')
    expect(svg).not.toContain('<title>Campaign A: x: 0.3, y: 0.6</title>')
  })

  it('emits tooltip groups when interactive', () => {
    const svg = renderMermaidSVG(QUADRANT, { interactive: true })

    expect(svg).toContain('class="quadrant-point-hit"')
    expect(svg).toContain('class="quadrant-tip quadrant-tip-bg"')
    expect(svg).toContain('class="quadrant-tip quadrant-tip-text"')
    expect(svg).toContain('<title>Campaign A: x: 0.3, y: 0.6</title>')
    expect(svg).toContain('.quadrant-point-group:hover .quadrant-tip')
  })
})

describe('renderMermaidASCII – quadrant charts', () => {
  it('throws a clear unsupported error', () => {
    expect(() => renderMermaidASCII(QUADRANT)).toThrow('Quadrant charts are not yet supported in ASCII output')
  })
})
