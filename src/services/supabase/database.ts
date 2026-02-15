import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from './client';

export interface QueryOptions {
  select?: string;
  orderBy?: string;
  ascending?: boolean;
  limit?: number;
  offset?: number;
  filters?: Array<{
    column: string;
    operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in' | 'is';
    value: unknown;
  }>;
}

export interface DbResult<T> {
  data: T | null;
  error: PostgrestError | null;
  count: number | null;
}

export async function fetchOne<T>(
  table: string,
  column: string,
  value: unknown,
  select: string = '*',
): Promise<DbResult<T>> {
  const { data, error } = await supabase
    .from(table)
    .select(select)
    .eq(column, value)
    .single();
  return { data: data as T | null, error, count: data ? 1 : 0 };
}

export async function fetchMany<T>(
  table: string,
  options: QueryOptions = {},
): Promise<DbResult<T[]>> {
  const {
    select = '*',
    orderBy,
    ascending = false,
    limit,
    offset,
    filters = [],
  } = options;

  let query = supabase.from(table).select(select, { count: 'exact' });

  for (const filter of filters) {
    switch (filter.operator) {
      case 'eq':
        query = query.eq(filter.column, filter.value);
        break;
      case 'neq':
        query = query.neq(filter.column, filter.value);
        break;
      case 'gt':
        query = query.gt(filter.column, filter.value);
        break;
      case 'gte':
        query = query.gte(filter.column, filter.value);
        break;
      case 'lt':
        query = query.lt(filter.column, filter.value);
        break;
      case 'lte':
        query = query.lte(filter.column, filter.value);
        break;
      case 'like':
        query = query.like(filter.column, filter.value as string);
        break;
      case 'ilike':
        query = query.ilike(filter.column, filter.value as string);
        break;
      case 'in':
        query = query.in(filter.column, filter.value as unknown[]);
        break;
      case 'is':
        query = query.is(filter.column, filter.value as null | boolean);
        break;
    }
  }

  if (orderBy) {
    query = query.order(orderBy, { ascending });
  }

  if (limit !== undefined) {
    query = query.limit(limit);
  }

  if (offset !== undefined) {
    query = query.range(offset, offset + (limit ?? 20) - 1);
  }

  const { data, error, count } = await query;
  return { data: (data as T[] | null) ?? [], error, count };
}

export async function insertOne<T>(
  table: string,
  record: Record<string, unknown>,
  select: string = '*',
): Promise<DbResult<T>> {
  const { data, error } = await supabase
    .from(table)
    .insert(record)
    .select(select)
    .single();
  return { data: data as T | null, error, count: data ? 1 : 0 };
}

export async function insertMany<T>(
  table: string,
  records: Record<string, unknown>[],
  select: string = '*',
): Promise<DbResult<T[]>> {
  const { data, error, count } = await supabase
    .from(table)
    .insert(records)
    .select(select);
  return { data: (data as T[] | null) ?? [], error, count };
}

export async function updateOne<T>(
  table: string,
  column: string,
  value: unknown,
  updates: Record<string, unknown>,
  select: string = '*',
): Promise<DbResult<T>> {
  const { data, error } = await supabase
    .from(table)
    .update(updates)
    .eq(column, value)
    .select(select)
    .single();
  return { data: data as T | null, error, count: data ? 1 : 0 };
}

export async function deleteOne(
  table: string,
  column: string,
  value: unknown,
): Promise<{ error: PostgrestError | null }> {
  const { error } = await supabase.from(table).delete().eq(column, value);
  return { error };
}

export async function rpcCall<T>(
  functionName: string,
  params: Record<string, unknown> = {},
): Promise<DbResult<T>> {
  const { data, error } = await supabase.rpc(functionName, params);
  return { data: data as T | null, error, count: null };
}
