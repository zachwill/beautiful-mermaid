import { measureMultilineText } from '../text-metrics.ts'
import { estimateTextWidth, FONT_WEIGHTS } from '../styles.ts'
import { stripFormattingTags } from '../multiline-utils.ts'
import type {
  QuadrantChart,
  PositionedQuadrantChart,
  PositionedQuadrantLabel,
  PositionedQuadrantPoint,
  PositionedQuadrantText,
  QuadrantIndex,
} from './types.ts'

// ============================================================================
// Quadrant chart layout engine
//
// Computes positions for a normalized 0..1 × 0..1 scatter plot split into four
// labeled quadrants. Uses direct coordinate mapping — no graph layout engine.
// ============================================================================

const QUADRANT = {
  plotSize: 460,
  padding: 28,
  titleGap: 18,
  axisGap: 18,
  edgePad: 18,
  pointRadius: 6,
  titleFontSize: 20,
  titleFontWeight: 600,
  axisFontSize: 16,
  axisFontWeight: 500,
  quadrantFontSize: 17,
  quadrantFontWeight: 500,
  pointLabelFontSize: 13,
  pointLabelFontWeight: FONT_WEIGHTS.nodeLabel,
  pointLabelPadX: 0,
  pointLabelPadY: 0,
  pointLabelGap: 10,
  labelClearance: 6,
} as const

export function layoutQuadrantChart(chart: QuadrantChart): PositionedQuadrantChart {
  const plotSize = QUADRANT.plotSize
  const quadrantLabelMaxWidth = plotSize * 0.34
  const axisLabelMaxWidth = plotSize * 0.4
  const pointLabelMaxWidth = plotSize * 0.3

  const title = chart.title
    ? layoutText(chart.title, QUADRANT.titleFontSize, QUADRANT.titleFontWeight, plotSize + 80)
    : undefined

  const xMin = chart.xAxis.minLabel
    ? layoutText(chart.xAxis.minLabel, QUADRANT.axisFontSize, QUADRANT.axisFontWeight, axisLabelMaxWidth)
    : undefined
  const xMax = chart.xAxis.maxLabel
    ? layoutText(chart.xAxis.maxLabel, QUADRANT.axisFontSize, QUADRANT.axisFontWeight, axisLabelMaxWidth)
    : undefined
  const yMin = chart.yAxis.minLabel
    ? layoutText(chart.yAxis.minLabel, QUADRANT.axisFontSize, QUADRANT.axisFontWeight, axisLabelMaxWidth)
    : undefined
  const yMax = chart.yAxis.maxLabel
    ? layoutText(chart.yAxis.maxLabel, QUADRANT.axisFontSize, QUADRANT.axisFontWeight, axisLabelMaxWidth)
    : undefined

  const leftAxisWidth = Math.max(yMin?.width ?? 0, yMax?.width ?? 0)
  const bottomAxisHeight = Math.max(xMin?.height ?? 0, xMax?.height ?? 0)

  const plotX = QUADRANT.padding + leftAxisWidth + (leftAxisWidth > 0 ? QUADRANT.axisGap : 0)
  const plotY = QUADRANT.padding + (title ? title.height + QUADRANT.titleGap : 0)
  const width = Math.ceil(plotX + plotSize + QUADRANT.padding)
  const height = Math.ceil(plotY + plotSize + (bottomAxisHeight > 0 ? QUADRANT.axisGap + bottomAxisHeight : 0) + QUADRANT.padding)

  const axisCross = {
    x: plotX + plotSize / 2,
    y: plotY + plotSize / 2,
  }

  const positionedTitle = title
    ? positionText(title, plotX + plotSize / 2, QUADRANT.padding + title.height / 2)
    : undefined

  const positionedQuadrants: PositionedQuadrantLabel[] = buildQuadrantLabels(chart, plotX, plotY, plotSize, quadrantLabelMaxWidth)
  const positionedPoints = buildPoints(chart, plotX, plotY, plotSize, width, height, pointLabelMaxWidth)

  return {
    width,
    height,
    title: positionedTitle,
    plotArea: {
      x: plotX,
      y: plotY,
      width: plotSize,
      height: plotSize,
    },
    axisCross,
    xAxis: {
      minLabel: xMin ? positionText(xMin, plotX + plotSize * 0.25, plotY + plotSize + QUADRANT.axisGap + xMin.height / 2) : undefined,
      maxLabel: xMax ? positionText(xMax, plotX + plotSize * 0.75, plotY + plotSize + QUADRANT.axisGap + xMax.height / 2) : undefined,
    },
    yAxis: {
      minLabel: yMin ? positionText(yMin, plotX - QUADRANT.axisGap - QUADRANT.axisFontSize / 2, plotY + plotSize * 0.75) : undefined,
      maxLabel: yMax ? positionText(yMax, plotX - QUADRANT.axisGap - QUADRANT.axisFontSize / 2, plotY + plotSize * 0.25) : undefined,
    },
    quadrants: positionedQuadrants,
    points: positionedPoints,
  }
}

function buildQuadrantLabels(
  chart: QuadrantChart,
  plotX: number,
  plotY: number,
  plotSize: number,
  maxWidth: number,
): PositionedQuadrantLabel[] {
  const labels: PositionedQuadrantLabel[] = []
  const centers: Record<QuadrantIndex, { x: number; y: number }> = {
    1: { x: plotX + plotSize * 0.75, y: plotY + 22 },
    2: { x: plotX + plotSize * 0.25, y: plotY + 22 },
    3: { x: plotX + plotSize * 0.25, y: plotY + plotSize * 0.5 + 22 },
    4: { x: plotX + plotSize * 0.75, y: plotY + plotSize * 0.5 + 22 },
  }

  for (const index of [1, 2, 3, 4] as const) {
    const text = chart.quadrants[index]
    if (!text) continue
    const measured = layoutText(text, QUADRANT.quadrantFontSize, QUADRANT.quadrantFontWeight, maxWidth)
    const center = centers[index]
    labels.push({
      index,
      ...positionText(measured, center.x, center.y),
    })
  }

  return labels
}

function buildPoints(
  chart: QuadrantChart,
  plotX: number,
  plotY: number,
  plotSize: number,
  width: number,
  height: number,
  maxLabelWidth: number,
): PositionedQuadrantPoint[] {
  const points: PositionedQuadrantPoint[] = []
  const placedBoxes: Array<{ x: number; y: number; width: number; height: number }> = []

  for (const point of chart.points) {
    const x = plotX + point.x * plotSize
    const y = plotY + (1 - point.y) * plotSize
    const measured = layoutText(point.label, QUADRANT.pointLabelFontSize, QUADRANT.pointLabelFontWeight, maxLabelWidth)
    const boxWidth = measured.width + QUADRANT.pointLabelPadX * 2
    const boxHeight = measured.height + QUADRANT.pointLabelPadY * 2

    const preferLeft = point.x > 0.8
    const preferRight = point.x < 0.18
    const preferAbove = point.y < 0.14

    const labelBox = resolveLabelBox(
      {
        x: preferLeft
          ? x - QUADRANT.pointRadius - QUADRANT.pointLabelGap - boxWidth
          : preferRight
            ? x + QUADRANT.pointRadius + QUADRANT.pointLabelGap
            : x - boxWidth / 2,
        y: preferAbove
          ? y - QUADRANT.pointRadius - QUADRANT.pointLabelGap - boxHeight
          : y + QUADRANT.pointRadius + QUADRANT.pointLabelGap,
        width: boxWidth,
        height: boxHeight,
      },
      {
        x: plotX + QUADRANT.edgePad,
        y: plotY + QUADRANT.edgePad,
        width: plotSize - QUADRANT.edgePad * 2,
        height: plotSize - QUADRANT.edgePad * 2,
      },
      placedBoxes,
      preferAbove ? -1 : 1,
    )

    placedBoxes.push(labelBox)

    points.push({
      label: point.label,
      x,
      y,
      valueX: point.x,
      valueY: point.y,
      radius: QUADRANT.pointRadius,
      labelBox,
      labelText: positionText(measured, labelBox.x + labelBox.width / 2, labelBox.y + labelBox.height / 2),
    })
  }

  return points
}

function resolveLabelBox(
  box: { x: number; y: number; width: number; height: number },
  bounds: { x: number; y: number; width: number; height: number },
  placedBoxes: Array<{ x: number; y: number; width: number; height: number }>,
  directionY: 1 | -1,
): { x: number; y: number; width: number; height: number } {
  let candidate = clampBox(box, bounds)

  for (let i = 0; i < 10; i++) {
    const overlapping = placedBoxes.some(other => boxesOverlap(candidate, other))
    if (!overlapping) return candidate

    const next = {
      ...candidate,
      y: candidate.y + directionY * (candidate.height + QUADRANT.labelClearance),
    }
    const clamped = clampBox(next, bounds)

    if (clamped.y === candidate.y) {
      candidate = clampBox({ ...candidate, y: candidate.y - directionY * (candidate.height + QUADRANT.labelClearance) }, bounds)
    } else {
      candidate = clamped
    }
  }

  return candidate
}

function clampBox(
  box: { x: number; y: number; width: number; height: number },
  bounds: { x: number; y: number; width: number; height: number },
): { x: number; y: number; width: number; height: number } {
  return {
    ...box,
    x: clamp(box.x, bounds.x, bounds.x + bounds.width - box.width),
    y: clamp(box.y, bounds.y, bounds.y + bounds.height - box.height),
  }
}

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  )
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function layoutText(text: string, fontSize: number, fontWeight: number, maxWidth: number): PositionedQuadrantText {
  const wrapped = wrapText(text, fontSize, fontWeight, maxWidth)
  const metrics = measureMultilineText(wrapped, fontSize, fontWeight)
  return {
    text: wrapped,
    x: 0,
    y: 0,
    width: metrics.width,
    height: metrics.height,
  }
}

function positionText(text: PositionedQuadrantText, x: number, y: number): PositionedQuadrantText {
  return {
    ...text,
    x,
    y,
  }
}

function wrapText(text: string, fontSize: number, fontWeight: number, maxWidth: number): string {
  const normalized = text
    .split('\n')
    .flatMap(line => line.split(/\s+/))
    .filter(Boolean)

  if (normalized.length <= 1) return text

  const lines: string[] = []
  let current = ''

  for (const word of normalized) {
    const candidate = current ? `${current} ${word}` : word
    if (measurePlainText(candidate, fontSize, fontWeight) <= maxWidth || current.length === 0) {
      current = candidate
      continue
    }

    lines.push(current)
    current = word
  }

  if (current) lines.push(current)

  return lines.join('\n')
}

function measurePlainText(text: string, fontSize: number, fontWeight: number): number {
  return estimateTextWidth(stripFormattingTags(text), fontSize, fontWeight)
}
