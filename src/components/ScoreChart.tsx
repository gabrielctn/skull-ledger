import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { browserLocale, useI18n } from "../i18n/context";
import { standings } from "../scoring";
import { cumulativeScoreSeries } from "../stats";
import { chartRoundNumbers, scoreChartGeometry } from "../scoreChartGeometry";
import {
  createScoreChartFormatters,
  scoreChartSummaries,
} from "../scoreChartSummary";
import { colors, scoreSeriesColors, spacing } from "../theme";
import type { Game } from "../types";

interface Props {
  game: Game;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 210;
const PLOT = {
  left: 52,
  right: 18,
  top: 18,
  bottom: 32,
} as const;

/** Responsive, dependency-free cumulative score chart for the web app. */
export default function ScoreChart({ game }: Props) {
  const { t, lang } = useI18n();
  const series = useMemo(() => cumulativeScoreSeries(game), [game]);

  const roundNumbers = useMemo(() => chartRoundNumbers(series), [series]);
  const chartFormatters = useMemo(
    () => createScoreChartFormatters(browserLocale(lang)),
    [lang]
  );
  const summaries = useMemo(
    () => scoreChartSummaries(series, chartFormatters.formatTotal, t.stats.chartPoint, t.stats.chartPlayer),
    [series, chartFormatters, t]
  );

  if (roundNumbers.length < 2) return null;

  const lastRound = roundNumbers[roundNumbers.length - 1];
  const { plotWidth, plotHeight, xTicks, yTicks, xForRound, yForTotal } =
    scoreChartGeometry(series, CHART_WIDTH, CHART_HEIGHT, PLOT);

  const leader = standings(game, lastRound)[0];
  const ariaLabel = t.stats.chartLabel(
    leader?.player.name ?? "",
    roundNumbers.length
  );

  return (
    <View style={styles.root}>
      <Text accessibilityRole="header" style={styles.heading}>
        {t.stats.scoreEvolution}
      </Text>
      <svg
        {...({ dir: "ltr" } as const)}
        role="img"
        aria-label={ariaLabel}
        width="100%"
        height={CHART_HEIGHT}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ direction: "ltr", display: "block", overflow: "visible" }}
      >
        <title>{ariaLabel}</title>

        {xTicks.map((roundNumber) => {
          const x = xForRound(roundNumber);
          return (
            <g key={`round-${roundNumber}`}>
              <line
                x1={x}
                x2={x}
                y1={PLOT.top}
                y2={PLOT.top + plotHeight}
                stroke={colors.cardBorder}
                strokeWidth="1"
                strokeDasharray="3 6"
              />
              <text
                x={x}
                y={CHART_HEIGHT - 8}
                fill={colors.textDim}
                fontSize="11"
                textAnchor="middle"
              >
                {roundNumber}
              </text>
            </g>
          );
        })}

        {yTicks.map((total) => {
          const y = yForTotal(total);
          const isZero = total === 0;
          return (
            <g key={`total-${total}`}>
              <line
                x1={PLOT.left}
                x2={PLOT.left + plotWidth}
                y1={y}
                y2={y}
                stroke={isZero ? colors.textDim : colors.cardBorder}
                strokeWidth={isZero ? "1.5" : "1"}
                strokeDasharray={isZero ? undefined : "3 6"}
              />
              <text
                x={PLOT.left - 9}
                y={y + 4}
                fill={isZero ? colors.text : colors.textDim}
                fontSize="11"
                textAnchor="end"
              >
                {chartFormatters.formatTotal(total)}
              </text>
            </g>
          );
        })}

        {series.map((player, playerIndex) => {
          if (player.points.length === 0) return null;
          const color = scoreSeriesColors[playerIndex % scoreSeriesColors.length];
          const path = player.points
            .map(
              (point, pointIndex) =>
                `${pointIndex === 0 ? "M" : "L"} ${xForRound(point.roundNumber).toFixed(2)} ${yForTotal(point.total).toFixed(2)}`
            )
            .join(" ");

          return (
            <g key={player.playerId}>
              <path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {player.points.map((point) => (
                <circle
                  key={point.roundNumber}
                  cx={xForRound(point.roundNumber)}
                  cy={yForTotal(point.total)}
                  r="3.5"
                  fill={colors.card}
                  stroke={color}
                  strokeWidth="2"
                />
              ))}
            </g>
          );
        })}
      </svg>

      {/* The legend is ordinary content — a list of swatch-and-name labels —
          so it mirrors with the rest of the interface. Only the plot above
          stays left-to-right, because its x axis is a scale. */}
      <View style={styles.legend}>
        {series.map((player, playerIndex) => (
          <View
            key={player.playerId}
            style={styles.legendItem}
            role="group"
            aria-label={summaries[playerIndex]?.label}
          >
            <View
              style={[
                styles.legendSwatch,
                {
                  backgroundColor:
                    scoreSeriesColors[playerIndex % scoreSeriesColors.length],
                },
              ]}
            />
            <Text accessible={false} aria-hidden numberOfLines={1} style={styles.legendName}>
              {player.name}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignSelf: "stretch",
    width: "100%",
    marginTop: spacing.md,
  },
  heading: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: spacing.xs,
    marginHorizontal: -spacing.sm,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 96,
    maxWidth: "50%",
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  legendSwatch: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginEnd: 6,
  },
  legendName: {
    flexShrink: 1,
    color: colors.textDim,
    fontSize: 12,
    writingDirection: "auto",
  },
});
