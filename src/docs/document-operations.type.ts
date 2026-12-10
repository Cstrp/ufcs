export interface Parameter {
  name: string;
  description?: string;
  [key: string]: unknown;
}

export interface Operation {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: Parameter[];
  responses?: Record<string, { description: string; [key: string]: unknown }>;
  [key: string]: unknown;
}
