import React from 'react';
import ReactECharts from 'echarts-for-react';
import { StudentProgress } from '../types';

interface LineChartProps {
  title?: string;
  data: StudentProgress[];
  height?: number;
}

const LineChart: React.FC<LineChartProps> = ({ title, data, height = 400 }) => {
  if (data.length === 0) {
    return <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>暂无数据</div>;
  }

  const xAxisData = data[0].points.map((p) => p.examName);
  const legendData = data.map((d) => d.studentName);

  const series = data.map((student) => ({
    name: student.studentName,
    type: 'line',
    data: student.points.map((p) => p.score),
    smooth: true,
    symbol: 'circle',
    symbolSize: 8,
    connectNulls: false,
  }));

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
    },
    legend: {
      data: legendData,
      top: title ? 40 : 10,
      type: 'scroll',
    },
    grid: {
      left: 60,
      right: 30,
      top: title ? 90 : 60,
      bottom: 40,
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLabel: { fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      name: '分数',
      nameTextStyle: { fontSize: 12 },
    },
    series,
  };

  return <ReactECharts option={option} style={{ height }} notMerge={true} lazyUpdate={true} />;
};

export default LineChart;
