import type {
  Diary,
  DiaryCreatePayload,
  DiaryUpdatePayload,
  CalendarEvent,
  CalendarEventCreatePayload,
  CalendarEventUpdatePayload,
  Photo,
  TimeCapsule,
  TimeCapsuleCreatePayload,
  BucketListItem,
  BucketItemCreatePayload,
  BucketItemUpdatePayload,
} from '@lib/types/records';
import type { ApiError, PaginatedResponse, PaginationParams } from '@lib/types/api';
import { fetchMany, fetchOne, insertOne, updateOne, deleteOne } from '../supabase/database';
import { uploadFile } from '../supabase/storage';

// ---------------------------------------------------------------------------
// Diary
// ---------------------------------------------------------------------------

export async function getDiaries(
  coupleId: string,
  params: PaginationParams = {},
): Promise<{ data: PaginatedResponse<Diary> | null; error: ApiError | null }> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  const { data, error, count } = await fetchMany<Diary>('diaries', {
    filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
    orderBy: 'created_at',
    ascending: false,
    limit: pageSize,
    offset,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  const items = data ?? [];
  const total = count ?? 0;

  return {
    data: {
      data: items,
      count: total,
      page,
      pageSize,
      hasMore: offset + items.length < total,
    },
    error: null,
  };
}

export async function createDiary(
  coupleId: string,
  authorId: string,
  payload: DiaryCreatePayload,
): Promise<{ data: Diary | null; error: ApiError | null }> {
  const { data, error } = await insertOne<Diary>('diaries', {
    couple_id: coupleId,
    author_id: authorId,
    ...payload,
    photos: payload.photos ?? [],
    is_shared: payload.is_shared ?? true,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function updateDiary(
  diaryId: string,
  payload: DiaryUpdatePayload,
): Promise<{ data: Diary | null; error: ApiError | null }> {
  const { data, error } = await updateOne<Diary>(
    'diaries',
    'id',
    diaryId,
    { ...payload, updated_at: new Date().toISOString() },
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function deleteDiary(
  diaryId: string,
): Promise<{ error: ApiError | null }> {
  const { error } = await deleteOne('diaries', 'id', diaryId);

  if (error) {
    return {
      error: { code: error.code, message: error.message },
    };
  }

  return { error: null };
}

// ---------------------------------------------------------------------------
// Calendar Events
// ---------------------------------------------------------------------------

export async function getCalendarEvents(
  coupleId: string,
  startDate: string,
  endDate: string,
): Promise<{ data: CalendarEvent[]; error: ApiError | null }> {
  const { data, error } = await fetchMany<CalendarEvent>('calendar_events', {
    filters: [
      { column: 'couple_id', operator: 'eq', value: coupleId },
      { column: 'start_date', operator: 'gte', value: startDate },
      { column: 'start_date', operator: 'lte', value: endDate },
    ],
    orderBy: 'start_date',
    ascending: true,
  });

  if (error) {
    return {
      data: [],
      error: { code: error.code, message: error.message },
    };
  }

  return { data: data ?? [], error: null };
}

export async function createEvent(
  coupleId: string,
  createdBy: string,
  payload: CalendarEventCreatePayload,
): Promise<{ data: CalendarEvent | null; error: ApiError | null }> {
  const { data, error } = await insertOne<CalendarEvent>('calendar_events', {
    couple_id: coupleId,
    created_by: createdBy,
    ...payload,
    all_day: payload.all_day ?? false,
    repeat_type: payload.repeat_type ?? 'none',
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function updateEvent(
  eventId: string,
  payload: CalendarEventUpdatePayload,
): Promise<{ data: CalendarEvent | null; error: ApiError | null }> {
  const { data, error } = await updateOne<CalendarEvent>(
    'calendar_events',
    'id',
    eventId,
    { ...payload, updated_at: new Date().toISOString() },
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function deleteEvent(
  eventId: string,
): Promise<{ error: ApiError | null }> {
  const { error } = await deleteOne('calendar_events', 'id', eventId);
  if (error) {
    return { error: { code: error.code, message: error.message } };
  }
  return { error: null };
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

export async function getPhotos(
  coupleId: string,
  params: PaginationParams = {},
): Promise<{ data: PaginatedResponse<Photo> | null; error: ApiError | null }> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 30;
  const offset = (page - 1) * pageSize;

  const { data, error, count } = await fetchMany<Photo>('photos', {
    filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
    orderBy: 'created_at',
    ascending: false,
    limit: pageSize,
    offset,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  const items = data ?? [];
  const total = count ?? 0;

  return {
    data: {
      data: items,
      count: total,
      page,
      pageSize,
      hasMore: offset + items.length < total,
    },
    error: null,
  };
}

export async function uploadPhoto(
  coupleId: string,
  uploadedBy: string,
  file: Blob,
  metadata: {
    caption?: string;
    taken_at?: string;
    location?: string;
    width?: number;
    height?: number;
  } = {},
): Promise<{ data: Photo | null; error: ApiError | null }> {
  const fileName = `${coupleId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

  const uploadResult = await uploadFile('photos', fileName, file, 'image/jpeg');

  if (uploadResult.error || !uploadResult.publicUrl) {
    return {
      data: null,
      error: {
        code: 'UPLOAD_FAILED',
        message: uploadResult.error?.message ?? 'File upload failed',
      },
    };
  }

  const { data, error } = await insertOne<Photo>('photos', {
    couple_id: coupleId,
    uploaded_by: uploadedBy,
    url: uploadResult.publicUrl,
    caption: metadata.caption ?? null,
    taken_at: metadata.taken_at ?? null,
    location: metadata.location ?? null,
    width: metadata.width ?? null,
    height: metadata.height ?? null,
    size_bytes: file.size,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

// ---------------------------------------------------------------------------
// Time Capsules
// ---------------------------------------------------------------------------

export async function getTimeCapsules(
  coupleId: string,
): Promise<{ data: TimeCapsule[]; error: ApiError | null }> {
  const { data, error } = await fetchMany<TimeCapsule>('time_capsules', {
    filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
    orderBy: 'open_date',
    ascending: true,
  });

  if (error) {
    return {
      data: [],
      error: { code: error.code, message: error.message },
    };
  }

  return { data: data ?? [], error: null };
}

export async function createTimeCapsule(
  coupleId: string,
  createdBy: string,
  payload: TimeCapsuleCreatePayload,
): Promise<{ data: TimeCapsule | null; error: ApiError | null }> {
  const { data, error } = await insertOne<TimeCapsule>('time_capsules', {
    couple_id: coupleId,
    created_by: createdBy,
    ...payload,
    photos: payload.photos ?? [],
    is_opened: false,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

// ---------------------------------------------------------------------------
// Bucket List
// ---------------------------------------------------------------------------

export async function getBucketList(
  coupleId: string,
): Promise<{ data: BucketListItem[]; error: ApiError | null }> {
  const { data, error } = await fetchMany<BucketListItem>('bucket_list', {
    filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
    orderBy: 'created_at',
    ascending: false,
  });

  if (error) {
    return {
      data: [],
      error: { code: error.code, message: error.message },
    };
  }

  return { data: data ?? [], error: null };
}

export async function createBucketItem(
  coupleId: string,
  createdBy: string,
  payload: BucketItemCreatePayload,
): Promise<{ data: BucketListItem | null; error: ApiError | null }> {
  const { data, error } = await insertOne<BucketListItem>('bucket_list', {
    couple_id: coupleId,
    created_by: createdBy,
    ...payload,
    is_completed: false,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function updateBucketItem(
  itemId: string,
  payload: BucketItemUpdatePayload,
): Promise<{ data: BucketListItem | null; error: ApiError | null }> {
  const updates: Record<string, unknown> = {
    ...payload,
    updated_at: new Date().toISOString(),
  };

  if (payload.is_completed && !payload.completed_at) {
    updates.completed_at = new Date().toISOString();
  }

  const { data, error } = await updateOne<BucketListItem>(
    'bucket_list',
    'id',
    itemId,
    updates,
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}
