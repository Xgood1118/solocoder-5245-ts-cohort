import { DimensionConfig, DimensionRegistry } from '../types';

export class DimensionRegistryImpl implements DimensionRegistry {
  public dimensions: Map<string, DimensionConfig>;

  constructor() {
    this.dimensions = new Map();
  }

  register(config: DimensionConfig): void {
    this.dimensions.set(config.key, config);
  }

  get(key: string): DimensionConfig | undefined {
    return this.dimensions.get(key);
  }

  getAll(): DimensionConfig[] {
    return Array.from(this.dimensions.values());
  }

  getKeys(): string[] {
    return Array.from(this.dimensions.keys());
  }
}

export const defaultDimensionRegistry = new DimensionRegistryImpl();

defaultDimensionRegistry.register({
  key: 'boarding',
  label: '住宿情况',
  type: 'categorical',
  values: ['住宿', '走读'],
  excelColumnNames: ['是否住宿', '住宿', '住宿情况', 'boarding'],
});

defaultDimensionRegistry.register({
  key: 'gender',
  label: '性别',
  type: 'categorical',
  values: ['男', '女'],
  excelColumnNames: ['性别', 'gender', 'sex'],
});

defaultDimensionRegistry.register({
  key: 'middleSchool',
  label: '生源初中',
  type: 'categorical',
  excelColumnNames: ['生源初中', '毕业初中', '初中', 'middleSchool'],
});
