import type { PlayerScoreSeries } from "./stats";

export interface ScoreChartInsets {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface ScoreChartGeometry {
  plotWidth: number;
  plotHeight: number;
  xTicks: number[];
  yTicks: number[];
  xForRound: (roundNumber: number) => number;
  yForTotal: (total: number) => number;
}

/** Two axis labels closer than this would print on top of each other. */
const MIN_Y_LABEL_GAP = 14;

/** Every round that has at least one scored total, ascending. */
export function chartRoundNumbers(series: readonly PlayerScoreSeries[]): number[] {
  return [
    ...new Set(
      series.flatMap((player) => player.points.map((point) => point.roundNumber))
    ),
  ].sort((a, b) => a - b);
}

function distinctRoundTicks(roundNumbers: readonly number[]): number[] {
  if (roundNumbers.length <= 7) return [...roundNumbers];

  const indexes = new Set<number>([0, roundNumbers.length - 1]);
  for (let index = 1; index < 6; index += 1) {
    indexes.add(Math.round((index * (roundNumbers.length - 1)) / 6));
  }
  return [...indexes]
    .sort((a, b) => a - b)
    .map((index) => roundNumbers[index]);
}

/**
 * Scales and ticks shared by the web SVG and the native chart, so a game draws
 * the same curves on every phone at the table.
 */
export function scoreChartGeometry(
  series: readonly PlayerScoreSeries[],
  width: number,
  height: number,
  insets: ScoreChartInsets
): ScoreChartGeometry {
  const roundNumbers = chartRoundNumbers(series);
  const firstRound = roundNumbers[0] ?? 0;
  const lastRound = roundNumbers[roundNumbers.length - 1] ?? firstRound;
  const totals = series.flatMap((player) =>
    player.points.map((point) => point.total)
  );
  const observedMin = Math.min(0, ...totals);
  const observedMax = Math.max(0, ...totals);
  const observedSpan = observedMax - observedMin;
  const domainPadding =
    observedSpan === 0 ? 10 : Math.max(5, observedSpan * 0.08);
  const domainMax = observedMax + domainPadding;
  const domainSpan = domainMax - (observedMin - domainPadding);
  const plotWidth = Math.max(0, width - insets.left - insets.right);
  const plotHeight = Math.max(0, height - insets.top - insets.bottom);

  const xForRound = (roundNumber: number) =>
    insets.left +
    ((roundNumber - firstRound) / Math.max(1, lastRound - firstRound)) *
      plotWidth;
  const yForTotal = (total: number) =>
    insets.top + ((domainMax - total) / domainSpan) * plotHeight;

  return {
    plotWidth,
    plotHeight,
    xTicks: distinctRoundTicks(roundNumbers),
    // Zero always keeps its label; an extreme hugging it gives way.
    yTicks: [...new Set([observedMax, 0, observedMin])].filter(
      (total) =>
        total === 0 ||
        Math.abs(yForTotal(total) - yForTotal(0)) >= MIN_Y_LABEL_GAP
    ),
    xForRound,
    yForTotal,
  };
}
