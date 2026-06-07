import React, { useState, useEffect } from 'react';
import { Row, Col, Select, Divider, List, Tag } from 'antd';
import ReactECharts from 'echarts-for-react';
import LineChart from '../components/LineChart';
import StatsTable from '../components/StatsTable';
import {
  getClasses,
  getSubjects,
  getExams,
  getClassTrend,
  getStudentsList,
  getStudentsProgress,
  getTopBottomStudents,
} from '../api';
import {
  ClassInfo,
  Subject,
  Exam,
  ClassTrendPoint,
  StudentProgress,
  TopBottomStudent,
} from '../types';

const ClassTrendPage: React.FC = () => {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [classTrend, setClassTrend] = useState<ClassTrendPoint[]>([]);
  const [topBottom, setTopBottom] = useState<{
    top: TopBottomStudent[];
    bottom: TopBottomStudent[];
  }>({ top: [], bottom: [] });
  const [students, setStudents] = useState<Array<{ id: string; name: string }>>(
    []
  );
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [studentProgress, setStudentProgress] = useState<StudentProgress[]>([]);

  useEffect(() => {
    Promise.all([getClasses(), getSubjects(), getExams()]).then(
      ([cls, subs, exs]) => {
        setClasses(cls);
        setSubjects(subs);
        setExams(exs);
        if (cls.length > 0) setSelectedClass(cls[0].id);
        if (subs.length > 0) setSelectedSubject(subs[0].id);
      }
    );
  }, []);

  useEffect(() => {
    if (!selectedClass || !selectedSubject) return;

    getClassTrend({ classId: selectedClass, subjectId: selectedSubject }).then(
      setClassTrend
    );

    if (exams.length > 0) {
      getTopBottomStudents({
        classId: selectedClass,
        examId: exams[0].id,
        subjectId: selectedSubject,
        topN: 5,
        bottomN: 5,
      }).then(setTopBottom);
    }

    getStudentsList({ classId: selectedClass, subjectId: selectedSubject }).then(
      (list) => {
        setStudents(list.map((s) => ({ id: s.id, name: s.name })));
      }
    );
  }, [selectedClass, selectedSubject, exams]);

  useEffect(() => {
    if (selectedStudents.length === 0 || !selectedSubject) {
      setStudentProgress([]);
      return;
    }

    getStudentsProgress({
      studentIds: selectedStudents,
      subjectId: selectedSubject,
      includeClassRank: true,
    }).then(setStudentProgress);
  }, [selectedStudents, selectedSubject]);

  const trendChartOption = {
    title: {
      text: '班级成绩趋势',
      left: 'center',
      textStyle: { fontSize: 16, fontWeight: 600 },
    },
    tooltip: { trigger: 'axis' },
    legend: { data: ['平均分', '中位数'], top: 30 },
    grid: { left: 60, right: 30, top: 80, bottom: 40 },
    xAxis: {
      type: 'category',
      data: classTrend.map((t) => t.examName),
    },
    yAxis: { type: 'value', name: '分数' },
    series: [
      {
        name: '平均分',
        type: 'line',
        data: classTrend.map((t) => +t.stats.mean.toFixed(1)),
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
      },
      {
        name: '中位数',
        type: 'line',
        data: classTrend.map((t) => +t.stats.median.toFixed(1)),
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
      },
    ],
  };

  const handleTopBottomClick = (students: TopBottomStudent[]) => {
    setSelectedStudents(students.map((s) => s.studentId));
  };

  const className = classes.find((c) => c.id === selectedClass)?.name || '';
  const subjectName = subjects.find((s) => s.id === selectedSubject)?.name || '';

  return (
    <div className="page-container">
      <div className="filter-bar">
        <Row gutter={16} align="middle">
          <Col>
            <span style={{ marginRight: 8 }}>班级：</span>
            <Select
              value={selectedClass}
              onChange={setSelectedClass}
              style={{ width: 140 }}
              options={classes.map((c) => ({ label: c.name, value: c.id }))}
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
        </Row>
      </div>

      <Row gutter={16}>
        <Col span={16}>
          <div className="chart-card">
            <ReactECharts
              option={trendChartOption}
              style={{ height: 380 }}
              notMerge={true}
              lazyUpdate={true}
            />
          </div>
        </Col>
        <Col span={8}>
          <div className="chart-card" style={{ height: 380, overflow: 'auto' }}>
            <div className="chart-title">各次考试统计</div>
            <List
              size="small"
              dataSource={classTrend}
              renderItem={(item) => (
                <List.Item>
                  <List.Item.Meta
                    title={item.examName}
                    description={
                      <span>
                        平均分: <strong>{item.stats.mean.toFixed(1)}</strong>
                        ，及格率: {(item.stats.passRate * 100).toFixed(1)}%
                        ，缺考: {item.stats.absentCount}人
                      </span>
                    }
                  />
                </List.Item>
              )}
            />
          </div>
        </Col>
      </Row>

      <Divider orientation="left">尖子生与后进生对比</Divider>

      <Row gutter={16}>
        <Col span={12}>
          <div className="chart-card">
            <div className="chart-title">
              班级前 5 名
              <Tag color="green" style={{ marginLeft: 8 }}>
                点击查看轨迹
              </Tag>
            </div>
            <List
              size="small"
              dataSource={topBottom.top}
              renderItem={(item) => (
                <List.Item
                  style={{ cursor: 'pointer' }}
                  onClick={() =>
                    handleTopBottomClick(
                      topBottom.top.slice(0, 5)
                    )
                  }
                >
                  <List.Item.Meta
                    avatar={
                      <Tag color="gold" style={{ fontSize: 14 }}>
                        {item.rank}
                      </Tag>
                    }
                    title={`${item.studentName} (${item.studentId})`}
                    description={`分数: ${item.score}`}
                  />
                </List.Item>
              )}
            />
          </div>
        </Col>
        <Col span={12}>
          <div className="chart-card">
            <div className="chart-title">
              班级后 5 名
              <Tag color="orange" style={{ marginLeft: 8 }}>
                点击查看轨迹
              </Tag>
            </div>
            <List
              size="small"
              dataSource={topBottom.bottom}
              renderItem={(item) => (
                <List.Item
                  style={{ cursor: 'pointer' }}
                  onClick={() =>
                    handleTopBottomClick(
                      topBottom.bottom.slice(0, 5)
                    )
                  }
                >
                  <List.Item.Meta
                    avatar={
                      <Tag color="default" style={{ fontSize: 14 }}>
                        {item.rank}
                      </Tag>
                    }
                    title={`${item.studentName} (${item.studentId})`}
                    description={`分数: ${item.score}`}
                  />
                </List.Item>
              )}
            />
          </div>
        </Col>
      </Row>

      <Divider orientation="left">学生个体轨迹</Divider>

      <div className="filter-bar">
        <Row gutter={16} align="middle">
          <Col flex={1}>
            <span style={{ marginRight: 8 }}>选择学生：</span>
            <Select
              mode="multiple"
              value={selectedStudents}
              onChange={setSelectedStudents}
              style={{ width: '100%' }}
              placeholder="输入姓名或学号搜索"
              showSearch
              filterOption={(input, option) => {
                const label = option?.label as string;
                const value = option?.value as string;
                return (
                  label?.toLowerCase().includes(input.toLowerCase()) ||
                  value?.includes(input)
                );
              }}
              options={students.map((s) => ({
                label: `${s.name} (${s.id})`,
                value: s.id,
              }))}
            />
          </Col>
        </Row>
      </div>

      <div className="chart-card">
        <LineChart
          title={`${className} - ${subjectName} 学生成绩轨迹`}
          data={studentProgress}
          height={420}
        />
      </div>
    </div>
  );
};

export default ClassTrendPage;
