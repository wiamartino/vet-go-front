export type UserRole = 'admin' | 'user' | 'veterinarian';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  /** The auth service requires at least 8 characters. */
  password: string;
  role?: UserRole;
}

/** `data` of POST /auth/login (auth-service AuthController.Login). */
export interface LoginData {
  token: string;
  user_id: number;
  email: string;
  name: string;
  role: UserRole;
  created_at?: string;
}

/**
 * Response of the auth endpoints. Login returns LoginData; refresh returns
 * only `{ token }`; register returns `{ message }` and no token.
 */
export interface AuthResponse<T = LoginData> {
  status: 'success' | 'error';
  data: T;
  message?: string;
}

/** Claims in the JWT issued by the auth service (services/shared/jwt). */
export interface JwtClaims {
  user_id: number;
  email: string;
  role: UserRole;
  exp: number;
  iat?: number;
  iss?: string;
}

export interface User {
  id?: number;
  email: string;
  name: string;
  role?: UserRole;
  created_at?: string;
}
