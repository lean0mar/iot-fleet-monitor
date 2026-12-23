import type { IReadingPoint, IThresholdRule, Metric } from '@fleet/contracts';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getMetricDisplay } from '@/modules/core/constants';
import { formatClock, formatValue } from '@/modules/core/utils';
import {
  AXIS_TIME_FORMAT,
  READINGS_CHART_AVERAGE_KEY,
  READINGS_CHART_AXIS_COLOR,
  READINGS_CHART_AXIS_TICK,
  READINGS_CHART_BAND_OPACITY,
  READINGS_CHART_GRID_DASH,
  READINGS_CHART_HEIGHT_PX,
  READINGS_CHART_LINE_WIDTH,
  READINGS_CHART_MARGIN,
  READINGS_CHART_SERIES_COLOR,
  READINGS_CHART_THRESHOLD_COLOR,
  READINGS_CHART_THRESHOLD_DASH,
  READINGS_CHART_TOOLTIP_STYLE,
  READINGS_CHART_Y_AXIS_WIDTH,
} from '../constants';
import type { IChartRow } from '../interfaces';

interface IReadingsChartProps {
  metric: Metric;
  points: IReadingPoint[];
  rule: IThresholdRule | undefined;
}

export const ReadingsChart = ({ metric, points, rule }: IReadingsChartProps) => {
  const rows: IChartRow[] = points.map((point) => ({
    t: new Date(point.t).getTime(),
    avg: point.avg,
    band: [point.min, point.max],
  }));

  return (
    <ResponsiveContainer width="100%" height={READINGS_CHART_HEIGHT_PX}>
      <ComposedChart data={rows} title={`${getMetricDisplay(metric).label} chart`} margin={READINGS_CHART_MARGIN}>
        <CartesianGrid stroke={READINGS_CHART_AXIS_COLOR} strokeDasharray={READINGS_CHART_GRID_DASH} vertical={false} />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(value: number) => AXIS_TIME_FORMAT.format(value)}
          tick={READINGS_CHART_AXIS_TICK}
          stroke={READINGS_CHART_AXIS_COLOR}
        />
        <YAxis
          tick={READINGS_CHART_AXIS_TICK}
          stroke={READINGS_CHART_AXIS_COLOR}
          domain={['auto', 'auto']}
          width={READINGS_CHART_Y_AXIS_WIDTH}
        />
        <Tooltip
          separator=": "
          contentStyle={READINGS_CHART_TOOLTIP_STYLE}
          labelFormatter={(value) => formatClock(new Date(Number(value)).toISOString())}
          formatter={(value, name) =>
            name === READINGS_CHART_AVERAGE_KEY && typeof value === 'number'
              ? [formatValue(metric, value), 'Average']
              : [null, null]
          }
        />
        {rule?.max != null && (
          <ReferenceLine
            y={rule.max}
            stroke={READINGS_CHART_THRESHOLD_COLOR}
            strokeDasharray={READINGS_CHART_THRESHOLD_DASH}
            ifOverflow="extendDomain"
          />
        )}
        {rule?.min != null && (
          <ReferenceLine
            y={rule.min}
            stroke={READINGS_CHART_THRESHOLD_COLOR}
            strokeDasharray={READINGS_CHART_THRESHOLD_DASH}
            ifOverflow="extendDomain"
          />
        )}
        <Area
          dataKey="band"
          stroke="none"
          fill={READINGS_CHART_SERIES_COLOR}
          fillOpacity={READINGS_CHART_BAND_OPACITY}
          isAnimationActive={false}
        />
        <Line
          dataKey={READINGS_CHART_AVERAGE_KEY}
          stroke={READINGS_CHART_SERIES_COLOR}
          strokeWidth={READINGS_CHART_LINE_WIDTH}
          dot={false}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
};
