import React, { useMemo, useState } from "react";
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
import LtrView from "./LtrView";

interface Props {
  game: Game;
}

const CHART_HEIGHT = 210;
const PLOT = {
  left: 44,
  right: 12,
  top: 12,
  bottom: 28,
} as const;
const LINE_WIDTH = 3;
const DOT_SIZE = 8;
const AXIS_LABEL_HEIGHT = 14;
const ROUND_LABEL_WIDTH = 24;

/**
 * Native twin of the web SVG chart. SVG elements are not valid React Native
 * components, and the chart is only straight segments and dots, so plain Views
 * draw it without adding a native dependency.
 */
export default function ScoreChart({ game }: Props) {
  const { t, lang } = useI18n();
  const [width, setWidth] = useState(0);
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

  const leader = standings(game, roundNumbers[roundNumbers.length - 1])[0];
  const { plotWidth, plotHeight, xTicks, yTicks, xForRound, yForTotal } =
    scoreChartGeometry(series, width, CHART_HEIGHT, PLOT);

  return (
    <View style={styles.root}>
      <Text accessibilityRole="header" style={styles.heading}>
        {t.stats.scoreEvolution}
      </Text>
      {/* Rounds ascend to the right in every language. */}
      <LtrView
        style={styles.plot}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t.stats.chartLabel(
          leader?.player.name ?? "",
          roundNumbers.length
        )}
      >
        {width > 0 ? (
          <>
            {xTicks.map((roundNumber) => {
              const x = xForRound(roundNumber);
              return (
                <React.Fragment key={`round-${roundNumber}`}>
                  <View
                    style={[
                      styles.gridLine,
                      { left: x, top: PLOT.top, width: 1, height: plotHeight },
                    ]}
                  />
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.axisLabel,
                      {
                        left: x - ROUND_LABEL_WIDTH / 2,
                        top: CHART_HEIGHT - AXIS_LABEL_HEIGHT - 4,
                        width: ROUND_LABEL_WIDTH,
                        textAlign: "center",
                      },
                    ]}
                  >
                    {roundNumber}
                  </Text>
                </React.Fragment>
              );
            })}

            {yTicks.map((total) => {
              const y = yForTotal(total);
              return (
                <React.Fragment key={`total-${total}`}>
                  <View
                    style={[
                      styles.gridLine,
                      total === 0 && styles.zeroLine,
                      { left: PLOT.left, top: y, width: plotWidth, height: 1 },
                    ]}
                  />
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[
                      styles.axisLabel,
                      total === 0 && styles.zeroLabel,
                      {
                        left: 0,
                        top: y - AXIS_LABEL_HEIGHT / 2,
                        width: PLOT.left - 9,
                        textAlign: "right",
                      },
                    ]}
                  >
                    {chartFormatters.formatTotal(total)}
                  </Text>
                </React.Fragment>
              );
            })}

            {series.map((player, playerIndex) => {
              const color =
                scoreSeriesColors[playerIndex % scoreSeriesColors.length];
              const points = player.points.map((point) => ({
                roundNumber: point.roundNumber,
                x: xForRound(point.roundNumber),
                y: yForTotal(point.total),
              }));
              return (
                <React.Fragment key={player.playerId}>
                  {points.slice(1).map((point, index) => {
                    const from = points[index];
                    const dx = point.x - from.x;
                    const dy = point.y - from.y;
                    // Extended by the stroke width so the rounded ends meet.
                    const length = Math.hypot(dx, dy) + LINE_WIDTH;
                    // Views rotate around their center: place the midpoint.
                    return (
                      <View
                        key={`segment-${point.roundNumber}`}
                        style={[
                          styles.segment,
                          {
                            left: (from.x + point.x - length) / 2,
                            top: (from.y + point.y - LINE_WIDTH) / 2,
                            width: length,
                            backgroundColor: color,
                            transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
                          },
                        ]}
                      />
                    );
                  })}
                  {points.map((point) => (
                    <View
                      key={`dot-${point.roundNumber}`}
                      style={[
                        styles.dot,
                        {
                          left: point.x - DOT_SIZE / 2,
                          top: point.y - DOT_SIZE / 2,
                          borderColor: color,
                        },
                      ]}
                    />
                  ))}
                </React.Fragment>
              );
            })}
          </>
        ) : null}
      </LtrView>

      <View style={styles.legend}>
        {series.map((player, playerIndex) => (
          <View
            key={player.playerId}
            style={styles.legendItem}
            accessible
            accessibilityLabel={summaries[playerIndex]?.label}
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
            <Text numberOfLines={1} style={styles.legendName}>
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
  plot: {
    width: "100%",
    height: CHART_HEIGHT,
  },
  gridLine: {
    position: "absolute",
    backgroundColor: colors.cardBorder,
  },
  zeroLine: { backgroundColor: colors.textDim },
  segment: {
    position: "absolute",
    height: LINE_WIDTH,
    borderRadius: LINE_WIDTH / 2,
  },
  dot: {
    position: "absolute",
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 2,
    backgroundColor: colors.card,
  },
  axisLabel: {
    position: "absolute",
    color: colors.textDim,
    fontSize: 11,
    lineHeight: AXIS_LABEL_HEIGHT,
  },
  zeroLabel: { color: colors.text },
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
