import type { IReadingPoint } from '@fleet/contracts';
import {
  DEVICE_STATE_DISPLAY_MAP,
  SPARKLINE_BAND_FILL,
  SPARKLINE_BAND_OPACITY,
  SPARKLINE_COORDINATE_DECIMALS,
  SPARKLINE_DASH,
  SPARKLINE_DOT_RADIUS,
  SPARKLINE_HEIGHT,
  SPARKLINE_MIN_POINTS,
  SPARKLINE_MIN_SPAN,
  SPARKLINE_PADDING,
  SPARKLINE_SPAN_HEADROOM,
  SPARKLINE_STROKE_WIDTH,
  SPARKLINE_WIDTH,
} from '../constants';
import type { DeviceState } from '../interfaces';

interface ISparklineProps {
  points: IReadingPoint[];
  min: number | null;
  max: number | null;
  state: DeviceState;
}

export const Sparkline = ({ points, min, max, state }: ISparklineProps) => {
  if (points.length < SPARKLINE_MIN_POINTS) return <span aria-hidden className="block h-13" />;

  const { stroke, isDashed, hasLastPoint } = DEVICE_STATE_DISPLAY_MAP[state];
  const values = points.map((point) => point.avg);
  const dataLow = Math.min(...values);
  const dataHigh = Math.max(...values);
  const middle = (dataLow + dataHigh) / 2;
  const span = Math.max(dataHigh - dataLow, SPARKLINE_MIN_SPAN) * SPARKLINE_SPAN_HEADROOM;
  const low = middle - span / 2;
  const high = middle + span / 2;
  const scaleX = (index: number): number =>
    SPARKLINE_PADDING + (index / (points.length - 1)) * (SPARKLINE_WIDTH - SPARKLINE_PADDING * 2);
  const scaleY = (value: number): number =>
    SPARKLINE_HEIGHT - SPARKLINE_PADDING - ((value - low) / span) * (SPARKLINE_HEIGHT - SPARKLINE_PADDING * 2);
  const clampY = (value: number): number => Math.min(SPARKLINE_HEIGHT, Math.max(0, scaleY(value)));
  const coordinates = values.map((value, index) => [scaleX(index), scaleY(value)] as const);
  const line = coordinates
    .map(
      ([x, y], index) =>
        `${index === 0 ? 'M' : 'L'}${x.toFixed(SPARKLINE_COORDINATE_DECIMALS)},${y.toFixed(SPARKLINE_COORDINATE_DECIMALS)}`,
    )
    .join(' ');
  const [lastX, lastY] = coordinates[coordinates.length - 1] ?? [0, 0];
  const bandTop = max === null ? 0 : clampY(max);
  const bandBottom = min === null ? SPARKLINE_HEIGHT : clampY(min);

  return (
    <svg
      viewBox={`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`}
      preserveAspectRatio="none"
      className="h-13 w-full overflow-visible"
      aria-hidden
    >
      {max !== null && max < high && (
        <rect
          x={0}
          y={0}
          width={SPARKLINE_WIDTH}
          height={bandTop}
          fill={SPARKLINE_BAND_FILL}
          fillOpacity={SPARKLINE_BAND_OPACITY}
        />
      )}
      {min !== null && min > low && (
        <rect
          x={0}
          y={bandBottom}
          width={SPARKLINE_WIDTH}
          height={SPARKLINE_HEIGHT - bandBottom}
          fill={SPARKLINE_BAND_FILL}
          fillOpacity={SPARKLINE_BAND_OPACITY}
        />
      )}
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth={SPARKLINE_STROKE_WIDTH}
        strokeLinejoin="round"
        strokeDasharray={isDashed ? SPARKLINE_DASH : undefined}
        vectorEffect="non-scaling-stroke"
      />
      {hasLastPoint && <circle cx={lastX} cy={lastY} r={SPARKLINE_DOT_RADIUS} fill={stroke} />}
    </svg>
  );
};
