import {
  GroupComparisonItem,
  ScoreStatistics,
  StudentProgress,
  DimensionConfig,
} from '../types';
import { dataStore } from '../data';

export interface ReportSection {
  title: string;
  type: 'boxplot' | 'barchart' | 'linechart' | 'table' | 'text';
  data: any;
  warning?: string;
}

export interface ReportOptions {
  title: string;
  examId?: string;
  subjectId?: string;
  sections?: ReportSection[];
}

function formatPercent(value: number): string {
  return (value * 100).toFixed(1) + '%';
}

function formatNumber(value: number, decimals: number = 1): string {
  return value.toFixed(decimals);
}

function generateBoxPlotChart(
  title: string,
  items: GroupComparisonItem[]
): string {
  const chartId = `chart-${Math.random().toString(36).slice(2, 10)}`;

  const xAxisData = JSON.stringify(items.map((i) => i.groupName));
  const boxData = JSON.stringify(
    items.map((i) => [
      i.boxPlot.min,
      i.boxPlot.q1,
      i.boxPlot.median,
      i.boxPlot.q3,
      i.boxPlot.max,
    ])
  );
  const outlierData = JSON.stringify(
    items.flatMap((item, idx) =>
      item.boxPlot.outliers.map((o) => [idx, o])
    )
  );

  const warnings = items
    .filter((i) => i.lowSampleWarning)
    .map((i) => i.groupName);

  const warningHtml =
    warnings.length > 0
      ? `<div style="color:#faad14;background:#fffbe6;border:1px solid #ffe58f;padding:8px 12px;border-radius:4px;margin:8px 0;">
      ⚠️ 以下组样本量过小（<${dataStore.lowSampleThreshold}人），对比结果仅供参考：${warnings.join('、')}
    </div>`
      : '';

  return `
    ${warningHtml}
    <h3 style="text-align:center;margin:16px 0 8px;">${title}</h3>
    <div id="${chartId}" style="width:100%;height:400px;"></div>
    <script>
      (function() {
        var chart = echarts.init(document.getElementById('${chartId}'));
        var option = {
          tooltip: {
            trigger: 'item',
            formatter: function(param) {
              if (param.seriesType === 'boxplot') {
                return param.name + '<br/>' +
                  '最低: ' + param.data[1] + '<br/>' +
                  'Q1: ' + param.data[2] + '<br/>' +
                  '中位数: ' + param.data[3] + '<br/>' +
                  'Q3: ' + param.data[4] + '<br/>' +
                  '最高: ' + param.data[5];
              }
              return param.name + ': ' + param.value[1];
            }
          },
          grid: { left: 60, right: 30, top: 40, bottom: 60 },
          xAxis: {
            type: 'category',
            data: ${xAxisData},
            axisLabel: { rotate: 30, interval: 0 }
          },
          yAxis: {
            type: 'value',
            name: '分数'
          },
          series: [
            {
              name: '箱线图',
              type: 'boxplot',
              data: ${boxData},
              itemStyle: { color: '#5470c6', borderColor: '#5470c6' }
            },
            {
              name: '异常值',
              type: 'scatter',
              data: ${outlierData},
              itemStyle: { color: '#ee6666' }
            }
          ]
        };
        chart.setOption(option);
        window.addEventListener('resize', function() { chart.resize(); });
      })();
    </script>
  `;
}

function generateBarChart(
  title: string,
  items: GroupComparisonItem[],
  metric: keyof ScoreStatistics = 'mean'
): string {
  const chartId = `chart-${Math.random().toString(36).slice(2, 10)}`;

  const xAxisData = JSON.stringify(items.map((i) => i.groupName));
  const values = JSON.stringify(items.map((i) => i.stats[metric] as number));

  const warnings = items
    .filter((i) => i.lowSampleWarning)
    .map((i) => i.groupName);

  const warningHtml =
    warnings.length > 0
      ? `<div style="color:#faad14;background:#fffbe6;border:1px solid #ffe58f;padding:8px 12px;border-radius:4px;margin:8px 0;">
      ⚠️ 以下组样本量过小，结果仅供参考：${warnings.join('、')}
    </div>`
      : '';

  return `
    ${warningHtml}
    <h3 style="text-align:center;margin:16px 0 8px;">${title}</h3>
    <div id="${chartId}" style="width:100%;height:350px;"></div>
    <script>
      (function() {
        var chart = echarts.init(document.getElementById('${chartId}'));
        var option = {
          tooltip: { trigger: 'axis' },
          grid: { left: 60, right: 30, top: 40, bottom: 60 },
          xAxis: {
            type: 'category',
            data: ${xAxisData},
            axisLabel: { rotate: 30, interval: 0 }
          },
          yAxis: { type: 'value', name: '分数' },
          series: [{
            type: 'bar',
            data: ${values},
            itemStyle: { color: '#91cc75' },
            label: { show: true, position: 'top', formatter: '{c}' }
          }]
        };
        chart.setOption(option);
        window.addEventListener('resize', function() { chart.resize(); });
      })();
    </script>
  `;
}

function generateStatsTable(title: string, items: GroupComparisonItem[]): string {
  const rows = items
    .map((item) => {
      const s = item.stats;
      const warning = item.lowSampleWarning
        ? '<span style="color:#faad14;">⚠️样本量小</span>'
        : '';
      return `
      <tr>
        <td style="font-weight:500;">${item.groupName}${warning ? ' ' + warning : ''}</td>
        <td>${item.sampleSize}</td>
        <td>${formatNumber(s.mean)}</td>
        <td>${formatNumber(s.median)}</td>
        <td>${formatNumber(s.stdDev)}</td>
        <td>${formatNumber(s.min)} - ${formatNumber(s.max)}</td>
        <td>${formatPercent(s.passRate)}</td>
        <td>${formatPercent(s.excellentRate)}</td>
        <td>${s.absentCount} (${formatPercent(s.absentRate)})</td>
      </tr>`;
    })
    .join('');

  return `
    <h3 style="margin:20px 0 10px;">${title}</h3>
    <div style="overflow-x:auto;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f5f7fa;">
            <th style="padding:10px 8px;border:1px solid #e8e8e8;text-align:left;">分组</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">人数</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">平均分</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">中位数</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">标准差</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">范围</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">及格率</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">优秀率</th>
            <th style="padding:10px 8px;border:1px solid #e8e8e8;">缺考</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function generateLineChart(
  title: string,
  progresses: StudentProgress[]
): string {
  const chartId = `chart-${Math.random().toString(36).slice(2, 10)}`;

  const exams = progresses[0]?.points.map((p) => p.examName) || [];
  const xAxisData = JSON.stringify(exams);

  const seriesData = JSON.stringify(
    progresses.map((p) => ({
      name: p.studentName,
      type: 'line',
      data: p.points.map((pt) => pt.score),
      smooth: true,
    }))
  );

  return `
    <h3 style="text-align:center;margin:16px 0 8px;">${title}</h3>
    <div id="${chartId}" style="width:100%;height:400px;"></div>
    <script>
      (function() {
        var chart = echarts.init(document.getElementById('${chartId}'));
        var option = {
          tooltip: { trigger: 'axis' },
          legend: { data: ${JSON.stringify(progresses.map((p) => p.studentName))} },
          grid: { left: 60, right: 30, top: 50, bottom: 40 },
          xAxis: { type: 'category', data: ${xAxisData} },
          yAxis: { type: 'value', name: '分数' },
          series: ${JSON.stringify(
            progresses.map((p) => ({
              name: p.studentName,
              type: 'line',
              data: p.points.map((pt) => pt.score),
              smooth: true,
              symbol: 'circle',
              symbolSize: 8,
            }))
          )}
        };
        chart.setOption(option);
        window.addEventListener('resize', function() { chart.resize(); });
      })();
    </script>
  `;
}

export function generateReportHtml(options: ReportOptions): string {
  const { title, sections = [] } = options;

  const sectionsHtml = sections
    .map((section) => {
      switch (section.type) {
        case 'boxplot':
          return generateBoxPlotChart(section.title, section.data);
        case 'barchart':
          return generateBarChart(section.title, section.data);
        case 'linechart':
          return generateLineChart(section.title, section.data);
        case 'table':
          return generateStatsTable(section.title, section.data);
        case 'text':
          return `<div style="padding:12px;background:#f9f9f9;border-radius:4px;margin:10px 0;">${section.data}</div>`;
        default:
          return '';
      }
    })
    .join('');

  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
      margin: 0;
      padding: 20px;
      background: #f0f2f5;
      color: #333;
    }
    .report-container {
      max-width: 1200px;
      margin: 0 auto;
      background: #fff;
      padding: 30px;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    h1 {
      text-align: center;
      color: #1f2937;
      border-bottom: 2px solid #5470c6;
      padding-bottom: 12px;
      margin-top: 0;
    }
    h2 {
      color: #374151;
      border-left: 4px solid #5470c6;
      padding-left: 12px;
      margin-top: 30px;
    }
    .meta-info {
      text-align: center;
      color: #6b7280;
      margin-bottom: 20px;
      font-size: 14px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .report-container { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="report-container">
    <h1>${title}</h1>
    <div class="meta-info">生成时间：${new Date().toLocaleString('zh-CN')}</div>
    ${sectionsHtml}
  </div>
</body>
</html>`;
}

export function buildClassComparisonReport(
  examId: string,
  subjectId: string
): string {
  const exam = dataStore.getExamById(examId);
  const subject = dataStore.getSubjectById(subjectId);

  const { aggregateByClass } = require('../data/aggregate');
  const items: GroupComparisonItem[] = aggregateByClass({ examId, subjectId });

  const title = `${exam?.name || ''} - ${subject?.name || ''} 班级对比`;

  return generateReportHtml({
    title,
    sections: [
      { title: '各班成绩分布箱线图', type: 'boxplot', data: items },
      { title: '各班平均分对比', type: 'barchart', data: items },
      { title: '详细统计数据', type: 'table', data: items },
    ],
  });
}
