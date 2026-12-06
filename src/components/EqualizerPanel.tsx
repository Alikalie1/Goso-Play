import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { eqThemes, type EqTheme } from '@/components/eqTheme';

const CHART_WIDTH = 280;
const CHART_HEIGHT = 216;
const BAND_X = [30, 85, 140, 195, 250];
const FREQUENCIES = ['60', '230', '910', '3.6k', '14k'];
export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0],
  Rock: [5, 3, -2, 3, 6],
  Pop: [-1, 3, 5, 2, -1],
  Jazz: [3, 2, -2, 2, 4],
  Bass: [8, 5, 0, -1, -2],
  Vocal: [-2, 1, 5, 4, 0],
};

export type EqualizerValue = {
  enabled: boolean;
  gains: number[];
  bass: number;
};

type Props = {
  theme: EqTheme;
  value: EqualizerValue;
  preset: string;
  onChange: (value: EqualizerValue) => void;
  onPresetChange: (preset: string) => void;
};

type Point = [number, number];

function yOf(gain: number): number {
  return 100 - gain * 6.5;
}

function smooth(points: Point[]): string {
  let path = `M${points[0][0]} ${points[0][1]}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[index - 1] ?? points[index];
    const b = points[index];
    const c = points[index + 1];
    const d = points[index + 2] ?? c;
    path += ` C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6}`;
    path += ` ${c[0] - (d[0] - b[0]) / 6} ${c[1] - (d[1] - b[1]) / 6} ${c[0]} ${c[1]}`;
  }
  return path;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function dialPoint(degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [32 + 24 * Math.sin(radians), 32 - 24 * Math.cos(radians)];
}

export function EqualizerPanel({
  theme,
  value,
  preset,
  onChange,
  onPresetChange,
}: Props) {
  const colors = eqThemes[theme];
  const [chartWidth, setChartWidth] = useState(CHART_WIDTH);
  const [spectrumPhase, setSpectrumPhase] = useState(0);
  const activeBand = useRef(0);
  const bassStart = useRef({ value: value.bass, pageY: 0 });
  const chartHeight = (chartWidth * CHART_HEIGHT) / CHART_WIDTH;
  const setBand = (index: number, viewY: number) => {
    const chartY = (viewY * CHART_HEIGHT) / chartHeight;
    const gain = clamp(Math.round((100 - chartY) / 6.5), -12, 12);
    const gains = [...value.gains];
    gains[index] = gain;
    onChange({ ...value, gains });
    onPresetChange('Custom');
  };

  const points: Point[] = value.gains.map((gain, index) => [BAND_X[index], yOf(gain)]);
  const curve = smooth([[12, points[0][1]], ...points, [268, points[points.length - 1][1]]]);
  const spectrum = Array.from({ length: 28 }, (_, index) => {
    const nearestBand = Math.round((index / 27) * (value.gains.length - 1));
    const variation = Math.sin(spectrumPhase + index * 0.73);
    const amplitude = clamp(14 + variation * 9 + value.gains[nearestBand] * 1.8, 4, 38);
    return { x: 16 + index * 9.2, y: 178 - amplitude };
  });
  const start = dialPoint(-135);
  const end = dialPoint(135);
  const angle = -135 + value.bass * 2.7;
  const knob = dialPoint(angle);
  const fillSweep = value.bass * 2.7 > 180;

  useEffect(() => {
    const timer = setInterval(() => setSpectrumPhase((phase) => (phase + 0.24) % (Math.PI * 2)), 90);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={[styles.frame, { backgroundColor: colors.bg }]}>
      <View style={styles.heading}>
        <View>
          <Text style={[styles.title, { color: colors.tx }]}>Curve equalizer</Text>
          <Text style={[styles.subtitle, { color: colors.mu }]}>Five bands · {preset}</Text>
        </View>
        <Switch
          accessibilityLabel="Enable equalizer"
          value={value.enabled}
          trackColor={{ true: colors.ln, false: colors.gr }}
          thumbColor="#FFFFFF"
          onValueChange={(enabled) => onChange({ ...value, enabled })}
        />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View
          onLayout={(event) => setChartWidth(Math.max(1, event.nativeEvent.layout.width))}
          style={[styles.chartTouchArea, { opacity: value.enabled ? 1 : 0.42 }]}
          onStartShouldSetResponder={() => value.enabled}
          onMoveShouldSetResponder={() => value.enabled}
          onResponderGrant={(event) => {
            const x = (event.nativeEvent.locationX * CHART_WIDTH) / chartWidth;
            activeBand.current = BAND_X.reduce(
              (closest, currentX, index) =>
                Math.abs(currentX - x) < Math.abs(BAND_X[closest] - x) ? index : closest,
              0,
            );
            setBand(activeBand.current, event.nativeEvent.locationY);
          }}
          onResponderMove={(event) => setBand(activeBand.current, event.nativeEvent.locationY)}
          onResponderTerminationRequest={() => false}>
          <Svg
            width="100%"
            height={chartHeight}
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            pointerEvents="none">
            {[12, 6, 0, -6, -12].map((gain) => (
              <Line
                key={`grid-${gain}`}
                x1={18}
                x2={270}
                y1={yOf(gain)}
                y2={yOf(gain)}
                stroke={colors.gr}
                strokeWidth={gain === 0 ? 1.5 : 1}
                strokeDasharray={gain === 0 ? undefined : '2 4'}
              />
            ))}
            {spectrum.map(({ x, y }, index) => (
              <Line
                key={`spectrum-${index}`}
                x1={x}
                x2={x}
                y1={178}
                y2={y}
                stroke={colors.ln}
                strokeOpacity={0.28}
                strokeWidth={3}
                strokeLinecap="round"
              />
            ))}
            <Path d={`${curve} L268 178 L12 178 Z`} fill={colors.ln} fillOpacity={0.12} />
            <Path
              d={curve}
              fill="none"
              stroke={colors.ln}
              strokeWidth={3}
              strokeLinecap="round"
            />
            {BAND_X.map((x, index) => (
              <Line
                key={`rail-${index}`}
                x1={x}
                x2={x}
                y1={22}
                y2={178}
                stroke={colors.gr}
                strokeWidth={6}
                strokeLinecap="round"
              />
            ))}
            {BAND_X.map((x, index) => (
              <Line
                key={`gain-${index}`}
                x1={x}
                x2={x}
                y1={100}
                y2={yOf(value.gains[index])}
                stroke={colors.ln}
                strokeOpacity={0.6}
                strokeWidth={6}
                strokeLinecap="round"
              />
            ))}
            {BAND_X.map((x, index) => (
              <Circle
                key={`handle-${index}`}
                cx={x}
                cy={yOf(value.gains[index])}
                r={11}
                fill={colors.hd}
                stroke={colors.bg}
                strokeWidth={3}
              />
            ))}
            {FREQUENCIES.map((frequency, index) => (
              <SvgText
                key={`frequency-${frequency}`}
                x={BAND_X[index]}
                y={198}
                fill={colors.mu}
                fontSize={11}
                textAnchor="middle">
                {frequency}
              </SvgText>
            ))}
            {value.gains.map((gain, index) => (
              <SvgText
                key={`value-${index}`}
                x={BAND_X[index]}
                y={212}
                fill={colors.tx}
                fontSize={11}
                fontWeight="500"
                textAnchor="middle">
                {gain > 0 ? '+' : ''}{gain}
              </SvgText>
            ))}
          </Svg>
        </View>
      </View>

      <View style={[styles.card, styles.bassCard, { backgroundColor: colors.card }]}>
        <View
          style={[styles.knobTouchArea, { opacity: value.enabled ? 1 : 0.42 }]}
          onStartShouldSetResponder={() => value.enabled}
          onMoveShouldSetResponder={() => value.enabled}
          onResponderGrant={(event) => {
            bassStart.current = {
              value: value.bass,
              pageY: event.nativeEvent.pageY,
            };
          }}
          onResponderMove={(event) => {
            const delta = event.nativeEvent.pageY - bassStart.current.pageY;
            const bass = clamp(bassStart.current.value - delta * 0.8, 0, 100);
            onChange({ ...value, bass });
            onPresetChange('Custom');
          }}
          onResponderTerminationRequest={() => false}>
          <Svg width={64} height={64} viewBox="0 0 64 64" pointerEvents="none">
            <Path
              d={`M${start[0]} ${start[1]} A24 24 0 1 1 ${end[0]} ${end[1]}`}
              fill="none"
              stroke={colors.gr}
              strokeWidth={5}
              strokeLinecap="round"
            />
            {value.bass > 0 && (
              <Path
                d={`M${start[0]} ${start[1]} A24 24 0 ${fillSweep ? 1 : 0} 1 ${knob[0]} ${knob[1]}`}
                fill="none"
                stroke={colors.hd}
                strokeWidth={5}
                strokeLinecap="round"
              />
            )}
            {value.bass > 0 && <Circle cx={knob[0]} cy={knob[1]} r={4} fill={colors.tx} />}
            <SvgText x={32} y={37} fill={colors.tx} fontSize={14} textAnchor="middle">
              {Math.round(value.bass)}
            </SvgText>
          </Svg>
        </View>
        <View style={styles.bassCopy}>
          <Text style={[styles.bassTitle, { color: colors.tx }]}>Bass boost</Text>
          <Text style={[styles.subtitle, { color: colors.mu }]}>Drag the dial up or down</Text>
        </View>
      </View>

      <View style={styles.presets}>
        {Object.entries(EQ_PRESETS).map(([name, gains]) => {
          const selected = preset === name;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={name}
              onPress={() => {
                const bass = name === 'Bass' ? 72 : name === 'Flat' ? 30 : value.bass;
                onChange({ ...value, gains, bass });
                onPresetChange(name);
              }}
              style={[
                styles.chip,
                { backgroundColor: selected ? colors.ln : colors.chip },
              ]}>
              <Text style={{ color: selected ? colors.on : colors.tx }}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 28,
    gap: 12,
    padding: 18,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 3,
    fontSize: 12,
  },
  card: {
    borderRadius: 20,
    padding: 12,
  },
  chartTouchArea: {
    width: '100%',
  },
  bassCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  knobTouchArea: {
    width: 64,
    height: 64,
  },
  bassCopy: {
    flex: 1,
  },
  bassTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
});
