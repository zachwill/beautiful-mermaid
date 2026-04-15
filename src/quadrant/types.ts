// ============================================================================
// Quadrant chart types
//
// Models the parsed and positioned representations of a Mermaid quadrantChart
// diagram. Quadrant charts plot labeled points on a normalized 0..1 × 0..1
// plane split into four labeled regions.
// ============================================================================

export type QuadrantIndex = 1 | 2 | 3 | 4

/** Parsed quadrant chart — logical structure from mermaid text */
export interface QuadrantChart {
  /** Optional chart title */
  title?: string
  /** X-axis endpoint labels */
  xAxis: {
    minLabel?: string
    maxLabel?: string
  }
  /** Y-axis endpoint labels */
  yAxis: {
    minLabel?: string
    maxLabel?: string
  }
  /** Optional labels for the four quadrants */
  quadrants: Record<QuadrantIndex, string | undefined>
  /** Labeled points in normalized coordinates (0..1 for both axes) */
  points: QuadrantPoint[]
}

export interface QuadrantPoint {
  label: string
  x: number
  y: number
}

// ============================================================================
// Positioned quadrant chart — ready for SVG rendering
// ============================================================================

export interface PositionedQuadrantChart {
  width: number
  height: number
  title?: PositionedQuadrantText
  plotArea: {
    x: number
    y: number
    width: number
    height: number
  }
  axisCross: {
    x: number
    y: number
  }
  xAxis: {
    minLabel?: PositionedQuadrantText
    maxLabel?: PositionedQuadrantText
  }
  yAxis: {
    minLabel?: PositionedQuadrantText
    maxLabel?: PositionedQuadrantText
  }
  quadrants: PositionedQuadrantLabel[]
  points: PositionedQuadrantPoint[]
}

export interface PositionedQuadrantText {
  text: string
  x: number
  y: number
  width: number
  height: number
}

export interface PositionedQuadrantLabel extends PositionedQuadrantText {
  index: QuadrantIndex
}

export interface PositionedQuadrantPoint {
  label: string
  x: number
  y: number
  valueX: number
  valueY: number
  radius: number
  labelBox: {
    x: number
    y: number
    width: number
    height: number
  }
  labelText: PositionedQuadrantText
}
