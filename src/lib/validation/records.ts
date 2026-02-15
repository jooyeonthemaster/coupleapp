import { z } from 'zod';

export const diarySchema = z.object({
  title: z
    .string()
    .min(1, '제목을 입력해주세요')
    .max(100, '제목은 100자 이하로 입력해주세요'),
  content: z
    .string()
    .min(1, '내용을 입력해주세요')
    .max(5000, '내용은 5000자 이하로 입력해주세요'),
  mood: z
    .string()
    .max(20)
    .optional()
    .nullable(),
  weather: z
    .string()
    .max(20)
    .optional()
    .nullable(),
  photos: z
    .array(z.url())
    .max(10, '사진은 최대 10장까지 첨부할 수 있습니다')
    .optional(),
  is_shared: z
    .boolean()
    .optional(),
});

export const calendarEventSchema = z.object({
  title: z
    .string()
    .min(1, '일정 제목을 입력해주세요')
    .max(100, '제목은 100자 이하로 입력해주세요'),
  description: z
    .string()
    .max(500, '설명은 500자 이하로 입력해주세요')
    .optional()
    .nullable(),
  start_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/,
      '올바른 날짜 형식을 입력해주세요',
    ),
  end_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/,
      '올바른 날짜 형식을 입력해주세요',
    )
    .optional()
    .nullable(),
  all_day: z
    .boolean()
    .optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, '올바른 색상 코드를 입력해주세요')
    .optional()
    .nullable(),
  reminder_minutes: z
    .number()
    .int()
    .min(0)
    .max(10080)
    .optional()
    .nullable(),
  repeat_type: z
    .enum(['none', 'daily', 'weekly', 'monthly', 'yearly'])
    .optional(),
  location: z
    .string()
    .max(200, '장소는 200자 이하로 입력해주세요')
    .optional()
    .nullable(),
});

export const bucketItemSchema = z.object({
  title: z
    .string()
    .min(1, '제목을 입력해주세요')
    .max(100, '제목은 100자 이하로 입력해주세요'),
  description: z
    .string()
    .max(500, '설명은 500자 이하로 입력해주세요')
    .optional()
    .nullable(),
  category: z
    .string()
    .max(30)
    .optional()
    .nullable(),
  target_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      '날짜는 YYYY-MM-DD 형식으로 입력해주세요',
    )
    .optional()
    .nullable(),
});

export const timeCapsuleSchema = z.object({
  title: z
    .string()
    .min(1, '제목을 입력해주세요')
    .max(100, '제목은 100자 이하로 입력해주세요'),
  content: z
    .string()
    .min(1, '내용을 입력해주세요')
    .max(3000, '내용은 3000자 이하로 입력해주세요'),
  photos: z
    .array(z.url())
    .max(5, '사진은 최대 5장까지 첨부할 수 있습니다')
    .optional(),
  open_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      '개봉일은 YYYY-MM-DD 형식으로 입력해주세요',
    ),
});

export type DiaryInput = z.infer<typeof diarySchema>;
export type CalendarEventInput = z.infer<typeof calendarEventSchema>;
export type BucketItemInput = z.infer<typeof bucketItemSchema>;
export type TimeCapsuleInput = z.infer<typeof timeCapsuleSchema>;
