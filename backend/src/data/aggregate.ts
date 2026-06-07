import {
  ScoreRecord,
  ScoreStatistics,
  BoxPlotData,
  GroupComparisonItem,
  StudentProgress,
  StudentProgressPoint,
  ClassId,
  StudentId,
  DimensionFilter,
  Exam,
} from '../types';
import { dataStore } from './DataStore';
import {
  calculateStatisticsFromRecords,
  calculateBoxPlot,
  rankScores,
} from './statistics';

export interface AggregateByClassOptions {
  examId: string;
  subjectId: string;
  classIds?: ClassId[];
  excludeMakeup?: boolean;
}

export function aggregateByClass(
  options: AggregateByClassOptions
): GroupComparisonItem[] {
  const { examId, subjectId, classIds, excludeMakeup = true } = options;

  const classes = classIds
    ? classIds.map((id) => dataStore.getClassById(id)).filter(Boolean)
    : dataStore.getClasses();

  const result: GroupComparisonItem[] = [];

  for (const cls of classes) {
    if (!cls) continue;

    const allStudents = dataStore.getStudents().filter((s) => {
      const studentClass = dataStore.getStudentClassAtExam(s.id, examId);
      return studentClass === cls.id;
    });

    const studentIds = allStudents.map((s) => s.id);

    const scores = dataStore.getScoresByFilter({
      examIds: [examId],
      subjectIds: [subjectId],
      studentIds,
    });

    const nonMakeupScores = excludeMakeup
      ? scores.filter((s) => !s.isMakeup)
      : scores;

    const stats = calculateStatisticsFromRecords(scores, subjectId, excludeMakeup);

    const validScores = nonMakeupScores
      .filter((s) => s.score !== null)
      .map((s) => s.score as number)
      .sort((a, b) => a - b);

    const boxPlot = calculateBoxPlot(validScores);

    result.push({
      groupName: cls.name,
      stats,
      boxPlot,
      sampleSize: stats.count,
      lowSampleWarning: stats.count < dataStore.lowSampleThreshold,
    });
  }

  return result;
}

export interface AggregateByTeacherOptions {
  teacherId?: string;
  teacherName?: string;
  subjectId: string;
  examId: string;
  excludeMakeup?: boolean;
}

export function aggregateByTeacher(
  options: AggregateByTeacherOptions
): GroupComparisonItem[] {
  const { subjectId, examId, excludeMakeup = true } = options;
  const { teacherId, teacherName } = options;

  let targetTeacher = dataStore
    .getTeachers()
    .find(
      (t) =>
        (teacherId && t.id === teacherId) ||
        (teacherName && t.name === teacherName)
    );

  if (!targetTeacher) {
    return [];
  }

  const classIds = targetTeacher.classAssignments
    .filter((a) => a.subjectId === subjectId)
    .map((a) => a.classId);

  return aggregateByClass({
    examId,
    subjectId,
    classIds,
    excludeMakeup,
  });
}

export interface AggregateByDimensionOptions {
  dimensionKey: string;
  examId: string;
  subjectId: string;
  excludeMakeup?: boolean;
  baseFilter?: DimensionFilter;
}

export function aggregateByDimension(
  options: AggregateByDimensionOptions
): GroupComparisonItem[] {
  const { dimensionKey, examId, subjectId, excludeMakeup = true, baseFilter } =
    options;

  const dimensionValues = dataStore.getDimensionValues(dimensionKey);
  const result: GroupComparisonItem[] = [];

  for (const value of dimensionValues) {
    let students = dataStore.getStudentsByDimension(dimensionKey, value);

    if (baseFilter) {
      students = filterStudentsByDimensions(students, baseFilter);
    }

    const studentIds = students.map((s) => s.id);

    const scores = dataStore.getScoresByFilter({
      examIds: [examId],
      subjectIds: [subjectId],
      studentIds,
    });

    const nonMakeupScores = excludeMakeup
      ? scores.filter((s) => !s.isMakeup)
      : scores;

    const stats = calculateStatisticsFromRecords(scores, subjectId, excludeMakeup);

    const validScores = nonMakeupScores
      .filter((s) => s.score !== null)
      .map((s) => s.score as number)
      .sort((a, b) => a - b);

    const boxPlot = calculateBoxPlot(validScores);

    result.push({
      groupName: value,
      stats,
      boxPlot,
      sampleSize: stats.count,
      lowSampleWarning: stats.count < dataStore.lowSampleThreshold,
    });
  }

  return result;
}

export function filterStudentsByDimensions<T extends { id: string; dimensions: Record<string, string> }>(
  students: T[],
  filter: DimensionFilter
): T[] {
  return students.filter((student) => {
    for (const [key, value] of Object.entries(filter)) {
      if (value === undefined || value === null) continue;

      const studentVal = student.dimensions[key];

      if (Array.isArray(value)) {
        if (!value.includes(studentVal)) {
          return false;
        }
      } else {
        if (studentVal !== value) {
          return false;
        }
      }
    }
    return true;
  });
}

export interface ClassTrendOptions {
  classId: ClassId;
  subjectId: string;
  examIds?: string[];
  excludeMakeup?: boolean;
}

export function getClassTrend(options: ClassTrendOptions): Array<{
  examId: string;
  examName: string;
  stats: ScoreStatistics;
}> {
  const { classId, subjectId, excludeMakeup = true } = options;

  const exams = options.examIds
    ? options.examIds
        .map((id) => dataStore.getExamById(id))
        .filter(Boolean)
    : dataStore.getExams();

  const result: Array<{
    examId: string;
    examName: string;
    stats: ScoreStatistics;
  }> = [];

  for (const exam of exams) {
    if (!exam) continue;

    const allStudents = dataStore.getStudents().filter((s) => {
      const studentClass = dataStore.getStudentClassAtExam(s.id, exam.id);
      return studentClass === classId;
    });

    const studentIds = allStudents.map((s) => s.id);

    const scores = dataStore.getScoresByFilter({
      examIds: [exam.id],
      subjectIds: [subjectId],
      studentIds,
    });

    const stats = calculateStatisticsFromRecords(scores, subjectId, excludeMakeup);

    result.push({
      examId: exam.id,
      examName: exam.name,
      stats,
    });
  }

  return result;
}

export interface StudentProgressOptions {
  studentIds: StudentId[];
  subjectId: string;
  examIds?: string[];
  includeClassRank?: boolean;
  includeGradeRank?: boolean;
}

export function getStudentsProgress(
  options: StudentProgressOptions
): StudentProgress[] {
  const { studentIds, subjectId, includeClassRank = false, includeGradeRank = false } = options;

  const exams = options.examIds
    ? (options.examIds
        .map((id) => dataStore.getExamById(id))
        .filter(Boolean) as Exam[])
        .sort((a, b) => a.order - b.order)
    : dataStore.getExams();

  const result: StudentProgress[] = [];

  for (const studentId of studentIds) {
    const student = dataStore.getStudentById(studentId);
    if (!student) continue;

    const points: StudentProgressPoint[] = [];

    for (const exam of exams) {
      if (!exam) continue;

      const scores = dataStore.getScoresByFilter({
        examIds: [exam.id],
        subjectIds: [subjectId],
        studentIds: [studentId],
        excludeMakeup: true,
      });

      const scoreRecord = scores.find((s) => !s.isMakeup);
      const score = scoreRecord?.score ?? null;

      let classRank: number | null = null;
      let gradeRank: number | null = null;

      if (includeClassRank || includeGradeRank) {
        const allScores = dataStore.getScoresByFilter({
          examIds: [exam.id],
          subjectIds: [subjectId],
          excludeMakeup: true,
        });

        const validScores = allScores.map((s) => ({
          studentId: s.studentId,
          score: s.score,
        }));

        const rankMap = rankScores(validScores);
        gradeRank = rankMap.get(studentId) ?? null;

        if (includeClassRank) {
          const classId = dataStore.getStudentClassAtExam(studentId, exam.id);
          const classStudents = dataStore
            .getStudents()
            .filter((s) => {
              const c = dataStore.getStudentClassAtExam(s.id, exam.id);
              return c === classId;
            })
            .map((s) => s.id);

          const classScores = validScores.filter((s) =>
            classStudents.includes(s.studentId)
          );
          const classRankMap = rankScores(classScores);
          classRank = classRankMap.get(studentId) ?? null;
        }
      }

      points.push({
        examId: exam.id,
        examName: exam.name,
        score,
        classRank,
        gradeRank,
      });
    }

    result.push({
      studentId,
      studentName: student.name,
      subjectId,
      points,
    });
  }

  return result;
}

export interface TopBottomStudentsOptions {
  classId: ClassId;
  examId: string;
  subjectId: string;
  topN?: number;
  bottomN?: number;
}

export function getTopBottomStudents(options: TopBottomStudentsOptions): {
  top: Array<{ studentId: string; studentName: string; score: number; rank: number }>;
  bottom: Array<{ studentId: string; studentName: string; score: number; rank: number }>;
} {
  const { classId, examId, subjectId, topN = 5, bottomN = 5 } = options;

  const classStudents = dataStore.getStudents().filter((s) => {
    const c = dataStore.getStudentClassAtExam(s.id, examId);
    return c === classId;
  });

  const studentIds = classStudents.map((s) => s.id);

  const scores = dataStore.getScoresByFilter({
    examIds: [examId],
    subjectIds: [subjectId],
    studentIds,
    excludeMakeup: true,
  });

  const validScores = scores
    .filter((s) => s.score !== null)
    .map((s) => ({ studentId: s.studentId, score: s.score as number }))
    .sort((a, b) => b.score - a.score);

  const top = validScores.slice(0, topN).map((s, idx) => {
    const student = dataStore.getStudentById(s.studentId);
    return {
      studentId: s.studentId,
      studentName: student?.name || '',
      score: s.score,
      rank: idx + 1,
    };
  });

  const bottom = validScores
    .slice(-bottomN)
    .reverse()
    .map((s, idx) => {
      const student = dataStore.getStudentById(s.studentId);
      return {
        studentId: s.studentId,
        studentName: student?.name || '',
        score: s.score,
        rank: validScores.length - idx,
      };
    });

  return { top, bottom };
}
