import { DataSourceConfig, Subject, Exam } from '../types';

export const LOW_SAMPLE_THRESHOLD = 5;

export const defaultSubjects: Subject[] = [
  { id: 'chinese', name: '语文', fullScore: 150, passScore: 90, excellentScore: 120 },
  { id: 'math', name: '数学', fullScore: 150, passScore: 90, excellentScore: 120 },
  { id: 'english', name: '英语', fullScore: 150, passScore: 90, excellentScore: 120 },
  { id: 'physics', name: '物理', fullScore: 100, passScore: 60, excellentScore: 85 },
  { id: 'chemistry', name: '化学', fullScore: 100, passScore: 60, excellentScore: 85 },
  { id: 'biology', name: '生物', fullScore: 100, passScore: 60, excellentScore: 85 },
];

export const defaultExams: Exam[] = [
  { id: 'monthly-1', name: '第一次月考', type: 'monthly', date: '2024-09-15', semester: '2024-2025-1', order: 1 },
  { id: 'monthly-2', name: '第二次月考', type: 'monthly', date: '2024-10-20', semester: '2024-2025-1', order: 2 },
  { id: 'midterm', name: '期中考试', type: 'midterm', date: '2024-11-15', semester: '2024-2025-1', order: 3 },
  { id: 'monthly-3', name: '第三次月考', type: 'monthly', date: '2024-12-20', semester: '2024-2025-1', order: 4 },
  { id: 'monthly-4', name: '第四次月考', type: 'monthly', date: '2025-01-10', semester: '2024-2025-1', order: 5 },
  { id: 'final', name: '期末考试', type: 'final', date: '2025-01-25', semester: '2024-2025-1', order: 6 },
];

export const defaultTeachers = [
  { id: 't1', name: '张老师', subject: 'chinese', classes: ['class-1', 'class-2', 'class-3'] },
  { id: 't2', name: '王老师', subject: 'chinese', classes: ['class-4', 'class-5', 'class-6'] },
  { id: 't3', name: '李老师', subject: 'math', classes: ['class-1', 'class-2'] },
  { id: 't4', name: '赵老师', subject: 'math', classes: ['class-3', 'class-4', 'class-5'] },
  { id: 't5', name: '钱老师', subject: 'math', classes: ['class-6'] },
  { id: 't6', name: '孙老师', subject: 'english', classes: ['class-1', 'class-2', 'class-3', 'class-4'] },
  { id: 't7', name: '周老师', subject: 'english', classes: ['class-5', 'class-6'] },
  { id: 't8', name: '吴老师', subject: 'physics', classes: ['class-1', 'class-2', 'class-3', 'class-4', 'class-5', 'class-6'] },
  { id: 't9', name: '郑老师', subject: 'chemistry', classes: ['class-1', 'class-2', 'class-3', 'class-4', 'class-5', 'class-6'] },
  { id: 't10', name: '冯老师', subject: 'biology', classes: ['class-1', 'class-2', 'class-3', 'class-4', 'class-5', 'class-6'] },
];

export const defaultClassNameNormalizationRules = [
  { pattern: /^高[一二三四](\(|\（)(\d+)(\)|\）)班$/, replacement: '$2班' },
  { pattern: /^(\d+)\s*班$/, replacement: '$1班' },
  { pattern: /^class[_\-\s]*(\d+)$/i, replacement: '$1班' },
  { pattern: /^(\d+)$/, replacement: '$1班' },
];

export const defaultDataSourceConfig: DataSourceConfig = {
  studentInfoFile: 'data/students.xlsx',
  scoreFiles: ['data/scores.xlsx'],
  teacherFile: 'data/teachers.xlsx',
  classNameNormalizationRules: defaultClassNameNormalizationRules,
};
