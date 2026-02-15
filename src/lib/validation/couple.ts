import { z } from 'zod';

export const inviteCodeSchema = z.object({
  code: z
    .string()
    .length(6, '초대 코드는 6자리입니다')
    .regex(
      /^[A-Z0-9]{6}$/,
      '초대 코드는 영문 대문자와 숫자만 사용할 수 있습니다',
    ),
});

export const coupleUpdateSchema = z.object({
  anniversary_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      '기념일은 YYYY-MM-DD 형식으로 입력해주세요',
    )
    .optional()
    .nullable(),
  couple_name: z
    .string()
    .min(1, '커플 이름을 입력해주세요')
    .max(30, '커플 이름은 30자 이하로 입력해주세요')
    .optional()
    .nullable(),
});

export type InviteCodeInput = z.infer<typeof inviteCodeSchema>;
export type CoupleUpdateInput = z.infer<typeof coupleUpdateSchema>;
