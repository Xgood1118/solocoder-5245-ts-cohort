import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { dataStore } from '../data';
import {
  aggregateByClass,
  aggregateByDimension,
  getClassTrend,
  getStudentsProgress,
  getTopBottomStudents,
  aggregateByTeacher,
} from '../data/aggregate';
import {
  getAvailableDimensionCombinations,
  breakdownByMultipleDimensions,
} from '../data/filter';
import { buildClassComparisonReport, generateReportHtml } from '../report';

export default async function routes(
  fastify: FastifyInstance,
  options: FastifyPluginOptions
) {
  fastify.get('/api/meta/classes', async (request, reply) => {
    const classes = dataStore.getClasses();
    return {
      success: true,
      data: classes.map((c) => ({
        id: c.id,
        name: c.name,
      })),
    };
  });

  fastify.get('/api/meta/subjects', async (request, reply) => {
    const subjects = dataStore.getSubjects();
    return {
      success: true,
      data: subjects.map((s) => ({
        id: s.id,
        name: s.name,
        fullScore: s.fullScore,
        passScore: s.passScore,
        excellentScore: s.excellentScore,
      })),
    };
  });

  fastify.get('/api/meta/exams', async (request, reply) => {
    const exams = dataStore.getExams();
    return {
      success: true,
      data: exams.map((e) => ({
        id: e.id,
        name: e.name,
        type: e.type,
        date: e.date,
        semester: e.semester,
        order: e.order,
      })),
    };
  });

  fastify.get('/api/meta/teachers', async (request, reply) => {
    const teachers = dataStore.getTeachers();
    return {
      success: true,
      data: teachers.map((t) => ({
        id: t.id,
        name: t.name,
        subjects: t.subjects,
        classAssignments: t.classAssignments,
      })),
    };
  });

  fastify.get('/api/meta/dimensions', async (request, reply) => {
    const dimensions = dataStore.getDimensionConfigs();
    const result = dimensions.map((d) => ({
      key: d.key,
      label: d.label,
      type: d.type,
      values: dataStore.getDimensionValues(d.key),
    }));
    return { success: true, data: result };
  });

  fastify.get<{
    Querystring: {
      examId: string;
      subjectId: string;
      classIds?: string;
    };
  }>('/api/comparison/class', async (request, reply) => {
    const { examId, subjectId, classIds } = request.query;

    const parsedClassIds = classIds
      ? (classIds as string).split(',').filter(Boolean)
      : undefined;

    const items = aggregateByClass({
      examId,
      subjectId,
      classIds: parsedClassIds,
    });

    const teacherInfo = parsedClassIds
      ? parsedClassIds.map((cid) => ({
          classId: cid,
          teachers: dataStore.getTeachersForClassSubject(cid, subjectId),
        }))
      : dataStore.getClasses().map((c) => ({
          classId: c.id,
          teachers: dataStore.getTeachersForClassSubject(c.id, subjectId),
        }));

    return {
      success: true,
      data: {
        items,
        teacherInfo,
      },
    };
  });

  fastify.get<{
    Querystring: {
      teacherId?: string;
      teacherName?: string;
      subjectId: string;
      examId: string;
    };
  }>('/api/comparison/teacher', async (request, reply) => {
    const { teacherId, teacherName, subjectId, examId } = request.query;

    const items = aggregateByTeacher({
      teacherId,
      teacherName,
      subjectId,
      examId,
    });

    return { success: true, data: items };
  });

  fastify.get<{
    Querystring: {
      dimensionKey: string;
      examId: string;
      subjectId: string;
      baseFilter?: string;
    };
  }>('/api/comparison/dimension', async (request, reply) => {
    const { dimensionKey, examId, subjectId, baseFilter } = request.query;

    let parsedBaseFilter = undefined;
    if (baseFilter) {
      try {
        parsedBaseFilter = JSON.parse(baseFilter as string);
      } catch (e) {
        // ignore parse error, proceed without base filter
      }
    }

    const items = aggregateByDimension({
      dimensionKey,
      examId,
      subjectId,
      baseFilter: parsedBaseFilter,
    });

    return { success: true, data: items };
  });

  fastify.get<{
    Querystring: {
      dimensionKeys?: string;
    };
  }>('/api/dimensions/breakdown', async (request, reply) => {
    const { dimensionKeys } = request.query;
    const keys = dimensionKeys
      ? (dimensionKeys as string).split(',').filter(Boolean)
      : [];

    const result = breakdownByMultipleDimensions(keys);
    return { success: true, data: result };
  });

  fastify.get<{
    Querystring: {
      baseFilter?: string;
      targetDimension: string;
    };
  }>('/api/dimensions/available-values', async (request, reply) => {
    const { baseFilter, targetDimension } = request.query;

    let parsedBaseFilter = {};
    if (baseFilter) {
      try {
        parsedBaseFilter = JSON.parse(baseFilter as string);
      } catch (e) {
        // ignore
      }
    }

    const values = getAvailableDimensionCombinations(
      parsedBaseFilter,
      targetDimension
    );

    return { success: true, data: values };
  });

  fastify.get<{
    Querystring: {
      classId: string;
      subjectId: string;
      examIds?: string;
    };
  }>('/api/trend/class', async (request, reply) => {
    const { classId, subjectId, examIds } = request.query;

    const parsedExamIds = examIds
      ? (examIds as string).split(',').filter(Boolean)
      : undefined;

    const trend = getClassTrend({
      classId,
      subjectId,
      examIds: parsedExamIds,
    });

    return { success: true, data: trend };
  });

  fastify.get<{
    Querystring: {
      studentIds: string;
      subjectId: string;
      examIds?: string;
      includeClassRank?: string;
      includeGradeRank?: string;
    };
  }>('/api/trend/students', async (request, reply) => {
    const { studentIds, subjectId, examIds } = request.query;
    const { includeClassRank, includeGradeRank } = request.query;

    const parsedStudentIds = (studentIds as string).split(',').filter(Boolean);
    const parsedExamIds = examIds
      ? (examIds as string).split(',').filter(Boolean)
      : undefined;

    const progress = getStudentsProgress({
      studentIds: parsedStudentIds,
      subjectId,
      examIds: parsedExamIds,
      includeClassRank: includeClassRank === 'true',
      includeGradeRank: includeGradeRank === 'true',
    });

    return { success: true, data: progress };
  });

  fastify.get<{
    Querystring: {
      classId: string;
      examId: string;
      subjectId: string;
      topN?: string;
      bottomN?: string;
    };
  }>('/api/ranking/top-bottom', async (request, reply) => {
    const { classId, examId, subjectId, topN, bottomN } = request.query;

    const result = getTopBottomStudents({
      classId,
      examId,
      subjectId,
      topN: topN ? parseInt(topN as string, 10) : undefined,
      bottomN: bottomN ? parseInt(bottomN as string, 10) : undefined,
    });

    return { success: true, data: result };
  });

  fastify.get<{
    Querystring: {
      classId: string;
      subjectId: string;
      examIds?: string;
    };
  }>('/api/students/list', async (request, reply) => {
    const { classId, subjectId, examIds } = request.query;

    let students = dataStore.getStudents();
    if (classId) {
      const firstExamId = examIds
        ? (examIds as string).split(',')[0]
        : undefined;
      students = students.filter((s) => {
        const c = firstExamId
          ? dataStore.getStudentClassAtExam(s.id, firstExamId)
          : s.classId;
        return c === classId;
      });
    }

    return {
      success: true,
      data: students.map((s) => ({
        id: s.id,
        name: s.name,
        classId: s.classId,
        dimensions: s.dimensions,
      })),
    };
  });

  fastify.get<{
    Querystring: {
      examId: string;
      subjectId: string;
      reportType?: string;
    };
  }>('/api/report/class-comparison', async (request, reply) => {
    const { examId, subjectId } = request.query;

    const html = buildClassComparisonReport(examId, subjectId);

    reply.type('text/html');
    return html;
  });

  fastify.post<{
    Body: {
      title: string;
      sections: Array<{
        title: string;
        type: 'boxplot' | 'barchart' | 'linechart' | 'table' | 'text';
        data: any;
      }>;
    };
  }>('/api/report/generate', async (request, reply) => {
    const { title, sections } = request.body;

    const html = generateReportHtml({
      title,
      sections: sections.map((s) => ({
        title: s.title,
        type: s.type,
        data: s.data,
      })),
    });

    reply.type('text/html');
    return html;
  });

  fastify.get('/api/health', async (request, reply) => {
    return {
      status: 'ok',
      studentCount: dataStore.getStudents().length,
      examCount: dataStore.getExams().length,
      subjectCount: dataStore.getSubjects().length,
      classCount: dataStore.getClasses().length,
    };
  });
}
