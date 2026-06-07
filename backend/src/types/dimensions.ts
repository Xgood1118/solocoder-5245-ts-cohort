import { DimensionValue, StudentId } from './base';

export type DimensionType = 'categorical' | 'boolean';

export interface DimensionConfig {
  key: string;
  label: string;
  type: DimensionType;
  values?: DimensionValue[];
  excelColumnNames?: string[];
}

export interface DimensionRegistry {
  dimensions: Map<string, DimensionConfig>;
  register(config: DimensionConfig): void;
  get(key: string): DimensionConfig | undefined;
  getAll(): DimensionConfig[];
  getKeys(): string[];
}

export type DimensionFilter = Record<string, DimensionValue | DimensionValue[] | undefined>;

export interface DimensionSlice {
  dimensionKey: string;
  value: DimensionValue;
  studentIds: StudentId[];
}
