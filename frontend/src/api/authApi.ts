import { apiClient } from './client';
import { LoginRequest, RegisterRequest, MessageResponse, User } from '../types/auth';

export const authApi = {
  login: async (credentials: LoginRequest): Promise<MessageResponse> => {
    const { data } = await apiClient.post<MessageResponse>('/auth/login', credentials);
    return data;
  },

  register: async (credentials: RegisterRequest): Promise<MessageResponse> => {
    const { data } = await apiClient.post<MessageResponse>('/auth/register', credentials);
    return data;
  },

  logout: async (): Promise<MessageResponse> => {
    const { data } = await apiClient.post<MessageResponse>('/auth/logout');
    return data;
  },

  verifyEmail: async (token: string): Promise<MessageResponse> => {
    const { data } = await apiClient.get<MessageResponse>(`/auth/verify-email?token=${token}`);
    return data;
  },

  resendVerification: async (email: string): Promise<MessageResponse> => {
    const { data } = await apiClient.post<MessageResponse>('/auth/resend-verification', { email });
    return data;
  },

  forgotPassword: async (email: string): Promise<MessageResponse> => {
    const { data } = await apiClient.post<MessageResponse>('/auth/forgot-password', { email });
    return data;
  },

  resetPassword: async (payload: { token: string; newPassword: string }): Promise<MessageResponse> => {
    const { data } = await apiClient.post<MessageResponse>('/auth/reset-password', payload);
    return data;
  },

  checkUserRole: async (): Promise<string> => {
    const { data } = await apiClient.get<string>('/auth/test-user');
    return data;
  },

  checkAdminRole: async (): Promise<string> => {
    const { data } = await apiClient.get<string>('/auth/test-admin');
    return data;
  },

  getMe: async (): Promise<User> => {
    const { data } = await apiClient.get<User>('/auth/me');
    return data;
  },
};
