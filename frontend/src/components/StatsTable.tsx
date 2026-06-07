import React from 'react';
import { Table, Tag } from 'antd';
import { GroupComparisonItem } from '../types';

interface StatsTableProps {
  data: GroupComparisonItem[];
  title?: string;
}

const StatsTable: React.FC<StatsTableProps> = ({ data, title }) => {
  const columns = [
    {
      title: '分组',
      dataIndex: 'groupName',
      key: 'groupName',
      width: 120,
      render: (text: string, record: GroupComparisonItem) => (
        <span>
          {text}
          {record.lowSampleWarning && (
            <Tag color="warning" style={{ marginLeft: 8 }}>
              样本量小
            </Tag>
          )}
        </span>
      ),
    },
    { title: '人数', dataIndex: ['stats', 'count'], key: 'count', width: 70 },
    {
      title: '平均分',
      dataIndex: ['stats', 'mean'],
      key: 'mean',
      width: 80,
      render: (v: number) => v.toFixed(1),
      sorter: (a: GroupComparisonItem, b: GroupComparisonItem) =>
        a.stats.mean - b.stats.mean,
    },
    {
      title: '中位数',
      dataIndex: ['stats', 'median'],
      key: 'median',
      width: 80,
      render: (v: number) => v.toFixed(1),
    },
    {
      title: '标准差',
      dataIndex: ['stats', 'stdDev'],
      key: 'stdDev',
      width: 80,
      render: (v: number) => v.toFixed(1),
    },
    {
      title: '最低分',
      dataIndex: ['stats', 'min'],
      key: 'min',
      width: 80,
      render: (v: number) => v.toFixed(1),
    },
    {
      title: '最高分',
      dataIndex: ['stats', 'max'],
      key: 'max',
      width: 80,
      render: (v: number) => v.toFixed(1),
    },
    {
      title: '及格率',
      dataIndex: ['stats', 'passRate'],
      key: 'passRate',
      width: 80,
      render: (v: number) => `${(v * 100).toFixed(1)}%`,
      sorter: (a: GroupComparisonItem, b: GroupComparisonItem) =>
        a.stats.passRate - b.stats.passRate,
    },
    {
      title: '优秀率',
      dataIndex: ['stats', 'excellentRate'],
      key: 'excellentRate',
      width: 80,
      render: (v: number) => `${(v * 100).toFixed(1)}%`,
      sorter: (a: GroupComparisonItem, b: GroupComparisonItem) =>
        a.stats.excellentRate - b.stats.excellentRate,
    },
    {
      title: '缺考率',
      dataIndex: ['stats', 'absentRate'],
      key: 'absentRate',
      width: 80,
      render: (v: number, record: GroupComparisonItem) =>
        `${record.stats.absentCount}人 (${(v * 100).toFixed(1)}%)`,
    },
  ];

  return (
    <div>
      {title && (
        <div
          style={{
            fontSize: 16,
            fontWeight: 600,
            marginBottom: 12,
            color: '#1f2937',
          }}
        >
          {title}
        </div>
      )}
      <Table
        dataSource={data}
        columns={columns}
        rowKey="groupName"
        size="small"
        pagination={false}
        scroll={{ x: 900 }}
      />
    </div>
  );
};

export default StatsTable;
