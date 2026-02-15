import type {
  WeeklyReport,
  MonthlyReport,
  DailyMission,
} from '@lib/types/communication';
import type { ApiError } from '@lib/types/api';
import { fetchMany, rpcCall } from '../supabase/database';

export async function getWeeklyReport(
  coupleId: string,
  weekStart: string,
): Promise<{ data: WeeklyReport | null; error: ApiError | null }> {
  const { data, error } = await fetchMany<WeeklyReport>('weekly_reports', {
    filters: [
      { column: 'couple_id', operator: 'eq', value: coupleId },
      { column: 'week_start', operator: 'eq', value: weekStart },
    ],
    limit: 1,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  const reports = data ?? [];
  if (reports.length > 0) {
    return { data: reports[0], error: null };
  }

  const { data: generated, error: rpcError } = await rpcCall<WeeklyReport>(
    'generate_weekly_report',
    { couple_id_param: coupleId, week_start_param: weekStart },
  );

  if (rpcError) {
    return {
      data: null,
      error: { code: rpcError.code, message: rpcError.message },
    };
  }

  return { data: generated, error: null };
}

export async function getMonthlyReport(
  coupleId: string,
  month: string,
): Promise<{ data: MonthlyReport | null; error: ApiError | null }> {
  const { data, error } = await fetchMany<MonthlyReport>('monthly_reports', {
    filters: [
      { column: 'couple_id', operator: 'eq', value: coupleId },
      { column: 'month', operator: 'eq', value: month },
    ],
    limit: 1,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  const reports = data ?? [];
  if (reports.length > 0) {
    return { data: reports[0], error: null };
  }

  const { data: generated, error: rpcError } = await rpcCall<MonthlyReport>(
    'generate_monthly_report',
    { couple_id_param: coupleId, month_param: month },
  );

  if (rpcError) {
    return {
      data: null,
      error: { code: rpcError.code, message: rpcError.message },
    };
  }

  return { data: generated, error: null };
}

export async function getDailyMissions(
  coupleId: string,
  userId: string,
  date: string,
): Promise<{ data: DailyMission[]; error: ApiError | null }> {
  const { data, error } = await fetchMany<DailyMission>('daily_missions', {
    filters: [
      { column: 'couple_id', operator: 'eq', value: coupleId },
      { column: 'user_id', operator: 'eq', value: userId },
      { column: 'date', operator: 'eq', value: date },
    ],
    orderBy: 'created_at',
    ascending: true,
  });

  if (error) {
    return {
      data: [],
      error: { code: error.code, message: error.message },
    };
  }

  if (!data || data.length === 0) {
    const { data: generated, error: rpcError } = await rpcCall<DailyMission[]>(
      'generate_daily_missions',
      {
        couple_id_param: coupleId,
        user_id_param: userId,
        date_param: date,
      },
    );

    if (rpcError) {
      return {
        data: [],
        error: { code: rpcError.code, message: rpcError.message },
      };
    }

    return { data: generated ?? [], error: null };
  }

  return { data, error: null };
}

export async function completeMission(
  missionId: string,
): Promise<{ data: DailyMission | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<DailyMission>('complete_mission', {
    mission_id_param: missionId,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}
