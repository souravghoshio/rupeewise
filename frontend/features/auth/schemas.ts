import { z } from 'zod';

// These limits match backend/app/schemas/auth.py, which has the final say.
const email = z.string().trim().pipe(z.email('Enter a valid email address'));

const fullName = z.string().trim().min(1, 'Enter your name').max(100, 'Name is too long');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(128, 'Password is too long'),
});

export const registerSchema = z.object({
  full_name: fullName,
  email,
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .max(128, 'Use at most 128 characters'),
});

export const profileSchema = z.object({ full_name: fullName });

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
