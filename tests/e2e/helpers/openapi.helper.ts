import YAML from 'yamljs';

export type OpenApiDoc = {
  components: {
    schemas: Record<string, { required?: string[] }>;
  };
};

export const loadOpenApi = (): OpenApiDoc => {
  return YAML.load('openapi.yaml') as OpenApiDoc;
};

export const assertRequiredFields = (
  schema: { required?: string[] },
  payload: Record<string, unknown>,
): void => {
  const required = schema.required ?? [];
  for (const field of required) {
    if (!(field in payload)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }
};
