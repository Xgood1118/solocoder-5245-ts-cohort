import React, { useState, useEffect } from 'react';
import { Row, Col, Select, Radio } from 'antd';
import BoxPlotChart from '../components/BoxPlotChart';
import BarChart from '../components/BarChart';
import StatsTable from '../components/StatsTable';
import {
  getTeachers,
  getSubjects,
  getExams,
  getTeacherComparison,
} from '../api';
import { Teacher, Subject, Exam, GroupComparisonItem } from '../types';

const TeacherComparisonPage: React.FC = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [comparisonData, setComparisonData] = useState<GroupComparisonItem[]>([]);
  const [metric, setMetric] = useState<'mean' | 'passRate' | 'excellentRate' | 'stdDev'>('mean');

  useEffect(() => {
    Promise.all([getTeachers(), getSubjects(), getExams()]).then(
      ([tchs, subs, exs]) => {
        setTeachers(tchs);
        setSubjects(subs);
        setExams(exs);
        if (tchs.length > 0) setSelectedTeacher(tchs[0].name);
        if (subs.length > 0) setSelectedSubject(subs[0].id);
        if (exs.length > 0) setSelectedExam(exs[0].id);
      }
    );
  }, []);

  useEffect(() => {
    if (!selectedTeacher || !selectedSubject || !selectedExam) return;

    getTeacherComparison({
      teacherName: selectedTeacher,
      subjectId: selectedSubject,
      examId: selectedExam,
    }).then(setComparisonData);
  }, [selectedTeacher, selectedSubject, selectedExam]);

  const subjectName = subjects.find((s) => s.id === selectedSubject)?.name || '';
  const examName = exams.find((e) => e.id === selectedExam)?.name || '';

  const teacherSubjects =
    teachers.find((t) => t.name === selectedTeacher)?.subjects || [];

  return (
    <div className="page-container">
      <div className="filter-bar">
        <Row gutter={16} align="middle">
          <Col>
            <span style={{ marginRight: 8 }}>教师：</span>
            <Select
              value={selectedTeacher}
              onChange={setSelectedTeacher}
              style={{ width: 160 }}
              showSearch
              options={teachers.map((t) => ({
                label: `${t.name} (${t.subjects
                  .map((s) => subjects.find((sub) => sub.id === s)?.name || s)
                  .join('、')})`,
                value: t.name,
              }))}
              filterOption={(input, option) =>
                (option?.label as string)
                  ?.toLowerCase()
                  .includes(input.toLowerCase())
              }
            />
          </Col>
          <Col>
            <span style={{ marginRight: 8 }}>学科：</span>
            <Select
              value={selectedSubject}
              onChange={setSelectedSubject}
              style={{ width: 140 }}
              options={subjects
                .filter((s) => teacherSubjects.includes(s.id))
                .map((s) => ({ label: s.name, value: s.id }))}
            />
          </Col>
          <Col>
            <span style={{ marginRight: 8 }}>考试：</span>
            <Select
              value={selectedExam}
              onChange={setSelectedExam}
              style={{ width: 180 }}
              options={exams.map((e) => ({ label: e.name, value: e.id }))}
            />
          </Col>
        </Row>
      </div>

      <div className="chart-card">
        <BoxPlotChart
          title={`${examName} - ${selectedTeacher}老师 所带班级${subjectName}成绩对比`}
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
        <BarChart data={comparisonData} metric={metric} height={320} />
      </div>

      <div className="chart-card">
        <StatsTable title="详细统计数据" data={comparisonData} />
      </div>
    </div>
  );
};

export default TeacherComparisonPage;
