import React, { useState, useEffect } from 'react';
import { Row, Col, Select, Button, Space, Radio } from 'antd';
import BoxPlotChart from '../components/BoxPlotChart';
import BarChart from '../components/BarChart';
import StatsTable from '../components/StatsTable';
import {
  getClasses,
  getSubjects,
  getExams,
  getClassComparison,
  openClassComparisonReport,
} from '../api';
import { ClassInfo, Subject, Exam, GroupComparisonItem } from '../types';

const ClassComparisonPage: React.FC = () => {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [comparisonData, setComparisonData] = useState<GroupComparisonItem[]>([]);
  const [metric, setMetric] = useState<'mean' | 'passRate' | 'excellentRate' | 'stdDev'>('mean');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([getClasses(), getSubjects(), getExams()]).then(
      ([cls, subs, exs]) => {
        setClasses(cls);
        setSubjects(subs);
        setExams(exs);
        if (cls.length > 0) {
          setSelectedClasses(cls.map((c) => c.id));
        }
        if (subs.length > 0) setSelectedSubject(subs[0].id);
        if (exs.length > 0) setSelectedExam(exs[0].id);
      }
    );
  }, []);

  useEffect(() => {
    if (!selectedSubject || !selectedExam) return;

    setLoading(true);
    getClassComparison({
      examId: selectedExam,
      subjectId: selectedSubject,
      classIds: selectedClasses,
    })
      .then((res) => {
        setComparisonData(res.items);
      })
      .finally(() => setLoading(false));
  }, [selectedSubject, selectedExam, selectedClasses]);

  const subjectName = subjects.find((s) => s.id === selectedSubject)?.name || '';
  const examName = exams.find((e) => e.id === selectedExam)?.name || '';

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
            <span style={{ marginRight: 8 }}>班级：</span>
            <Select
              mode="multiple"
              value={selectedClasses}
              onChange={setSelectedClasses}
              style={{ minWidth: 300 }}
              placeholder="选择班级"
              options={classes.map((c) => ({ label: c.name, value: c.id }))}
            />
          </Col>
          <Col>
            <Button
              type="primary"
              onClick={() =>
                openClassComparisonReport({
                  examId: selectedExam,
                  subjectId: selectedSubject,
                })
              }
            >
              导出报告
            </Button>
          </Col>
        </Row>
      </div>

      <div className="chart-card">
        <BoxPlotChart
          title={`${examName} - ${subjectName} 各班成绩分布`}
          data={comparisonData}
          height={420}
        />
      </div>

      <div className="chart-card">
        <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: 16, fontWeight: 600, marginRight: 16 }}>
            指标对比
          </span>
          <Radio.Group
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
            size="small"
          >
            <Radio.Button value="mean">平均分</Radio.Button>
            <Radio.Button value="passRate">及格率</Radio.Button>
            <Radio.Button value="excellentRate">优秀率</Radio.Button>
            <Radio.Button value="stdDev">标准差</Radio.Button>
          </Radio.Group>
        </div>
        <BarChart
          data={comparisonData}
          metric={metric}
          height={320}
        />
      </div>

      <div className="chart-card">
        <StatsTable title="详细统计数据" data={comparisonData} />
      </div>
    </div>
  );
};

export default ClassComparisonPage;
