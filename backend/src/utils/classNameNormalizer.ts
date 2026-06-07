import { ClassNameNormalizationRule, ClassId } from '../types';

export function normalizeClassName(
  rawName: string,
  rules: ClassNameNormalizationRule[]
): ClassId {
  let normalized = rawName.trim();

  for (const rule of rules) {
    if (rule.pattern.test(normalized)) {
      normalized = normalized.replace(rule.pattern, rule.replacement);
      break;
    }
  }

  const match = normalized.match(/(\d+)/);
  if (match) {
    const num = parseInt(match[1], 10);
    return `class-${num}`;
  }

  return normalized;
}

export function formatClassDisplayName(classId: ClassId): string {
  const match = classId.match(/class-(\d+)/);
  if (match) {
    return `${match[1]}班`;
  }
  return classId;
}
