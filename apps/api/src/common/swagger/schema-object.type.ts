import type { ApiOkResponse } from '@nestjs/swagger';

type ApiResponseOptions = NonNullable<Parameters<typeof ApiOkResponse>[0]>;

export type SchemaObject = NonNullable<Extract<ApiResponseOptions, { schema?: unknown }>['schema']>;
