import { dataStore } from '../data/DataStore';
import {
  Student,
  ScoreRecord,
  Teacher,
  ClassTransferRecord,
} from '../types';
import { defaultSubjects, defaultExams, defaultTeachers } from '../config/defaults';

const SURNAMES = [
  '李', '王', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴',
  '徐', '孙', '马', '朱', '胡', '郭', '何', '高', '林', '罗',
];

const GIVEN_NAMES = [
  '欣怡', '梓轩', '宇轩', '浩然', '子涵', '雨萱', '梓涵', '雨泽',
  '诗涵', '思琪', '佳怡', '雨桐', '思远', '子轩', '雨欣', '梦瑶',
  '佳琪', '紫涵', '雨泽', '子豪', '雨泽', '俊杰', '俊熙', '一诺',
  '伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '洋', '勇',
  '军', '杰', '涛', '明', '超', '秀兰', '玉兰', '桂英', '晓明',
];

const MIDDLE_SCHOOLS = [
  '第一中学', '第二中学', '第三中学', '实验中学', '育才中学',
  '华英中学', '光明中学', '启智中学', '创新中学', '阳光中学',
];

const CLASS_COUNT = 6;
const STUDENTS_PER_CLASS = 45;

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function gaussianRandom(mean: number, stdDev: number): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return num * stdDev + mean;
}

function generateStudents(): Student[] {
  const students: Student[] = [];
  const usedNames = new Set<string>();
  let duplicateIndex = 1;

  for (let classNum = 1; classNum <= CLASS_COUNT; classNum++) {
    const classId = `class-${classNum}`;

    for (let i = 0; i < STUDENTS_PER_CLASS; i++) {
      const surname = randomChoice(SURNAMES);
      const givenName = randomChoice(GIVEN_NAMES);
      let name = surname + givenName;

      if (usedNames.has(name)) {
        name = surname + givenName + duplicateIndex;
        duplicateIndex++;
      }
      usedNames.add(name);

      const studentNum = String(20240000 + classNum * 100 + i + 1);

      const gender = Math.random() < 0.5 ? '男' : '女';
      const boarding = Math.random() < 0.4 ? '住宿' : '走读';
      const middleSchool = randomChoice(MIDDLE_SCHOOLS);

      students.push({
        id: studentNum,
        name,
        classId,
        dimensions: {
          gender,
          boarding,
          middleSchool,
        },
      });
    }
  }

  return students;
}

function generateScores(students: Student[]): ScoreRecord[] {
  const scores: ScoreRecord[] = [];

  const classAbility: Record<string, Record<string, { mean: number; stdDev: number }>> = {};
  for (let classNum = 1; classNum <= CLASS_COUNT; classNum++) {
    const classId = `class-${classNum}`;
    classAbility[classId] = {};
    for (const subject of defaultSubjects) {
      const baseMean = randomInt(65, 85);
      const baseStd = randomInt(8, 15);
      classAbility[classId][subject.id] = { mean: baseMean, stdDev: baseStd };
    }
  }

  const studentAbilityOffset: Record<string, Record<string, number>> = {};
  for (const student of students) {
    studentAbilityOffset[student.id] = {};
    for (const subject of defaultSubjects) {
      studentAbilityOffset[student.id][subject.id] = randomInt(-15, 15);
    }
  }

  for (const exam of defaultExams) {
    const examDifficulty = 1 + (exam.order - 3) * 0.02;

    for (const student of students) {
      const classStats = classAbility[student.classId];

      for (const subject of defaultSubjects) {
        const subjStats = classStats[subject.id];
        const ability = studentAbilityOffset[student.id][subject.id];

        const baseScore = (subjStats.mean + ability) * examDifficulty;
        const noise = gaussianRandom(0, subjStats.stdDev * 0.5);
        let score = baseScore + noise;

        const maxScore = subject.fullScore;
        const passScore = subject.passScore;

        score = Math.max(10, Math.min(maxScore, score));
        score = Math.round(score * 10) / 10;

        const isAbsent = Math.random() < 0.03;
        const isMakeup = !isAbsent && score < passScore && Math.random() < 0.3;

        scores.push({
          studentId: student.id,
          examId: exam.id,
          subjectId: subject.id,
          score: isAbsent ? null : score,
          isMakeup: false,
        });

        if (isMakeup) {
          const makeupScore = Math.min(
            maxScore,
            Math.max(passScore - 5, score + randomInt(5, 20))
          );
          scores.push({
            studentId: student.id,
            examId: exam.id,
            subjectId: subject.id,
            score: Math.round(makeupScore * 10) / 10,
            isMakeup: true,
          });
        }
      }
    }
  }

  return scores;
}

function generateTeachers(): Teacher[] {
  return defaultTeachers.map((t) => ({
    id: t.id,
    name: t.name,
    subjects: [t.subject],
    classAssignments: t.classes.map((classId) => ({
      classId,
      subjectId: t.subject,
    })),
  }));
}

function generateClassTransfers(): ClassTransferRecord[] {
  const transfers: ClassTransferRecord[] = [
    {
      studentId: '20240105',
      fromClassId: 'class-1',
      toClassId: 'class-3',
      effectiveExamId: 'monthly-3',
    },
    {
      studentId: '20240215',
      fromClassId: 'class-2',
      toClassId: 'class-5',
      effectiveExamId: 'midterm',
    },
  ];
  return transfers;
}

export function generateSampleData(): void {
  const students = generateStudents();
  const scores = generateScores(students);
  const teachers = generateTeachers();
  const transfers = generateClassTransfers();

  dataStore.setStudents(students);
  dataStore.setScores(scores);
  dataStore.setTeachers(teachers);
  dataStore.setClassTransfers(transfers);
  dataStore.setSubjects(defaultSubjects);
  dataStore.setExams(defaultExams);

  console.log(`示例数据生成完成：`);
  console.log(`  - 学生: ${students.length} 人`);
  console.log(`  - 班级: ${CLASS_COUNT} 个`);
  console.log(`  - 学科: ${defaultSubjects.length} 科`);
  console.log(`  - 考试: ${defaultExams.length} 次`);
  console.log(`  - 成绩记录: ${scores.length} 条`);
  console.log(`  - 教师: ${teachers.length} 位`);
  console.log(`  - 转班记录: ${transfers.length} 条`);
}

if (require.main === module) {
  generateSampleData();
}
