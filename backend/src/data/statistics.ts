import { ScoreRecord, ScoreStatistics, BoxPlotData } from '../types';
import { dataStore } from './DataStore';

export function calculateStatistics(
  scores: number[],
  subjectId: string
): ScoreStatistics {
  const validScores = scores.filter((s) => s !== null && s !== undefined && !isNaN(s));
  const n = validScores.length;

  if (n === 0) {
    return {
      count: 0,
      total: 0,
      mean: 0,
      median: 0,
      stdDev: 0,
      min: 0,
      max: 0,
      q1: 0,
      q3: 0,
      passRate: 0,
      excellentRate: 0,
      absentCount: 0,
      absentRate: 0,
      makeupCount: 0,
    };
  }

  const sorted = [...validScores].sort((a, b) => a - b);
  const total = sorted.reduce((sum, s) => sum + s, 0);
  const mean = total / n;
  const min = sorted[0];
  const max = sorted[sorted.length - 1];

  const median = percentile(sorted, 50);
  const q1 = percentile(sorted, 25);
  const q3 = percentile(sorted, 75);

  const variance = sorted.reduce((sum, s) => sum + (s - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);

  const subject = dataStore.getSubjectById(subjectId);
  const passScore = subject?.passScore ?? 60;
  const excellentScore = subject?.excellentScore ?? 85;

  const passCount = sorted.filter((s) => s >= passScore).length;
  const excellentCount = sorted.filter((s) => s >= excellentScore).length;

  return {
    count: n,
    total,
    mean,
    median,
    stdDev,
    min,
    max,
    q1,
    q3,
    passRate: n > 0 ? passCount / n : 0,
    excellentRate: n > 0 ? excellentCount / n : 0,
    absentCount: 0,
    absentRate: 0,
    makeupCount: 0,
  };
}

export function calculateStatisticsFromRecords(
  records: ScoreRecord[],
  subjectId: string,
  excludeMakeup: boolean = true
): ScoreStatistics {
  const validRecords = excludeMakeup
    ? records.filter((r) => !r.isMakeup)
    : records;

  const totalCount = validRecords.length;
  const makeupCount = validRecords.filter((r) => r.isMakeup).length;
  const absentCount = validRecords.filter((r) => r.score === null).length;

  const validScores = validRecords
    .filter((r) => r.score !== null)
    .map((r) => r.score as number);

  const stats = calculateStatistics(validScores, subjectId);

  return {
    ...stats,
    absentCount,
    absentRate: totalCount > 0 ? absentCount / totalCount : 0,
    makeupCount,
  };
}

export function calculateBoxPlot(sorted: number[]): BoxPlotData {
  if (sorted.length === 0) {
    return { min: 0, q1: 0, median: 0, q3: 0, max: 0, outliers: [] };
  }

  const q1 = percentile(sorted, 25);
  const median = percentile(sorted, 50);
  const q3 = percentile(sorted, 75);
  const iqr = q3 - q1;

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;

  const nonOutliers = sorted.filter((s) => s >= lowerFence && s <= upperFence);
  const outliers = sorted.filter((s) => s < lowerFence || s > upperFence);

  const min = nonOutliers.length > 0 ? nonOutliers[0] : sorted[0];
  const max =
    nonOutliers.length > 0
      ? nonOutliers[nonOutliers.length - 1]
      : sorted[sorted.length - 1];

  return { min, q1, median, q3, max, outliers };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (p <= 0) return sorted[0];
  if (p >= 100) return sorted[sorted.length - 1];

  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);

  if (lower === upper) {
    return sorted[lower];
  }

  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

export function rankScores(
  scores: Array<{ studentId: string; score: number | null }>
): Map<string, number> {
  const withScores = scores
    .filter((s) => s.score !== null)
    .sort((a, b) => (b.score as number) - (a.score as number));

  const rankMap = new Map<string, number>();
  let currentRank = 1;
  let lastScore: number | null = null;
  let sameRankCount = 0;

  for (let i = 0; i < withScores.length; i++) {
    const s = withScores[i];
    if (lastScore === null || s.score !== lastScore) {
      currentRank = i + 1;
      lastScore = s.score;
      sameRankCount = 1;
    } else {
      sameRankCount++;
    }
    rankMap.set(s.studentId, currentRank);
  }

  return rankMap;
}
