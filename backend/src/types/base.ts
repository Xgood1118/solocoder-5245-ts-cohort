export type StudentId = string;
export type ClassId = string;
export type ExamId = string;
export type SubjectId = string;
export type TeacherId = string;
export type DimensionValue = string;

export interface Student {
  id: StudentId;
  name: string;
  classId: ClassId;
  dimensions: Record<string, DimensionValue>;
}

export type ExamType = 'monthly' | 'midterm' | 'final' | 'makeup';

export interface Exam {
  id: ExamId;
  name: string;
  type: ExamType;
  date: string;
  semester: string;
  order: number;
}

export interface Subject {
  id: SubjectId;
  name: string;
  fullScore: number;
  passScore: number;
  excellentScore: number;
}

export interface Teacher {
  id: TeacherId;
  name: string;
  subjects: SubjectId[];
  classAssignments: Array<{
    classId: ClassId;
    subjectId: SubjectId;
  }>;
}

export interface ClassInfo {
  id: ClassId;
  name: string;
  grade: string;
}

export type ScoreValue = number | null;

export interface ScoreRecord {
  studentId: StudentId;
  examId: ExamId;
  subjectId: SubjectId;
  score: ScoreValue;
  isMakeup: boolean;
}

export interface ClassTransferRecord {
  studentId: StudentId;
  fromClassId: ClassId;
  toClassId: ClassId;
  effectiveExamId: ExamId;
}
