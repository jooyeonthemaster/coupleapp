export interface ApiResponse<T> {
  data: T;
  error: null;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  statusCode?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export type ApiResult<T> =
  | { data: T; error: null }
  | { data: null; error: ApiError };

export function createApiError(
  code: string,
  message: string,
  statusCode?: number,
  details?: Record<string, unknown>,
): ApiError {
  return { code, message, statusCode, details };
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value
  );
}
