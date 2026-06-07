import {
  Student,
  ScoreRecord,
  Exam,
  Subject,
  Teacher,
  ClassInfo,
  ClassId,
  StudentId,
  ClassTransferRecord,
  DimensionConfig,
} from '../types';
import { defaultDimensionRegistry } from '../config';
import { normalizeClassName, formatClassDisplayName } from '../utils/classNameNormalizer';
import { defaultClassNameNormalizationRules, defaultSubjects, defaultExams, LOW_SAMPLE_THRESHOLD } from '../config/defaults';

export interface ClassSubjectTeachers {
  [classId: string]: {
    [subjectId: string]: string[];
  };
}

export class DataStore {
  private students: Map<StudentId, Student> = new Map();
  private scores: ScoreRecord[] = [];
  private exams: Exam[] = [];
  private subjects: Subject[] = [];
  private teachers: Teacher[] = [];
  private classInfos: Map<ClassId, ClassInfo> = new Map();
  private classTransfers: ClassTransferRecord[] = [];
  private classSubjectTeachers: ClassSubjectTeachers = {};

  getStudents(): Student[] {
    return Array.from(this.students.values());
  }

  getStudentById(id: StudentId): Student | undefined {
    return this.students.get(id);
  }

  getScores(): ScoreRecord[] {
    return [...this.scores];
  }

  getExams(): Exam[] {
    return [...this.exams];
  }

  getExamById(id: string): Exam | undefined {
    return this.exams.find((e) => e.id === id);
  }

  getSubjects(): Subject[] {
    return [...this.subjects];
  }

  getSubjectById(id: string): Subject | undefined {
    return this.subjects.find((s) => s.id === id);
  }

  getTeachers(): Teacher[] {
    return [...this.teachers];
  }

  getClasses(): ClassInfo[] {
    return Array.from(this.classInfos.values());
  }

  getClassById(id: ClassId): ClassInfo | undefined {
    return this.classInfos.get(id);
  }

  getClassSubjectTeachers(): ClassSubjectTeachers {
    return JSON.parse(JSON.stringify(this.classSubjectTeachers));
  }

  getTeachersForClassSubject(classId: ClassId, subjectId: string): string[] {
    return this.classSubjectTeachers[classId]?.[subjectId] || [];
  }

  setStudents(students: Student[]): void {
    this.students.clear();
    for (const s of students) {
      this.students.set(s.id, s);
      if (!this.classInfos.has(s.classId)) {
        this.classInfos.set(s.classId, {
          id: s.classId,
          name: formatClassDisplayName(s.classId),
          grade: '高一',
        });
      }
    }
  }

  setScores(scores: ScoreRecord[]): void {
    this.scores = [...scores];
  }

  setExams(exams: Exam[]): void {
    this.exams = [...exams].sort((a, b) => a.order - b.order);
  }

  setSubjects(subjects: Subject[]): void {
    this.subjects = [...subjects];
  }

  setTeachers(teachers: Teacher[]): void {
    this.teachers = [...teachers];
    this.rebuildClassSubjectTeacherMap();
  }

  setClassTransfers(transfers: ClassTransferRecord[]): void {
    this.classTransfers = [...transfers];
  }

  setClasses(classes: ClassInfo[]): void {
    this.classInfos.clear();
    for (const c of classes) {
      this.classInfos.set(c.id, c);
    }
  }

  private rebuildClassSubjectTeacherMap(): void {
    this.classSubjectTeachers = {};
    for (const teacher of this.teachers) {
      for (const assignment of teacher.classAssignments) {
        if (!this.classSubjectTeachers[assignment.classId]) {
          this.classSubjectTeachers[assignment.classId] = {};
        }
        if (!this.classSubjectTeachers[assignment.classId][assignment.subjectId]) {
          this.classSubjectTeachers[assignment.classId][assignment.subjectId] = [];
        }
        this.classSubjectTeachers[assignment.classId][assignment.subjectId].push(
          teacher.name
        );
      }
    }
  }

  getStudentClassAtExam(studentId: StudentId, examId: string): ClassId | null {
    const student = this.students.get(studentId);
    if (!student) return null;

    const exam = this.exams.find((e) => e.id === examId);
    if (!exam) return student.classId;

    let currentClass = student.classId;

    const sortedTransfers = [...this.classTransfers].sort((a, b) => {
      const examA = this.exams.find((e) => e.id === a.effectiveExamId);
      const examB = this.exams.find((e) => e.id === b.effectiveExamId);
      return (examA?.order ?? 0) - (examB?.order ?? 0);
    });

    for (const transfer of sortedTransfers) {
      if (transfer.studentId !== studentId) continue;
      const transferExam = this.exams.find((e) => e.id === transfer.effectiveExamId);
      if (!transferExam) continue;
      if (transferExam.order <= exam.order) {
        currentClass = transfer.toClassId;
      } else {
        break;
      }
    }

    return currentClass;
  }

  getScoresByFilter(filter: {
    examIds?: string[];
    subjectIds?: string[];
    studentIds?: StudentId[];
    classIds?: ClassId[];
    excludeMakeup?: boolean;
  }): ScoreRecord[] {
    let result = [...this.scores];

    if (filter.examIds && filter.examIds.length > 0) {
      const examSet = new Set(filter.examIds);
      result = result.filter((s) => examSet.has(s.examId));
    }

    if (filter.subjectIds && filter.subjectIds.length > 0) {
      const subjectSet = new Set(filter.subjectIds);
      result = result.filter((s) => subjectSet.has(s.subjectId));
    }

    if (filter.studentIds && filter.studentIds.length > 0) {
      const studentSet = new Set(filter.studentIds);
      result = result.filter((s) => studentSet.has(s.studentId));
    }

    if (filter.excludeMakeup) {
      result = result.filter((s) => !s.isMakeup);
    }

    if (filter.classIds && filter.classIds.length > 0) {
      const classSet = new Set(filter.classIds);
      const firstExamId = filter.examIds?.[0];
      result = result.filter((s) => {
        const classId = firstExamId
          ? this.getStudentClassAtExam(s.studentId, firstExamId)
          : this.students.get(s.studentId)?.classId;
        return classId ? classSet.has(classId) : false;
      });
    }

    return result;
  }

  getDimensionConfigs(): DimensionConfig[] {
    return defaultDimensionRegistry.getAll();
  }

  getDimensionValues(dimensionKey: string): string[] {
    const config = defaultDimensionRegistry.get(dimensionKey);
    if (!config) return [];

    if (config.values && config.values.length > 0) {
      return [...config.values];
    }

    const values = new Set<string>();
    for (const student of this.students.values()) {
      const val = student.dimensions[dimensionKey];
      if (val !== undefined && val !== null && val !== '') {
        values.add(val);
      }
    }
    return Array.from(values).sort();
  }

  getStudentsByDimension(dimensionKey: string, dimensionValue: string): Student[] {
    return this.getStudents().filter(
      (s) => s.dimensions[dimensionKey] === dimensionValue
    );
  }

  get lowSampleThreshold(): number {
    return LOW_SAMPLE_THRESHOLD;
  }
}

export const dataStore = new DataStore();

dataStore.setSubjects(defaultSubjects);
dataStore.setExams(defaultExams);
