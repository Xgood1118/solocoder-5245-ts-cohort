import { DimensionFilter, Student } from '../types';
import { dataStore } from './DataStore';
import { filterStudentsByDimensions } from './aggregate';

export interface FilterQuery {
  dimensions?: DimensionFilter;
  classIds?: string[];
  examIds?: string[];
  subjectIds?: string[];
  excludeMakeup?: boolean;
}

export function applyDimensionFilter(
  students: Student[],
  filter: DimensionFilter
): Student[] {
  return filterStudentsByDimensions(students, filter);
}

export function getFilteredStudentIds(filter: FilterQuery): string[] {
  let students = dataStore.getStudents();

  if (filter.dimensions && Object.keys(filter.dimensions).length > 0) {
    students = applyDimensionFilter(students, filter.dimensions);
  }

  if (filter.classIds && filter.classIds.length > 0) {
    const classSet = new Set(filter.classIds);
    const firstExamId = filter.examIds?.[0];
    students = students.filter((s) => {
      const classId = firstExamId
        ? dataStore.getStudentClassAtExam(s.id, firstExamId)
        : s.classId;
      return classId ? classSet.has(classId) : false;
    });
  }

  return students.map((s) => s.id);
}

export function getAvailableDimensionCombinations(
  baseFilter: DimensionFilter,
  targetDimension: string
): string[] {
  const students = dataStore.getStudents();
  const filtered = applyDimensionFilter(students, baseFilter);
  const values = new Set<string>();

  for (const s of filtered) {
    const val = s.dimensions[targetDimension];
    if (val !== undefined && val !== null && val !== '') {
      values.add(val);
    }
  }

  return Array.from(values).sort();
}

export interface MultiDimensionBreakdown {
  dimensionKeys: string[];
  groups: Array<{
    combination: Record<string, string>;
    label: string;
    studentCount: number;
    lowSampleWarning: boolean;
  }>;
}

export function breakdownByMultipleDimensions(
  dimensionKeys: string[]
): MultiDimensionBreakdown {
  const students = dataStore.getStudents();
  const groups: MultiDimensionBreakdown['groups'] = [];
  const groupMap = new Map<string, { combination: Record<string, string>; count: number }>();

  for (const student of students) {
    const combination: Record<string, string> = {};
    let allPresent = true;

    for (const key of dimensionKeys) {
      const val = student.dimensions[key];
      if (val === undefined || val === null || val === '') {
        allPresent = false;
        break;
      }
      combination[key] = val;
    }

    if (!allPresent) continue;

    const key = JSON.stringify(combination);
    const existing = groupMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      groupMap.set(key, { combination, count: 1 });
    }
  }

  for (const { combination, count } of groupMap.values()) {
    const label = Object.entries(combination)
      .map(([k, v]) => `${k}:${v}`)
      .join(' / ');

    groups.push({
      combination,
      label,
      studentCount: count,
      lowSampleWarning: count < dataStore.lowSampleThreshold,
    });
  }

  groups.sort((a, b) => b.studentCount - a.studentCount);

  return {
    dimensionKeys,
    groups,
  };
}
