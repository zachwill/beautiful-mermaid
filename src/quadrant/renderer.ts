import type { PositionedQuadrantChart } from './types.ts'
import type { DiagramColors } from '../theme.ts'
import { svgOpenTag, buildStyleBlock } from '../theme.ts'
import { renderMultilineText, escapeXml } from '../multiline-utils.ts'
import { TEXT_BASELINE_SHIFT, estimateTextWidth } from '../styles.ts'

// ============================================================================
// Quadrant chart SVG renderer
//
// Renders positioned quadrant charts to SVG strings.
// Visual style: closer to Mermaid's native quadrant chart — flat plot surface,
// square frame, plain data labels, and restrained interactivity layered on top.
// ============================================================================

const FONT = {
  titleSize: 20,
  titleWeight: 600,
  axisSize: 16,
  axisWeight: 500,
  quadrantSize: 17,
  quadrantWeight: 500,
  pointLabelSize: 13,
  pointLabelWeight: 500,
} as const

const TIP = {
  fontSize: 15,
  fontWeight: 500,
  height: 32,
  padX: 14,
  offsetY: 12,
  rx: 8,
  minY: 4,
  pointerSize: 6,
} as const

export function renderQuadrantChartSvg(
  chart: PositionedQuadrantChart,
  colors: DiagramColors,
  font: string = 'Inter',
  transparent: boolean = false,
  interactive: boolean = false,
): string {
  const parts: string[] = []

  parts.push(svgOpenTag(chart.width, chart.height, colors, transparent))
  parts.push(buildStyleBlock(font, false))
  parts.push(quadrantStyles(interactive))

  const { plotArea, axisCross } = chart

  parts.push('<g class="quadrant-chart">')
  parts.push('<g class="quadrant-plot">')
  parts.push(
    `<rect class="quadrant-plot-bg" x="${plotArea.x}" y="${plotArea.y}" width="${plotArea.width}" height="${plotArea.height}"/>`
  )
  parts.push('<g class="quadrant-plot-surface">')

  // Flat quadrant tints, closer to Mermaid's default presentation.
  parts.push(`<rect class="quadrant-fill quadrant-fill-2" x="${plotArea.x}" y="${plotArea.y}" width="${plotArea.width / 2}" height="${plotArea.height / 2}"/>`)
  parts.push(`<rect class="quadrant-fill quadrant-fill-1" x="${axisCross.x}" y="${plotArea.y}" width="${plotArea.width / 2}" height="${plotArea.height / 2}"/>`)
  parts.push(`<rect class="quadrant-fill quadrant-fill-3" x="${plotArea.x}" y="${axisCross.y}" width="${plotArea.width / 2}" height="${plotArea.height / 2}"/>`)
  parts.push(`<rect class="quadrant-fill quadrant-fill-4" x="${axisCross.x}" y="${axisCross.y}" width="${plotArea.width / 2}" height="${plotArea.height / 2}"/>`)

  // Center crosshair.
  parts.push(`<line class="quadrant-axis" x1="${axisCross.x}" y1="${plotArea.y}" x2="${axisCross.x}" y2="${plotArea.y + plotArea.height}"/>`)
  parts.push(`<line class="quadrant-axis" x1="${plotArea.x}" y1="${axisCross.y}" x2="${plotArea.x + plotArea.width}" y2="${axisCross.y}"/>`)
  parts.push('</g>')

  parts.push(
    `<rect class="quadrant-plot-frame" x="${plotArea.x}" y="${plotArea.y}" width="${plotArea.width}" height="${plotArea.height}"/>`
  )
  parts.push('</g>')

  // Quadrant labels
  for (const quadrant of chart.quadrants) {
    parts.push(
      renderMultilineText(
        quadrant.text,
        quadrant.x,
        quadrant.y,
        FONT.quadrantSize,
        `text-anchor="middle" font-size="${FONT.quadrantSize}" font-weight="${FONT.quadrantWeight}" class="quadrant-label quadrant-label-${quadrant.index}"`,
      )
    )
  }

  // Axis end labels
  if (chart.xAxis.minLabel) {
    parts.push(
      renderMultilineText(
        chart.xAxis.minLabel.text,
        chart.xAxis.minLabel.x,
        chart.xAxis.minLabel.y,
        FONT.axisSize,
        `text-anchor="middle" font-size="${FONT.axisSize}" font-weight="${FONT.axisWeight}" class="quadrant-axis-label"`,
      )
    )
  }

  if (chart.xAxis.maxLabel) {
    parts.push(
      renderMultilineText(
        chart.xAxis.maxLabel.text,
        chart.xAxis.maxLabel.x,
        chart.xAxis.maxLabel.y,
        FONT.axisSize,
        `text-anchor="middle" font-size="${FONT.axisSize}" font-weight="${FONT.axisWeight}" class="quadrant-axis-label"`,
      )
    )
  }

  if (chart.yAxis.minLabel) {
    parts.push(
      renderMultilineText(
        chart.yAxis.minLabel.text,
        chart.yAxis.minLabel.x,
        chart.yAxis.minLabel.y,
        FONT.axisSize,
        `text-anchor="middle" font-size="${FONT.axisSize}" font-weight="${FONT.axisWeight}" transform="rotate(-90 ${chart.yAxis.minLabel.x} ${chart.yAxis.minLabel.y})" class="quadrant-axis-label"`,
      )
    )
  }

  if (chart.yAxis.maxLabel) {
    parts.push(
      renderMultilineText(
        chart.yAxis.maxLabel.text,
        chart.yAxis.maxLabel.x,
        chart.yAxis.maxLabel.y,
        FONT.axisSize,
        `text-anchor="middle" font-size="${FONT.axisSize}" font-weight="${FONT.axisWeight}" transform="rotate(-90 ${chart.yAxis.maxLabel.x} ${chart.yAxis.maxLabel.y})" class="quadrant-axis-label"`,
      )
    )
  }

  // Points + plain labels
  for (const point of chart.points) {
    const tooltipText = formatTooltip(point.valueX, point.valueY)

    parts.push(
      `<g class="quadrant-point-group" data-label="${escapeXml(point.label)}" data-x="${point.valueX}" data-y="${point.valueY}">`
    )

    if (interactive) {
      parts.push(
        `<circle class="quadrant-point-hit" cx="${point.x}" cy="${point.y}" r="18"/>`
      )
    }

    parts.push(
      renderMultilineText(
        point.labelText.text,
        point.labelText.x,
        point.labelText.y,
        FONT.pointLabelSize,
        `text-anchor="middle" font-size="${FONT.pointLabelSize}" font-weight="${FONT.pointLabelWeight}" class="quadrant-point-label"`,
      )
    )
    parts.push(
      `<circle class="quadrant-point-ring" cx="${point.x}" cy="${point.y}" r="${point.radius + 4}"/>`
    )
    parts.push(
      `<circle class="quadrant-point" cx="${point.x}" cy="${point.y}" r="${point.radius}">` +
      `${interactive ? `<title>${escapeXml(`${point.label}: ${tooltipText}`)}</title>` : ''}` +
      `</circle>`
    )

    if (interactive) {
      parts.push(quadrantTooltip(point.x, point.y, tooltipText))
    }

    parts.push('</g>')
  }

  if (chart.title) {
    parts.push(
      renderMultilineText(
        chart.title.text,
        chart.title.x,
        chart.title.y,
        FONT.titleSize,
        `text-anchor="middle" font-size="${FONT.titleSize}" font-weight="${FONT.titleWeight}" class="quadrant-title"`,
      )
    )
  }

  parts.push('</g>')
  parts.push('</svg>')

  return parts.join('\n')
}

function quadrantStyles(interactive: boolean): string {
  const tipRules = interactive ? `
  .quadrant-point-hit { fill: transparent; }
  .quadrant-tip { opacity: 0; pointer-events: none; }
  .quadrant-tip-bg { fill: var(--_text); filter: drop-shadow(0 1px 3px color-mix(in srgb, var(--fg) 20%, transparent)); }
  .quadrant-tip-text { fill: var(--bg); font-size: ${TIP.fontSize}px; font-weight: ${TIP.fontWeight}; }
  .quadrant-tip-ptr { fill: var(--_text); }
  .quadrant-point-group:hover .quadrant-tip { opacity: 1; }
  .quadrant-point-group:hover .quadrant-point-ring { opacity: 1; }
  .quadrant-point-group:hover .quadrant-point { r: 7; }
` : ''

  return `<style>
  .quadrant-plot-bg {
    fill: var(--bg);
  }

  .quadrant-plot-frame {
    fill: none;
    stroke: color-mix(in srgb, var(--_line) 42%, var(--bg));
    stroke-width: 1.5;
  }

  .quadrant-axis {
    stroke: color-mix(in srgb, var(--_line) 42%, var(--bg));
    stroke-width: 1.5;
  }

  .quadrant-fill {
    stroke: none;
  }

  .quadrant-fill-1 {
    fill: color-mix(in srgb, var(--accent, var(--_arrow)) 16%, var(--bg));
  }

  .quadrant-fill-2 {
    fill: color-mix(in srgb, var(--_line) 8%, var(--bg));
  }

  .quadrant-fill-3 {
    fill: color-mix(in srgb, var(--_line) 6%, var(--bg));
  }

  .quadrant-fill-4 {
    fill: color-mix(in srgb, var(--bg) 96%, var(--_line) 4%);
  }

  .quadrant-title {
    fill: var(--_text);
  }

  .quadrant-axis-label {
    fill: var(--_text);
  }

  .quadrant-label {
    fill: var(--_text);
  }

  .quadrant-point-label {
    fill: var(--_text);
  }

  .quadrant-point-ring {
    fill: color-mix(in srgb, var(--accent, var(--_arrow)) 20%, transparent);
    stroke: none;
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  .quadrant-point {
    fill: var(--_text);
    stroke: none;
    transition: r 0.15s ease;
  }${tipRules}
  </style>`
}

function quadrantTooltip(cx: number, cy: number, text: string): string {
  const width = estimateTextWidth(text, TIP.fontSize, TIP.fontWeight) + TIP.padX * 2
  const x = cx - width / 2
  const y = Math.max(TIP.minY, cy - TIP.offsetY - TIP.height - TIP.pointerSize)
  const pointerY = y + TIP.height

  return (
    `<rect x="${r(x)}" y="${r(y)}" width="${r(width)}" height="${TIP.height}" rx="${TIP.rx}" class="quadrant-tip quadrant-tip-bg"/>` +
    `<polygon points="${r(cx - TIP.pointerSize)},${r(pointerY)} ${r(cx + TIP.pointerSize)},${r(pointerY)} ${r(cx)},${r(pointerY + TIP.pointerSize)}" class="quadrant-tip quadrant-tip-ptr"/>` +
    `<text x="${r(cx)}" y="${r(y + TIP.height / 2)}" text-anchor="middle" dy="${TEXT_BASELINE_SHIFT}" class="quadrant-tip quadrant-tip-text">${escapeXml(text)}</text>`
  )
}

function formatTooltip(x: number, y: number): string {
  return `x: ${formatValue(x)}, y: ${formatValue(y)}`
}

function formatValue(value: number): string {
  return value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

function r(value: number): string {
  return String(Math.round(value * 10) / 10)
}
