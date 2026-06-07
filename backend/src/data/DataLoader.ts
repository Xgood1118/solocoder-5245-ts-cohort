import { readExcelFile, findColumnName } from '../utils/excelUtils';
import { normalizeClassName } from '../utils/classNameNormalizer';
import { dataStore } from './DataStore';
import { defaultDimensionRegistry } from '../config';
import {
  Student,
  ScoreRecord,
  Teacher,
  ClassTransferRecord,
  Exam,
  Subject,
} from '../types';
import { defaultClassNameNormalizationRules } from '../config/defaults';

export interface LoadOptions {
  studentInfoFile?: string;
  scoreFiles?: string[];
  teacherFile?: string;
  transferFile?: string;
}

export class DataLoader {
  private rules = defaultClassNameNormalizationRules;

  loadStudentInfo(filePath: string): Student[] {
    const { headers, rows } = readExcelFile(filePath);

    const idCol = findColumnName(headers, ['学号', 'studentId', 'id', '学生号']);
    const nameCol = findColumnName(headers, ['姓名', 'name', 'studentName']);
    const classCol = findColumnName(headers, ['班级', 'class', 'className', '班号']);

    if (!idCol || !nameCol) {
      throw new Error('学生信息表缺少必要的列：学号或姓名');
    }

    const dimensionColumns: Record<string, string> = {};
    for (const dim of defaultDimensionRegistry.getAll()) {
      if (dim.excelColumnNames) {
        const col = findColumnName(headers, dim.excelColumnNames);
        if (col) {
          dimensionColumns[dim.key] = col;
        }
      }
    }

    const students: Student[] = [];
    for (const row of rows) {
      const id = String(row[idCol]).trim();
      const name = String(row[nameCol] || '').trim();
      if (!id) continue;

      const rawClass = classCol ? String(row[classCol] || '') : '';
      const classId = rawClass ? normalizeClassName(rawClass, this.rules) : 'unknown';

      const dimensions: Record<string, string> = {};
      for (const [dimKey, colName] of Object.entries(dimensionColumns)) {
        const val = row[colName];
        if (val !== undefined && val !== null) {
          dimensions[dimKey] = String(val).trim();
        }
      }

      students.push({
        id,
        name,
        classId,
        dimensions,
      });
    }

    dataStore.setStudents(students);
    return students;
  }

  loadScoresFromFile(filePath: string): ScoreRecord[] {
    const { headers, rows } = readExcelFile(filePath);

    const idCol = findColumnName(headers, ['学号', 'studentId', 'id', '学生号']);
    const nameCol = findColumnName(headers, ['姓名', 'name', 'studentName']);
    if (!idCol) {
      throw new Error('成绩表缺少学号列');
    }

    const subjectColumns: Array<{ subjectId: string; examId: string; colName: string; isMakeup: boolean }> = [];
    const subjects = dataStore.getSubjects();
    const exams = dataStore.getExams();

    for (const header of headers) {
      if (header === idCol || (nameCol && header === nameCol)) continue;

      const makeupMatch = header.match(/^(.*?)[（(](补考|makeup)[)）]$/i);
      const isMakeup = !!makeupMatch;
      const cleanHeader = makeupMatch ? makeupMatch[1] : header;

      let matchedSubject: Subject | null = null;
      let matchedExam: Exam | null = null;

      for (const subject of subjects) {
        if (cleanHeader.includes(subject.name)) {
          matchedSubject = subject;
          break;
        }
      }

      for (const exam of exams) {
        if (cleanHeader.includes(exam.name)) {
          matchedExam = exam;
          break;
        }
      }

      if (matchedSubject && matchedExam) {
        subjectColumns.push({
          subjectId: matchedSubject.id,
          examId: matchedExam.id,
          colName: header,
          isMakeup,
        });
      }
    }

    const scores: ScoreRecord[] = [];
    for (const row of rows) {
      const studentId = String(row[idCol]).trim();
      if (!studentId) continue;

      for (const col of subjectColumns) {
        const rawVal = row[col.colName];
        let score: number | null = null;

        if (rawVal !== null && rawVal !== undefined && rawVal !== '') {
          const num = Number(rawVal);
          if (!isNaN(num)) {
            score = num;
          }
        }

        scores.push({
          studentId,
          examId: col.examId,
          subjectId: col.subjectId,
          score,
          isMakeup: col.isMakeup,
        });
      }
    }

    return scores;
  }

  loadMultipleScoreFiles(filePaths: string[]): ScoreRecord[] {
    const allScores: ScoreRecord[] = [];
    for (const fp of filePaths) {
      const scores = this.loadScoresFromFile(fp);
      allScores.push(...scores);
    }
    dataStore.setScores(allScores);
    return allScores;
  }

  loadTeachers(filePath: string): Teacher[] {
    const { headers, rows } = readExcelFile(filePath);

    const idCol = findColumnName(headers, ['教师编号', 'teacherId', 'id', '工号']);
    const nameCol = findColumnName(headers, ['教师姓名', '姓名', 'teacher', 'teacherName', 'name']);
    const subjectCol = findColumnName(headers, ['学科', 'subject', '科目']);
    const classesCol = findColumnName(headers, ['任教班级', '班级', 'classes', 'class']);

    if (!nameCol || !subjectCol || !classesCol) {
      return [];
    }

    const teachers: Teacher[] = [];
    const subjectMap = new Map(dataStore.getSubjects().map((s) => [s.name, s.id]));

    for (const row of rows) {
      const name = String(row[nameCol] || '').trim();
      const subjectName = String(row[subjectCol] || '').trim();
      const classesRaw = String(row[classesCol] || '').trim();

      if (!name || !subjectName || !classesRaw) continue;

      const subjectId = subjectMap.get(subjectName) || subjectName;
      const classNames = classesRaw.split(/[,，、\s]+/).filter(Boolean);
      const classIds = classNames.map((cn) => normalizeClassName(cn, this.rules));

      teachers.push({
        id: idCol ? String(row[idCol] || '') : name,
        name,
        subjects: [subjectId],
        classAssignments: classIds.map((classId) => ({
          classId,
          subjectId,
        })),
      });
    }

    dataStore.setTeachers(teachers);
    return teachers;
  }

  loadTransfers(filePath: string): ClassTransferRecord[] {
    const { headers, rows } = readExcelFile(filePath);

    const studentIdCol = findColumnName(headers, ['学号', 'studentId', 'id']);
    const fromClassCol = findColumnName(headers, ['原班级', '转出班级', 'fromClass']);
    const toClassCol = findColumnName(headers, ['新班级', '转入班级', 'toClass']);
    const examCol = findColumnName(headers, ['生效考试', '起算考试', 'effectiveExam', 'exam']);

    if (!studentIdCol || !fromClassCol || !toClassCol) {
      return [];
    }

    const transfers: ClassTransferRecord[] = [];
    const examMap = new Map(dataStore.getExams().map((e) => [e.name, e.id]));

    for (const row of rows) {
      const studentId = String(row[studentIdCol] || '').trim();
      const fromClassRaw = String(row[fromClassCol] || '').trim();
      const toClassRaw = String(row[toClassCol] || '').trim();
      const examName = examCol ? String(row[examCol] || '').trim() : '';

      if (!studentId || !fromClassRaw || !toClassRaw) continue;

      const fromClassId = normalizeClassName(fromClassRaw, this.rules);
      const toClassId = normalizeClassName(toClassRaw, this.rules);
      const examId = examMap.get(examName) || dataStore.getExams()[0]?.id || '';

      transfers.push({
        studentId,
        fromClassId,
        toClassId,
        effectiveExamId: examId,
      });
    }

    dataStore.setClassTransfers(transfers);
    return transfers;
  }

  loadAll(options: LoadOptions = {}): {
    students: Student[];
    scores: ScoreRecord[];
    teachers: Teacher[];
  } {
    const studentInfoFile = options.studentInfoFile || 'data/students.xlsx';
    const scoreFiles = options.scoreFiles || ['data/scores.xlsx'];

    const students = this.loadStudentInfo(studentInfoFile);
    const scores = this.loadMultipleScoreFiles(scoreFiles);

    let teachers: Teacher[] = [];
    if (options.teacherFile) {
      teachers = this.loadTeachers(options.teacherFile);
    }

    if (options.transferFile) {
      this.loadTransfers(options.transferFile);
    }

    return { students, scores, teachers };
  }
}

export const dataLoader = new DataLoader();
