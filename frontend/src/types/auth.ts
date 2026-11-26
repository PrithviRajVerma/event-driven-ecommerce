export interface User {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface MessageResponse {
  message: string;
}
