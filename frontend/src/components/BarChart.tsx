import React from 'react';
import ReactECharts from 'echarts-for-react';
import { GroupComparisonItem } from '../types';

interface BarChartProps {
  title?: string;
  data: GroupComparisonItem[];
  metric?: 'mean' | 'median' | 'passRate' | 'excellentRate' | 'stdDev';
  height?: number;
}

const BarChart: React.FC<BarChartProps> = ({
  title,
  data,
  metric = 'mean',
  height = 350,
}) => {
  const xAxisData = data.map((d) => d.groupName);

  const metricLabels: Record<string, string> = {
    mean: '平均分',
    median: '中位数',
    passRate: '及格率',
    excellentRate: '优秀率',
    stdDev: '标准差',
  };

  const isPercent = metric === 'passRate' || metric === 'excellentRate';

  const values = data.map((d) => {
    const v = d.stats[metric] as number;
    return isPercent ? +(v * 100).toFixed(1) : +v.toFixed(1);
  });

  const colorMap: Record<string, string> = {
    mean: '#91cc75',
    median: '#fac858',
    passRate: '#73c0de',
    excellentRate: '#ee6666',
    stdDev: '#9a60b4',
  };

  const option = {
    title: title
      ? {
          text: title,
          left: 'center',
          textStyle: { fontSize: 16, fontWeight: 600 },
        }
      : undefined,
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const p = params[0];
        const value = isPercent ? `${p.value}%` : p.value;
        return `${p.name}<br/>${metricLabels[metric]}: ${value}`;
      },
    },
    grid: {
      left: 60,
      right: 30,
      top: title ? 60 : 30,
      bottom: 80,
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLabel: { rotate: 30, interval: 0, fontSize: 12 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      name: isPercent ? '百分比(%)' : '分数',
      nameTextStyle: { fontSize: 12 },
    },
    series: [
      {
        type: 'bar',
        data: values,
        itemStyle: {
          color: colorMap[metric] || '#5470c6',
          borderRadius: [4, 4, 0, 0],
        },
        label: {
          show: true,
          position: 'top',
          fontSize: 11,
          formatter: (params: any) =>
            isPercent ? `${params.value}%` : params.value,
        },
        barMaxWidth: 40,
      },
    ],
  };

  return <ReactECharts option={option} style={{ height }} notMerge={true} lazyUpdate={true} />;
};

export default BarChart;
