import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .email('올바른 이메일 주소를 입력해주세요'),
});

export const registerSchema = z.object({
  email: z
    .email('올바른 이메일 주소를 입력해주세요'),
  name: z
    .string()
    .min(1, '이름을 입력해주세요')
    .max(50, '이름은 50자 이하로 입력해주세요'),
});

export const otpSchema = z.object({
  email: z
    .email('올바른 이메일 주소를 입력해주세요'),
  token: z
    .string()
    .length(6, '인증 코드는 6자리입니다')
    .regex(/^\d{6}$/, '인증 코드는 숫자만 입력해주세요'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type OtpInput = z.infer<typeof otpSchema>;
