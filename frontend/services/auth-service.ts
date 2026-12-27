import { apiRequest } from '@/services/api-client';
import type { AuthResponse, User } from '@/types/auth';

export type LoginInput = { email: string; password: string };
export type RegisterInput = LoginInput & { full_name: string };

export const authService = {
  login: (input: LoginInput) =>
    apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: input }),
  register: (input: RegisterInput) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: input }),
  me: () => apiRequest<User>('/auth/me'),
};
