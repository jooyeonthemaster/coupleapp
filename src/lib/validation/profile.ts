import { z } from 'zod';

export const profileSchema = z.object({
  name: z
    .string()
    .min(1, '이름을 입력해주세요')
    .max(50, '이름은 50자 이하로 입력해주세요'),
  nickname: z
    .string()
    .max(20, '닉네임은 20자 이하로 입력해주세요')
    .optional()
    .nullable(),
  gender: z
    .enum(['male', 'female', 'other'])
    .optional()
    .nullable(),
  avatar_url: z
    .url('올바른 URL을 입력해주세요')
    .optional()
    .nullable(),
  mbti: z
    .string()
    .length(4, 'MBTI는 4자리입니다')
    .regex(
      /^[EI][SN][TF][JP]$/i,
      '올바른 MBTI 유형을 입력해주세요',
    )
    .optional()
    .nullable(),
  language: z
    .enum(['ko', 'en', 'ja'])
    .optional(),
});

export const birthInfoSchema = z.object({
  birth_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      '생년월일은 YYYY-MM-DD 형식으로 입력해주세요',
    )
    .optional()
    .nullable(),
  birth_time: z
    .string()
    .regex(
      /^\d{2}:\d{2}$/,
      '태어난 시간은 HH:MM 형식으로 입력해주세요',
    )
    .optional()
    .nullable(),
  birth_location: z
    .string()
    .max(100, '출생지는 100자 이하로 입력해주세요')
    .optional()
    .nullable(),
  lunar_birth: z
    .boolean()
    .optional(),
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type BirthInfoInput = z.infer<typeof birthInfoSchema>;
