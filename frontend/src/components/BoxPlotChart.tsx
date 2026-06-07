import React from 'react';
import ReactECharts from 'echarts-for-react';
import { GroupComparisonItem } from '../types';

interface BoxPlotChartProps {
  title?: string;
  data: GroupComparisonItem[];
  height?: number;
  showLegend?: boolean;
}

const BoxPlotChart: React.FC<BoxPlotChartProps> = ({
  title,
  data,
  height = 400,
}) => {
  const xAxisData = data.map((d) => d.groupName);

  const boxData = data.map((d) => [
    d.boxPlot.min,
    d.boxPlot.q1,
    d.boxPlot.median,
    d.boxPlot.q3,
    d.boxPlot.max,
  ]);

  const outlierData: Array<[number, number]> = [];
  data.forEach((item, idx) => {
    item.boxPlot.outliers.forEach((o) => {
      outlierData.push([idx, o]);
    });
  });

  const hasWarnings = data.some((d) => d.lowSampleWarning);

  const option = {
    title: title
      ? {
          text: title,
          left: 'center',
          textStyle: { fontSize: 16, fontWeight: 600 },
        }
      : undefined,
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        if (params.seriesType === 'boxplot') {
          const d = params.data;
          return `
            <strong>${params.name}</strong><br/>
            最低: ${d[1]}<br/>
            Q1: ${d[2]}<br/>
            中位数: ${d[3]}<br/>
            Q3: ${d[4]}<br/>
            最高: ${d[5]}
          `;
        }
        return `异常值: ${params.value[1]}`;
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
      axisLabel: {
        rotate: 30,
        interval: 0,
        fontSize: 12,
      },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      name: '分数',
      nameTextStyle: { fontSize: 12 },
    },
    series: [
      {
        name: '成绩分布',
        type: 'boxplot',
        data: boxData,
        itemStyle: {
          color: 'rgba(84, 112, 198, 0.7)',
          borderColor: '#5470c6',
          borderWidth: 1.5,
        },
        emphasis: {
          itemStyle: {
            color: 'rgba(84, 112, 198, 0.9)',
          },
        },
      },
      {
        name: '异常值',
        type: 'scatter',
        data: outlierData,
        itemStyle: {
          color: '#ee6666',
        },
        symbolSize: 8,
      },
    ],
  };

  return (
    <div style={{ position: 'relative' }}>
      {hasWarnings && (
        <div
          style={{
            fontSize: 12,
            color: '#faad14',
            background: '#fffbe6',
            border: '1px solid #ffe58f',
            padding: '6px 12px',
            borderRadius: 4,
            marginBottom: 8,
          }}
        >
          ⚠️ 部分组样本量过小，对比结果仅供参考
        </div>
      )}
      <ReactECharts option={option} style={{ height }} notMerge={true} lazyUpdate={true} />
    </div>
  );
};

export default BoxPlotChart;
