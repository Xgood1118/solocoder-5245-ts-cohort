export interface ExcelColumnMapping {
  studentId: string[];
  studentName: string[];
  className: string[];
  [key: string]: string[] | undefined;
}

export interface ScoreExcelConfig {
  sheetName?: string;
  headerRow: number;
  studentIdColumn: string;
  studentNameColumn: string;
  examColumnPattern: RegExp;
  subjectSeparator?: string;
}

export interface StudentInfoExcelConfig {
  sheetName?: string;
  headerRow: number;
  studentIdColumn: string;
  studentNameColumn: string;
  classColumn: string;
  dimensionColumns: Record<string, string>;
}

export interface ClassNameNormalizationRule {
  pattern: RegExp;
  replacement: string;
}

export interface DataSourceConfig {
  studentInfoFile: string;
  scoreFiles: string[];
  teacherFile?: string;
  classTransferFile?: string;
  classNameNormalizationRules: ClassNameNormalizationRule[];
}
