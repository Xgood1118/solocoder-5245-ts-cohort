import React, { useState, useEffect } from 'react';
import { Row, Col, Select, Space, Tag } from 'antd';
import BoxPlotChart from '../components/BoxPlotChart';
import BarChart from '../components/BarChart';
import StatsTable from '../components/StatsTable';
import {
  getSubjects,
  getExams,
  getDimensions,
  getDimensionComparison,
} from '../api';
import { Subject, Exam, Dimension, GroupComparisonItem } from '../types';

const DimensionAnalysisPage: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [selectedDimensions, setSelectedDimensions] = useState<string[]>([]);
  const [dimensionData, setDimensionData] = useState<GroupComparisonItem[]>([]);
  const [baseFilter, setBaseFilter] = useState<Record<string, string>>({});
  const [metric, setMetric] = useState<'mean' | 'passRate' | 'excellentRate' | 'stdDev'>('mean');

  useEffect(() => {
    Promise.all([getSubjects(), getExams(), getDimensions()]).then(
      ([subs, exs, dims]) => {
        setSubjects(subs);
        setExams(exs);
        setDimensions(dims);
        if (subs.length > 0) setSelectedSubject(subs[0].id);
        if (exs.length > 0) setSelectedExam(exs[0].id);
        if (dims.length > 0) setSelectedDimensions([dims[0].key]);
      }
    );
  }, []);

  useEffect(() => {
    if (!selectedSubject || !selectedExam || selectedDimensions.length === 0) return;

    const primaryDim = selectedDimensions[0];
    const filter: Record<string, string> = {};
    for (let i = 1; i < selectedDimensions.length; i++) {
      const dimKey = selectedDimensions[i];
      const val = baseFilter[dimKey];
      if (val) {
        filter[dimKey] = val;
      }
    }

    getDimensionComparison({
      dimensionKey: primaryDim,
      examId: selectedExam,
      subjectId: selectedSubject,
      baseFilter: Object.keys(filter).length > 0 ? filter : undefined,
    }).then(setDimensionData);
  }, [selectedSubject, selectedExam, selectedDimensions, baseFilter]);

  const subjectName = subjects.find((s) => s.id === selectedSubject)?.name || '';
  const examName = exams.find((e) => e.id === selectedExam)?.name || '';
  const primaryDimLabel =
    dimensions.find((d) => d.key === selectedDimensions[0])?.label || '';

  const handleDimensionChange = (keys: string[]) => {
    setSelectedDimensions(keys);
    const newFilter: Record<string, string> = {};
    for (let i = 1; i < keys.length; i++) {
      const dim = dimensions.find((d) => d.key === keys[i]);
      if (dim && dim.values.length > 0) {
        newFilter[keys[i]] = baseFilter[keys[i]] || dim.values[0];
      }
    }
    setBaseFilter(newFilter);
  };

  return (
    <div className="page-container">
      <div className="filter-bar">
        <Row gutter={16} align="middle">
          <Col>
            <span style={{ marginRight: 8 }}>考试：</span>
            <Select
              value={selectedExam}
              onChange={setSelectedExam}
              style={{ width: 180 }}
              options={exams.map((e) => ({ label: e.name, value: e.id }))}
            />
          </Col>
          <Col>
            <span style={{ marginRight: 8 }}>学科：</span>
            <Select
              value={selectedSubject}
              onChange={setSelectedSubject}
              style={{ width: 140 }}
              options={subjects.map((s) => ({ label: s.name, value: s.id }))}
            />
          </Col>
          <Col flex={1}>
            <span style={{ marginRight: 8 }}>切分维度：</span>
            <Select
              mode="multiple"
              value={selectedDimensions}
              onChange={handleDimensionChange}
              style={{ minWidth: 300 }}
              placeholder="选择维度（可多选，第一个为主维度）"
              options={dimensions.map((d) => ({
                label: `${d.label}`,
                value: d.key,
              }))}
              maxTagCount={3}
            />
          </Col>
        </Row>

        {selectedDimensions.length > 1 && (
          <Row gutter={16} style={{ marginTop: 12 }}>
            <Col span={24}>
              <Space size={16} wrap>
                <span style={{ color: '#666' }}>筛选条件（辅助维度）：</span>
                {selectedDimensions.slice(1).map((dimKey) => {
                  const dim = dimensions.find((d) => d.key === dimKey);
                  return (
                    <Space key={dimKey} size={4}>
                      <Tag color="blue">{dim?.label}</Tag>
                      <Select
                        value={baseFilter[dimKey]}
                        onChange={(val) =>
                          setBaseFilter((prev) => ({ ...prev, [dimKey]: val }))
                        }
                        style={{ width: 140 }}
                        options={dim?.values.map((v) => ({
                          label: v,
                          value: v,
                        }))}
                      />
                    </Space>
                  );
                })}
              </Space>
            </Col>
          </Row>
        )}
      </div>

      <div className="chart-card">
        <BoxPlotChart
          title={`${examName} - ${subjectName} 按${primaryDimLabel}分布`}
          data={dimensionData}
          height={420}
        />
      </div>

      <div className="chart-card">
        <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: 16, fontWeight: 600, marginRight: 16 }}>
            指标对比
          </span>
          <Select
            value={metric}
            onChange={setMetric}
            style={{ width: 140 }}
            options={[
              { label: '平均分', value: 'mean' },
              { label: '及格率', value: 'passRate' },
              { label: '优秀率', value: 'excellentRate' },
              { label: '标准差', value: 'stdDev' },
            ]}
          />
        </div>
        <BarChart data={dimensionData} metric={metric} height={320} />
      </div>

      <div className="chart-card">
        <StatsTable title="详细统计数据" data={dimensionData} />
      </div>
    </div>
  );
};

export default DimensionAnalysisPage;
