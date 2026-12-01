import type { PieChartConfig, PieChartPresentationOptions } from './pie';
import { type BaseChartConfig, type CartesianChartPresentationOptions, ChartType } from './common';
import type { BarChartConfig, BarChartPresentationOptions } from './bar';
import type { ComposedChartConfig } from './composed';
import type { LineChartConfig } from './line';

/**
 * These are all the different chart config types. Anything that is more than the generic chart config has it's own file
 */

/**
 * @description Gauge Chart
 */
export type GaugeChartConfig = BaseChartConfig & {
  chartType: ChartType.Gauge;
};

export const isGaugeChartConfig = (config: BaseChartConfig): config is GaugeChartConfig =>
  config.chartType === ChartType.Gauge;

export type ChartConfig =
  | GaugeChartConfig
  | ComposedChartConfig
  | BarChartConfig
  | PieChartConfig
  | LineChartConfig;

export type ChartPresentationOptions =
  | BarChartPresentationOptions
  | PieChartPresentationOptions
  | CartesianChartPresentationOptions;
