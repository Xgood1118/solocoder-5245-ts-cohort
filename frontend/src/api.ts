import {
  ClassInfo,
  Subject,
  Exam,
  Teacher,
  Dimension,
  GroupComparisonItem,
  StudentProgress,
  ClassTrendPoint,
  TopBottomStudent,
} from './types';

const API_BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();
  if (data.success === false) {
    throw new Error(data.message || '请求失败');
  }

  return data.data;
}

export function getClasses(): Promise<ClassInfo[]> {
  return request<ClassInfo[]>('/meta/classes');
}

export function getSubjects(): Promise<Subject[]> {
  return request<Subject[]>('/meta/subjects');
}

export function getExams(): Promise<Exam[]> {
  return request<Exam[]>('/meta/exams');
}

export function getTeachers(): Promise<Teacher[]> {
  return request<Teacher[]>('/meta/teachers');
}

export function getDimensions(): Promise<Dimension[]> {
  return request<Dimension[]>('/meta/dimensions');
}

export function getClassComparison(params: {
  examId: string;
  subjectId: string;
  classIds?: string[];
}): Promise<{
  items: GroupComparisonItem[];
  teacherInfo: Array<{ classId: string; teachers: string[] }>;
}> {
  const query = new URLSearchParams();
  query.set('examId', params.examId);
  query.set('subjectId', params.subjectId);
  if (params.classIds && params.classIds.length > 0) {
    query.set('classIds', params.classIds.join(','));
  }
  return request(`/comparison/class?${query.toString()}`);
}

export function getTeacherComparison(params: {
  teacherId?: string;
  teacherName?: string;
  subjectId: string;
  examId: string;
}): Promise<GroupComparisonItem[]> {
  const query = new URLSearchParams();
  if (params.teacherId) query.set('teacherId', params.teacherId);
  if (params.teacherName) query.set('teacherName', params.teacherName);
  query.set('subjectId', params.subjectId);
  query.set('examId', params.examId);
  return request(`/comparison/teacher?${query.toString()}`);
}

export function getDimensionComparison(params: {
  dimensionKey: string;
  examId: string;
  subjectId: string;
  baseFilter?: Record<string, string | string[]>;
}): Promise<GroupComparisonItem[]> {
  const query = new URLSearchParams();
  query.set('dimensionKey', params.dimensionKey);
  query.set('examId', params.examId);
  query.set('subjectId', params.subjectId);
  if (params.baseFilter) {
    query.set('baseFilter', JSON.stringify(params.baseFilter));
  }
  return request(`/comparison/dimension?${query.toString()}`);
}

export function getClassTrend(params: {
  classId: string;
  subjectId: string;
  examIds?: string[];
}): Promise<ClassTrendPoint[]> {
  const query = new URLSearchParams();
  query.set('classId', params.classId);
  query.set('subjectId', params.subjectId);
  if (params.examIds && params.examIds.length > 0) {
    query.set('examIds', params.examIds.join(','));
  }
  return request(`/trend/class?${query.toString()}`);
}

export function getStudentsProgress(params: {
  studentIds: string[];
  subjectId: string;
  examIds?: string[];
  includeClassRank?: boolean;
  includeGradeRank?: boolean;
}): Promise<StudentProgress[]> {
  const query = new URLSearchParams();
  query.set('studentIds', params.studentIds.join(','));
  query.set('subjectId', params.subjectId);
  if (params.examIds && params.examIds.length > 0) {
    query.set('examIds', params.examIds.join(','));
  }
  if (params.includeClassRank) query.set('includeClassRank', 'true');
  if (params.includeGradeRank) query.set('includeGradeRank', 'true');
  return request(`/trend/students?${query.toString()}`);
}

export function getTopBottomStudents(params: {
  classId: string;
  examId: string;
  subjectId: string;
  topN?: number;
  bottomN?: number;
}): Promise<{ top: TopBottomStudent[]; bottom: TopBottomStudent[] }> {
  const query = new URLSearchParams();
  query.set('classId', params.classId);
  query.set('examId', params.examId);
  query.set('subjectId', params.subjectId);
  if (params.topN) query.set('topN', String(params.topN));
  if (params.bottomN) query.set('bottomN', String(params.bottomN));
  return request(`/ranking/top-bottom?${query.toString()}`);
}

export function getStudentsList(params: {
  classId?: string;
  subjectId?: string;
}): Promise<Array<{ id: string; name: string; classId: string; dimensions: Record<string, string> }>> {
  const query = new URLSearchParams();
  if (params.classId) query.set('classId', params.classId);
  if (params.subjectId) query.set('subjectId', params.subjectId);
  return request(`/students/list?${query.toString()}`);
}

export function openClassComparisonReport(params: {
  examId: string;
  subjectId: string;
}): void {
  const query = new URLSearchParams();
  query.set('examId', params.examId);
  query.set('subjectId', params.subjectId);
  window.open(`${API_BASE}/report/class-comparison?${query.toString()}`, '_blank');
}
