import { normalizeBrTags } from '../multiline-utils.ts'
import type { QuadrantChart, QuadrantPoint, QuadrantIndex } from './types.ts'

// ============================================================================
// Quadrant chart parser
//
// Parses Mermaid quadrantChart syntax into a typed QuadrantChart structure.
//
// Supported directives:
//   quadrantChart
//   title Text
//   x-axis Low --> High
//   y-axis Low --> High
//   quadrant-1 Text
//   quadrant-2 Text
//   quadrant-3 Text
//   quadrant-4 Text
//   Label: [0.3, 0.6]
// ============================================================================

export function parseQuadrantChart(lines: string[]): QuadrantChart {
  if (lines.length === 0 || !/^quadrantchart\s*$/i.test(lines[0]!)) {
    throw new Error('Quadrant chart must start with "quadrantChart"')
  }

  const chart: QuadrantChart = {
    xAxis: {},
    yAxis: {},
    quadrants: {
      1: undefined,
      2: undefined,
      3: undefined,
      4: undefined,
    },
    points: [],
  }

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]!

    if (/^(?:classDef|class)\b/.test(line)) {
      continue
    }

    const titleMatch = line.match(/^title\s+(.+)$/i)
    if (titleMatch) {
      chart.title = normalizeBrTags(titleMatch[1]!.trim())
      continue
    }

    const xAxisMatch = line.match(/^x-axis\s+(.+?)(?:\s*-->\s*(.+))?$/i)
    if (xAxisMatch) {
      chart.xAxis.minLabel = normalizeBrTags(xAxisMatch[1]!.trim())
      if (xAxisMatch[2]) chart.xAxis.maxLabel = normalizeBrTags(xAxisMatch[2]!.trim())
      continue
    }

    const yAxisMatch = line.match(/^y-axis\s+(.+?)(?:\s*-->\s*(.+))?$/i)
    if (yAxisMatch) {
      chart.yAxis.minLabel = normalizeBrTags(yAxisMatch[1]!.trim())
      if (yAxisMatch[2]) chart.yAxis.maxLabel = normalizeBrTags(yAxisMatch[2]!.trim())
      continue
    }

    const quadrantMatch = line.match(/^quadrant-(1|2|3|4)\s+(.+)$/i)
    if (quadrantMatch) {
      const index = Number(quadrantMatch[1]) as QuadrantIndex
      chart.quadrants[index] = normalizeBrTags(quadrantMatch[2]!.trim())
      continue
    }

    const pointMatch = line.match(/^(.+?):\s*\[\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*\]\s*$/)
    if (pointMatch) {
      const point: QuadrantPoint = {
        label: normalizeBrTags(pointMatch[1]!.trim()),
        x: parseFloat(pointMatch[2]!),
        y: parseFloat(pointMatch[3]!),
      }

      if (Number.isNaN(point.x) || point.x < 0 || point.x > 1) {
        throw new Error(`Quadrant point x value must be between 0 and 1: "${line}"`)
      }

      if (Number.isNaN(point.y) || point.y < 0 || point.y > 1) {
        throw new Error(`Quadrant point y value must be between 0 and 1: "${line}"`)
      }

      chart.points.push(point)
      continue
    }
  }

  return chart
}
