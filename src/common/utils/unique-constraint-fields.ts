interface PrismaErrorMeta {
  readonly target?: unknown;
  readonly driverAdapterError?: {
    readonly cause?: {
      readonly constraint?: {
        readonly fields?: unknown;
      };
    };
  };
}

export const uniqueConstraintFields = (error: unknown): ReadonlyArray<string> => {
  const meta = (error as { meta?: PrismaErrorMeta }).meta;
  const adapterFields = meta?.driverAdapterError?.cause?.constraint?.fields;
  const fields: unknown[] = Array.isArray(adapterFields)
    ? adapterFields
    : Array.isArray(meta?.target)
      ? (meta?.target as unknown[])
      : [];

  return fields.filter((field): field is string => typeof field === 'string');
};
