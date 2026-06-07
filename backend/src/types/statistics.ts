export interface ScoreStatistics {
  count: number;
  total: number;
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  passRate: number;
  excellentRate: number;
  absentCount: number;
  absentRate: number;
  makeupCount: number;
}

export interface BoxPlotData {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers: number[];
}

export interface GroupComparisonItem {
  groupName: string;
  stats: ScoreStatistics;
  boxPlot: BoxPlotData;
  sampleSize: number;
  lowSampleWarning: boolean;
}

export interface StudentProgressPoint {
  examId: string;
  examName: string;
  score: number | null;
  classRank: number | null;
  gradeRank: number | null;
}

export interface StudentProgress {
  studentId: string;
  studentName: string;
  subjectId: string;
  points: StudentProgressPoint[];
}
