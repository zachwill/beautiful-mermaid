import { describe, it, expect } from 'bun:test'
import { parseQuadrantChart } from '../quadrant/parser.ts'

function parse(source: string) {
  const lines = source
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0 && !line.startsWith('%%'))

  return parseQuadrantChart(lines)
}

describe('parseQuadrantChart', () => {
  it('parses title, axes, quadrant labels, and points', () => {
    const chart = parse(`quadrantChart
      title Reach and engagement of campaigns
      x-axis Low Reach --> High Reach
      y-axis Low Engagement --> High Engagement
      quadrant-1 We should expand
      quadrant-2 Need to promote
      quadrant-3 Re-evaluate
      quadrant-4 May be improved
      Campaign A: [0.3, 0.6]
      Campaign B: [0.8, 0.2]`)

    expect(chart.title).toBe('Reach and engagement of campaigns')
    expect(chart.xAxis.minLabel).toBe('Low Reach')
    expect(chart.xAxis.maxLabel).toBe('High Reach')
    expect(chart.yAxis.minLabel).toBe('Low Engagement')
    expect(chart.yAxis.maxLabel).toBe('High Engagement')
    expect(chart.quadrants[1]).toBe('We should expand')
    expect(chart.quadrants[3]).toBe('Re-evaluate')
    expect(chart.points).toEqual([
      { label: 'Campaign A', x: 0.3, y: 0.6 },
      { label: 'Campaign B', x: 0.8, y: 0.2 },
    ])
  })

  it('accepts axis declarations without a max label', () => {
    const chart = parse(`quadrantChart
      x-axis Low Reach
      y-axis Low Engagement
      Campaign A: [0.5, 0.5]`)

    expect(chart.xAxis.minLabel).toBe('Low Reach')
    expect(chart.xAxis.maxLabel).toBeUndefined()
    expect(chart.yAxis.minLabel).toBe('Low Engagement')
    expect(chart.yAxis.maxLabel).toBeUndefined()
  })

  it('throws when point coordinates fall outside 0..1', () => {
    expect(() => parse(`quadrantChart
      Campaign A: [1.2, 0.4]`)).toThrow('Quadrant point x value must be between 0 and 1')

    expect(() => parse(`quadrantChart
      Campaign A: [0.4, -0.1]`)).toThrow('Quadrant point y value must be between 0 and 1')
  })
})
